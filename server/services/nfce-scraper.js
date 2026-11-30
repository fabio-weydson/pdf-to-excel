import * as cheerio from "cheerio";

/**
 * Validates a 44-digit Brazilian NF-e / NFC-e access key using Modulo 11
 */
export function validateAccessKey(key) {
  const cleanKey = String(key || "").replace(/\D/g, "");
  if (cleanKey.length !== 44) return false;

  const baseKey = cleanKey.substring(0, 43);
  const dv = parseInt(cleanKey.substring(43), 10);

  let weight = 2;
  let sum = 0;

  for (let i = baseKey.length - 1; i >= 0; i--) {
    sum += parseInt(baseKey[i], 10) * weight;
    weight = weight === 9 ? 2 : weight + 1;
  }

  const remainder = sum % 11;
  const calculatedDv = remainder === 0 || remainder === 1 ? 0 : 11 - remainder;

  return calculatedDv === dv;
}

/**
 * Parses access key metadata
 */
export function parseAccessKeyInfo(key) {
  const cleanKey = String(key || "").replace(/\D/g, "");
  if (cleanKey.length !== 44) return null;

  const ufCodes = {
    "11": "RO", "12": "AC", "13": "AM", "14": "RR", "15": "PA", "16": "AP", "17": "TO",
    "21": "MA", "22": "PI", "23": "CE", "24": "RN", "25": "PB", "26": "PE", "27": "AL",
    "28": "SE", "29": "BA", "31": "MG", "32": "ES", "33": "RJ", "35": "SP", "41": "PR",
    "42": "SC", "43": "RS", "50": "MS", "51": "MT", "52": "GO", "53": "DF"
  };

  const ufCode = cleanKey.substring(0, 2);
  const yearMonth = cleanKey.substring(2, 6);
  const cnpj = cleanKey.substring(6, 20);
  const modelo = cleanKey.substring(20, 22);
  const serie = cleanKey.substring(22, 25);
  const numero = cleanKey.substring(25, 34);

  return {
    chave: cleanKey,
    ufCode,
    uf: ufCodes[ufCode] || "UF",
    anoMes: `20${yearMonth.substring(0, 2)}-${yearMonth.substring(2, 4)}`,
    cnpjFormatted: cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, "$1.$2.$3/$4-$5"),
    modelo: modelo === "65" ? "NFC-e (Nota Fiscal Consumidor)" : "NF-e (Nota Fiscal Eletrônica)",
    serie: parseInt(serie, 10).toString(),
    numero: parseInt(numero, 10).toString(),
    valida: validateAccessKey(cleanKey)
  };
}

/**
 * Extract 44-digit key from input URL or string if present
 */
export function extractChaveFromUrl(url) {
  if (!url) return null;
  const match = url.match(/p=([0-9]{44})/i) || url.match(/([0-9]{44})/);
  return match ? match[1] : null;
}

/**
 * Hosts the server is allowed to contact when consulting an NFC-e.
 * Any user-supplied URL must point to one of these, otherwise the server
 * would act as an open proxy (SSRF) towards arbitrary internal/external hosts.
 */
const SEFAZ_ALLOWED_HOSTS = new Set([
  "nfce.sefaz.ce.gov.br",
  "www.nfce.fazenda.sp.gov.br",
  "www.fazenda.rj.gov.br",
  "nfce.fazenda.mg.gov.br",
  "www.fazenda.pr.gov.br",
  "www.sefaz.rs.gov.br",
  "nfce.sefaz.pe.gov.br",
  "nfe.sefaz.ba.gov.br",
]);

const MAX_REDIRECTS = 5;

/**
 * Throws unless the URL is http(s) and its host is an allowed SEFAZ host.
 * Returns the URL unchanged when valid.
 */
export function assertAllowedSefazUrl(url) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("URL do QR Code inválida.");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("URL do QR Code deve usar http ou https.");
  }
  if (parsed.username || parsed.password) {
    throw new Error("URL do QR Code não pode conter credenciais.");
  }
  if (!SEFAZ_ALLOWED_HOSTS.has(parsed.hostname.toLowerCase())) {
    throw new Error("A URL informada não pertence a um portal de NFC-e suportado.");
  }
  return url;
}

/**
 * Normalizes input URL or 44-digit key into target SEFAZ consultation URL
 */
