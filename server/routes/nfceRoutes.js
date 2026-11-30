import { Hono } from "hono";
import { scrapeNfce, parseAccessKeyInfo, validateAccessKey } from "../services/nfce-scraper.js";
import { exportToXlsx, exportToCsv, exportToTxt } from "../services/nfce-exporters.js";
import { saveNfceToDatabase, getPriceComparison } from "../services/dbService.js";
import { rateLimit } from "../services/rateLimit.js";

const nfceRoutes = new Hono();

/**
 * POST /api/nfce/validate-key
 * Validates access key and returns metadata without scraping
 */
nfceRoutes.post("/nfce/validate-key", async (c) => {
  try {
    const body = await c.req.json();
    const key = body?.key;

    if (!key) {
      return c.json({ error: "Chave não informada" }, 400);
    }

    const keyInfo = parseAccessKeyInfo(key);
    if (!keyInfo) {
      return c.json({ error: "Chave de acesso inválida. Deve conter 44 dígitos numéricos." }, 400);
    }

    return c.json({ success: true, keyInfo });
  } catch (err) {
    return c.json({ error: err.message }, 500);
  }
});

/**
 * POST /api/nfce/fetch
 * Receives URL or Key, scrapes SEFAZ, returns structured JSON and saves to Supabase asynchronously
 */
nfceRoutes.post("/nfce/fetch", rateLimit("NFCE_LIMITER"), async (c) => {
  try {
    const body = await c.req.json();
    const input = body?.input || body?.url || body?.key;

    if (!input) {
      return c.json({ error: "Informe a URL do QR Code ou a Chave de Acesso de 44 dígitos." }, 400);
    }

    const nfceData = await scrapeNfce(input);

    // Save to Supabase in background (non-blocking)
    const supabase = c.get("supabase");
    if (supabase && nfceData && nfceData.itens && nfceData.itens.length > 0) {
      saveNfceToDatabase(supabase, nfceData).catch((err) => {
        console.warn("Async Supabase save warning:", err.message);
      });
    }

    return c.json({ success: true, data: nfceData });
  } catch (err) {
    console.error("Erro na consulta NFC-e:", err);
    return c.json({
      error: "Falha ao consultar Nota Fiscal",
      message: err.message || "Não foi possível extrair a nota no portal da SEFAZ."
    }, 400);
  }
});

/**
 * GET /api/nfce/prices
 * Query price comparison analytics across stores and products
 */
nfceRoutes.get("/nfce/prices", async (c) => {
  try {
    const supabase = c.get("supabase");
    const search = c.req.query("search") || c.req.query("q") || "";
    const prices = await getPriceComparison(supabase, search);
    return c.json({ success: true, data: prices });
  } catch (err) {
    return c.json({ error: "Falha ao buscar preços", message: err.message }, 500);
  }
});

/**
 * POST /api/nfce/export
 * Receives NFC-e JSON payload and format ('xlsx', 'csv', 'txt', 'json'), returns file
 */
nfceRoutes.post("/nfce/export", rateLimit("NFCE_LIMITER"), async (c) => {
  try {
    const body = await c.req.json();
    const { nfceData, format = "xlsx" } = body;

    if (!nfceData) {
      return c.json({ error: "Dados da nota fiscal não informados para exportação." }, 400);
    }

    const filename = `NFCe_${nfceData.chave || "Nota"}_${Date.now()}`;

    if (format === "xlsx") {
      const buffer = exportToXlsx(nfceData);
      return c.body(buffer, 200, {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}.xlsx"`,
      });
    }

    if (format === "csv") {
      const csvStr = exportToCsv(nfceData);
      return c.text(csvStr, 200, {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}.csv"`,
      });
    }

    if (format === "txt") {
      const txtStr = exportToTxt(nfceData);
      return c.text(txtStr, 200, {
        "Content-Type": "text/plain; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}.txt"`,
      });
    }

    if (format === "json") {
      return c.json(nfceData, 200, {
        "Content-Disposition": `attachment; filename="${filename}.json"`,
      });
    }

    return c.json({ error: "Formato de exportação não suportado. Use xlsx, csv, txt ou json." }, 400);
  } catch (err) {
    console.error("Erro na exportação NFC-e:", err);
    return c.json({ error: "Falha ao gerar arquivo de exportação", message: err.message }, 500);
  }
});

export default nfceRoutes;
