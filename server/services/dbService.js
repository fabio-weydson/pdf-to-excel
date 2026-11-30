/**
 * Database Persistence Service for Supabase
 * Handles saving stores, invoices, products, and price history
 */

function normalizeDescription(desc) {
  if (!desc) return "";
  return String(desc)
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

/**
 * Saves extracted NFC-e data to Supabase (Stores, Invoices, Products, Price History)
 * Runs gracefully in background - does not throw errors to block user response
 */
export async function saveNfceToDatabase(supabase, nfceData) {
  if (!supabase) {
    console.warn("[dbService] Supabase client not provided. Skipping database save.");
    return { success: false, reason: "Supabase client not initialized" };
  }

  if (!nfceData || !nfceData.chave || nfceData.chave === "N/A") {
    console.warn("[dbService] Invalid NFC-e data. Key missing.");
    return { success: false, reason: "Invalid NFC-e data" };
  }

  try {
    const rawCnpj = nfceData.emitente?.cnpj || nfceData.keyInfo?.cnpjFormatted || "";
    const cleanCnpj = String(rawCnpj).replace(/\D/g, "") || "00000000000000";

    // 1. Upsert Store (Mercado / Estabelecimento)
    const storePayload = {
      cnpj: cleanCnpj,
      company_name: nfceData.emitente?.razaoSocial || `CNPJ ${cleanCnpj}`,
      address: nfceData.emitente?.endereco !== "Não informado" ? nfceData.emitente?.endereco : null,
      state: nfceData.uf || "CE",
      updated_at: new Date().toISOString()
    };

    const { data: storeData, error: storeError } = await supabase
      .from("stores")
      .upsert(storePayload, { onConflict: "cnpj" })
      .select("id")
      .single();

    if (storeError) {
      console.error("[dbService] Store upsert error:", storeError.message);
    }

    const storeId = storeData?.id || null;

    // 2. Upsert Invoice (Nota Fiscal)
    const invoicePayload = {
      access_key: nfceData.chave,
      store_id: storeId,
      cnpj: cleanCnpj,
      number: nfceData.emissao?.numero || null,
      series: nfceData.emissao?.serie || null,
      model: nfceData.emissao?.modelo || "NFC-e",
      issue_date: nfceData.emissao?.dataEmissao || new Date().toISOString(),
      total_amount: nfceData.totais?.valorTotal || 0.0,
      item_count: nfceData.totais?.qtdItens || (nfceData.itens?.length || 0),
      payment_method: nfceData.totais?.formaPagamento || "Cartão / Dinheiro",
      source_url: nfceData.fonteUrl || null
    };

    const { error: invoiceError } = await supabase
      .from("invoices")
      .upsert(invoicePayload, { onConflict: "access_key" });

    if (invoiceError) {
      console.error("[dbService] Invoice upsert error:", invoiceError.message);
    }

    // 3. Process Products & Price History
    if (!nfceData.itens || nfceData.itens.length === 0) {
      return { success: true, savedItems: 0 };
    }

    const priceHistoryRows = [];

    for (const item of nfceData.itens) {
      if (!item.descricao) continue;

      const normDesc = normalizeDescription(item.descricao);

      // Find or Insert Product in Catalog
      let productId = null;
      try {
        const { data: existingProd } = await supabase
          .from("products")
          .select("id")
          .eq("normalized_description", normDesc)
          .maybeSingle();

        if (existingProd?.id) {
          productId = existingProd.id;
        } else {
          const { data: newProd, error: prodErr } = await supabase
            .from("products")
            .insert({
              original_code: item.codigo || null,
              description: item.descricao.trim(),
              normalized_description: normDesc,
              default_unit: item.unidade || "UN"
            })
            .select("id")
            .single();

          if (!prodErr && newProd?.id) {
            productId = newProd.id;
          } else {
            // In case of race condition on unique constraint, select again
            const { data: retryProd } = await supabase
              .from("products")
              .select("id")
              .eq("normalized_description", normDesc)
              .maybeSingle();
            productId = retryProd?.id || null;
          }
        }
      } catch (err) {
        console.warn("[dbService] Product check/creation issue:", err.message);
      }

      priceHistoryRows.push({
        invoice_access_key: nfceData.chave,
        store_id: storeId,
        product_id: productId,
        item_code: item.codigo || null,
        item_description: item.descricao.trim(),
        quantity: item.quantidade || 1,
        unit: item.unidade || "UN",
        unit_price: item.valorUnitario || item.valorTotal || 0,
        total_price: item.valorTotal || 0,
        issue_date: nfceData.emissao?.dataEmissao || new Date().toISOString()
      });
    }

    if (priceHistoryRows.length > 0) {
      // Delete existing price history items for this invoice key to prevent duplication on re-fetches
      await supabase
        .from("price_history")
        .delete()
        .eq("invoice_access_key", nfceData.chave);

      const { error: histError } = await supabase
        .from("price_history")
        .insert(priceHistoryRows);

      if (histError) {
        console.error("[dbService] Price history insert error:", histError.message);
      }
    }

    console.log(`[dbService] Successfully persisted NFC-e ${nfceData.chave} (${priceHistoryRows.length} items).`);
    return { success: true, savedItems: priceHistoryRows.length };
  } catch (err) {
    console.error("[dbService] Unexpected error saving NFC-e:", err.message);
    return { success: false, error: err.message };
  }
}

/**
 * Retrieves price comparison data from the database
 */
export async function getPriceComparison(supabase, query = "", limit = 50) {
  if (!supabase) return [];

  try {
    let req = supabase.from("vw_price_comparison").select("*").limit(limit);

    if (query && query.trim()) {
      req = req.ilike("product_name", `%${query.trim()}%`);
    }

    const { data, error } = await req;
    if (error) {
      console.warn("[dbService] Error fetching price comparison view:", error.message);
      return [];
    }

    return data || [];
  } catch (err) {
    console.error("[dbService] Error querying price comparison:", err.message);
    return [];
  }
}