export function buildSefazUrl(input) {
  const trimmed = String(input || "").trim();

  // If already a URL, it must point to an allowed SEFAZ host
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return assertAllowedSefazUrl(trimmed.replace(/%7C/g, "|"));
  }

  // If 44-digit key
  const cleanKey = trimmed.replace(/\D/g, "");
  if (cleanKey.length === 44) {
    const ufCode = cleanKey.substring(0, 2);
    switch (ufCode) {
      case "23": // Ceará
        return `http://nfce.sefaz.ce.gov.br/pages/ShowNFCe.html?p=${cleanKey}|2|1|1`;
      case "35": // SP
        return `https://www.nfce.fazenda.sp.gov.br/NFCeConsultaPublica/Paginas/ConsultaQRCode.aspx?p=${cleanKey}|2|1|1`;
      case "33": // RJ
        return `http://www.fazenda.rj.gov.br/nfce/consulta?p=${cleanKey}|2|1|1`;
      case "31": // MG
        return `https://nfce.fazenda.mg.gov.br/portalnfce/sistema/consultaarqc.xhtml?p=${cleanKey}|2|1|1`;
      case "41": // PR
        return `http://www.fazenda.pr.gov.br/nfce/consulta?p=${cleanKey}|2|1|1`;
      case "43": // RS / SVRS
        return `https://www.sefaz.rs.gov.br/NFCE/NFCE-COM.aspx?p=${cleanKey}|2|1|1`;
      case "26": // PE
        return `https://nfce.sefaz.pe.gov.br/nfce/consulta?p=${cleanKey}|2|1|1`;
      case "29": // BA
        return `http://nfe.sefaz.ba.gov.br/servicos/nfce/modulos/geral/NFCE_consulta_qrcode.aspx?p=${cleanKey}|2|1|1`;
      default:
        return `https://www.sefaz.rs.gov.br/NFCE/NFCE-COM.aspx?p=${cleanKey}|2|1|1`;
    }
  }

  throw new Error("Formato inválido. Digite uma chave de 44 dígitos ou cole a URL do QR Code da NFC-e.");
}

/**
 * Helper to clean numbers formatted in Portuguese (e.g. "1.234,56" -> 1234.56)
 */
function parsePtBrNumber(valStr) {
  if (!valStr) return 0;
  const cleaned = String(valStr)
    .replace(/[^\d.,-]/g, "")
    .replace(/\./g, "")
    .replace(",", ".");
  const num = parseFloat(cleaned);
  return isNaN(num) ? 0 : num;
}

/**
 * Special handler for SEFAZ-CE (Ceará) API Endpoint
 */
async function fetchSefazCeApi(targetUrl) {
  const cleanKey = extractChaveFromUrl(targetUrl);
  
  let paramString = targetUrl.includes("p=") ? targetUrl.substring(targetUrl.indexOf("p=") + 2) : targetUrl;
  const decodedParams = decodeURIComponent(paramString).replace(/%7C/g, "|");
  const parts = decodedParams.split("|");

  const chave_acesso = cleanKey || (parts[0] ? parts[0].replace(/\D/g, "") : "");
  if (!chave_acesso || chave_acesso.length !== 44) return null;

  let codigo_hash = "";
  let identificador_csc = "1";
  let versao_qrcode = "2";
  let tipo_ambiente = "1";

  for (let i = 1; i < parts.length; i++) {
    const p = parts[i].trim();
    if (p.length === 40 && /^[a-fA-F0-9]{40}$/.test(p)) {
      codigo_hash = p;
    } else if (i === 1 && (p === "1" || p === "2" || p === "3")) {
      versao_qrcode = p;
    } else if (i === 2 && (p === "1" || p === "2")) {
      tipo_ambiente = p;
    } else if (p.length <= 6 && /^\d+$/.test(p) && i !== 1 && i !== 2) {
      identificador_csc = p;
    }
  }

  // Strategy 1: If we have a valid SHA1 hash, try qrcodev2 first
  if (codigo_hash) {
    try {
      const response = await fetch("http://nfce.sefaz.ce.gov.br/nfce/api/notasFiscal/qrcodev2/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json;charset=UTF-8",
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
        },
        body: JSON.stringify({
          chave_acesso,
          versao_qrcode: versao_qrcode || "2",
          tipo_ambiente: tipo_ambiente || "1",
          identificador_csc: identificador_csc || "1",
          codigo_hash
        })
      });
      if (response.ok) {
        const data = await response.json();
        if (data && data.xml) return data.xml;
      }
    } catch (e) {
      console.warn("SEFAZ-CE qrcodev2 failed:", e.message);
    }
  }

  // Strategy 2: If key only or no hash available, try qrcodev3 (does not require hash/CSC!)
  try {
    const response = await fetch("http://nfce.sefaz.ce.gov.br/nfce/api/notasFiscal/qrcodev3/", {
      method: "POST",
      headers: {
        "Content-Type": "application/json;charset=UTF-8",
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
      },
      body: JSON.stringify({
        chave_acesso,
        versao_qrcode: "3",
        tipo_ambiente: tipo_ambiente || "1"
      })
    });
    if (response.ok) {
      const data = await response.json();
      if (data && data.xml) return data.xml;
    }
  } catch (e) {
    console.warn("SEFAZ-CE qrcodev3 failed:", e.message);
  }

  return null;
}

/**
 * Fetches HTML from SEFAZ URL
 */
/**
 * Fetches a URL, following redirects only while every hop stays on an allowed SEFAZ host.
 */
async function fetchWithAllowedRedirects(url, options) {
  let current = assertAllowedSefazUrl(url);
  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const response = await fetch(current, { ...options, redirect: "manual" });
    const location = response.headers.get("location");
    if (response.status >= 300 && response.status < 400 && location) {
      current = assertAllowedSefazUrl(new URL(location, current).toString());
      continue;
    }
    return response;
  }
  throw new Error("Muitos redirecionamentos ao acessar o portal da SEFAZ.");
}

export async function fetchSefazHtml(targetUrl) {
  assertAllowedSefazUrl(targetUrl);

  // Check if Ceará SEFAZ URL
  if (targetUrl.includes("sefaz.ce.gov.br")) {
    try {
      const ceHtml = await fetchSefazCeApi(targetUrl);
      if (ceHtml) return ceHtml;
    } catch (e) {
      console.warn("Falling back from SEFAZ-CE direct API to HTML fetch:", e.message);
    }
  }

  const headers = {
    "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36",
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "Accept-Language": "pt-BR,pt;q=0.9,en-US;q=0.8,en;q=0.7",
  };

  const response = await fetchWithAllowedRedirects(targetUrl, { headers });
  if (!response.ok) {
    throw new Error(`Falha ao acessar o portal da SEFAZ (Status HTTP ${response.status}).`);
  }

  const arrayBuffer = await response.arrayBuffer();
  let html = new TextDecoder("utf-8").decode(arrayBuffer);
  if (html.includes("ISO-8859-1") || html.includes("iso-8859-1")) {
    html = new TextDecoder("iso-8859-1").decode(arrayBuffer);
  }

  return html;
}

/**
 * Main parser: Extracts structured NFC-e data from Cheerio DOM instance
 */
export function parseNfcHtml(html, sourceUrl = "") {
  const $ = cheerio.load(html);

  // Extract access key if present
  let chave = extractChaveFromUrl(sourceUrl);
  if (!chave) {
    const keyText = $("#chave, .chave, #lblChave, .chaveAcesso, span:contains('Chave de Acesso')").text();
    const keyMatch = keyText.replace(/\D/g, "");
    if (keyMatch.length === 44) chave = keyMatch;
  }

  const keyInfo = parseAccessKeyInfo(chave);

  // 1. Emitente Information
  let razaoSocial = $("#txtRazaoSocial, .txtTopo, #emitente, #lblRazaoSocial, .emitenteRazao").first().text().trim();
  let cnpj = $("#txtCnpj, .cnpj, #lblCnpj").first().text().trim();
  let endereco = $("#txtEndereco, .endereco, #lblEndereco").first().text().trim();

  // Search inside generic .text divs if not found
  $(".text").each((_, el) => {
    const txt = $(el).text().trim();
    if (txt.includes("CNPJ:")) {
      cnpj = txt.replace("CNPJ:", "").trim();
    } else if (txt.includes(",") && !endereco) {
      endereco = txt;
    }
  });

  if (!razaoSocial) {
    const candidateName = $("h1, h2, h3, .txtTit, bold, strong").first().text().trim();
    if (candidateName && candidateName.length > 3 && !candidateName.includes("NFC-e")) {
      razaoSocial = candidateName;
    }
  }

  if (!razaoSocial && keyInfo) {
    razaoSocial = `EMITENTE CNPJ ${keyInfo.cnpjFormatted}`;
  }

  // 2. Products / Items Extraction
  const itens = [];

  // Pattern A: ENCAT Standard NFC-e Table (#tabResult tr)
  const tabRows = $("#tabResult tr, table.table-striped tr, table.tabelaNfe tr, #items tr");

  if (tabRows.length > 0) {
    tabRows.each((_, el) => {
      const row = $(el);
      const descEl = row.find(".txtTit, .RDesc, .txtTit2, td.desc").first();
      const desc = descEl.text().trim();

      if (desc && !desc.toLowerCase().includes("descrição") && !desc.toLowerCase().includes("item")) {
        const codText = row.find(".RCod, .codigo, td.cod").text().trim();
        const cod = codText.replace(/C[óo]digo:?/gi, "").replace(/[()\s]/g, "") || String(itens.length + 1);

        const qtdText = row.find(".Rqtd, .RQtde, .qtd, td.qtd").text().trim();
        const qtdMatch = qtdText.match(/[\d.,]+/);
        const quantidade = qtdMatch ? parsePtBrNumber(qtdMatch[0]) : 1;

        const unText = row.find(".RUN, .RUn, .un, td.un").text().trim();
        const unidade = unText.replace(/.*:\s*/, "").trim() || "UN";

        const vlUnitText = row.find(".RvlUnit, .RVlUnit, .vlUnit, td.vlUnit").text().trim();
        const vlUnitMatch = vlUnitText.match(/[\d.,]+/);
        const valorUnitario = vlUnitMatch ? parsePtBrNumber(vlUnitMatch[0]) : 0;

        const vlTotText = row.find(".valor, .RVlTot, .vlTot, td.vlTot").first().text().trim();
        const vlTotMatch = vlTotText.match(/[\d.,]+/);
        const valorTotal = vlTotMatch ? parsePtBrNumber(vlTotMatch[0]) : (quantidade * valorUnitario);

        itens.push({
          numero: itens.length + 1,
          codigo: cod,
          descricao: desc.replace(/\s+/g, " "),
          quantidade: quantidade || 1,
          unidade: unidade.toUpperCase(),
          valorUnitario: valorUnitario || (valorTotal > 0 && quantidade > 0 ? Math.round((valorTotal / quantidade) * 100) / 100 : valorTotal),
          valorTotal: Math.round(valorTotal * 100) / 100
        });
      }
    });
  }

  // Pattern B: Fallback Generic Table Parser
  if (itens.length === 0) {
    $("table tr").each((_, el) => {
      const cols = $(el).find("td, th");
      if (cols.length >= 2) {
        const colTexts = cols.map((_, c) => $(c).text().trim()).get();
        const possibleDesc = colTexts[0] || colTexts[1];
        const possibleTotal = colTexts[colTexts.length - 1];

        if (possibleDesc && possibleTotal && !possibleDesc.toLowerCase().includes("total") && !possibleDesc.toLowerCase().includes("item")) {
          const totMatch = possibleTotal.match(/[\d.,]+/);
          if (totMatch) {
            const valTot = parsePtBrNumber(totMatch[0]);
            if (valTot > 0) {
              itens.push({
                numero: itens.length + 1,
                codigo: String(itens.length + 1),
                descricao: possibleDesc.replace(/\s+/g, " "),
                quantidade: 1,
                unidade: "UN",
                valorUnitario: valTot,
                valorTotal: valTot
              });
            }
          }
        }
      }
    });
  }

  // 3. Totais & Pagamento
  let valorTotalPago = 0;
  let formaPagamento = "Cartão / Dinheiro / Outros";

  const totalText = $("#totalNota, .totalNfe, .txtMax, #lblTotal, .total, .txTotal").text();
  const totalMatch = totalText.match(/[\d.,]+/);
  if (totalMatch) {
    valorTotalPago = parsePtBrNumber(totalMatch[0]);
  }

  const somaItens = itens.reduce((sum, item) => sum + item.valorTotal, 0);
  if (valorTotalPago === 0 || isNaN(valorTotalPago)) {
    valorTotalPago = Math.round(somaItens * 100) / 100;
  }

  const formaPagEl = $(".formaPagamento, #formaPagamento, td:contains('Forma de Pagamento')").first();
  if (formaPagEl.length > 0) {
    formaPagamento = formaPagEl.text().replace("Forma de Pagamento:", "").trim();
  }

  // 4. Data de Emissão
  let dataEmissao = new Date().toISOString();
  const dataText = $("body").text().match(/(\d{2}\/\d{2}\/\d{4}\s+\d{2}:\d{2}:\d{2})/);
  if (dataText) {
    const [d, m, yAndTime] = dataText[1].split("/");
    const [y, time] = yAndTime.split(" ");
    dataEmissao = `${y}-${m}-${d}T${time}-03:00`;
  }

  return {
    chave: chave || "N/A",
    keyInfo: keyInfo || null,
    uf: keyInfo?.uf || "CE",
    emitente: {
      razaoSocial: razaoSocial || "Emitente da NFC-e",
      cnpj: cnpj || keyInfo?.cnpjFormatted || "Não informado",
      endereco: endereco || "Não informado"
    },
    emissao: {
      numero: keyInfo?.numero || "N/A",
      serie: keyInfo?.serie || "1",
      dataEmissao,
      modelo: keyInfo?.modelo || "NFC-e"
    },
    itens,
    totais: {
      qtdItens: itens.length,
      valorTotal: Math.round(valorTotalPago * 100) / 100,
      formaPagamento
    },
    fonteUrl: sourceUrl
  };
}

/**
 * Main scraper entry function
 */
export async function scrapeNfce(input) {
  const targetUrl = buildSefazUrl(input);
  const html = await fetchSefazHtml(targetUrl);
  return parseNfcHtml(html, targetUrl);
}
