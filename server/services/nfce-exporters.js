import * as XLSX from "xlsx";
import { Parser as CsvParser } from "json2csv";

/**
 * Prepares flat row objects for exports
 */
function prepareFlatRows(nfceData) {
  const { emitente, emissao, totais, chave, uf } = nfceData;

  if (!nfceData.itens || nfceData.itens.length === 0) {
    return [
      {
        "Chave de Acesso": chave,
        "UF": uf,
        "Razão Social Emitente": emitente.razaoSocial,
        "CNPJ Emitente": emitente.cnpj,
        "Data Emissão": emissao.dataEmissao,
        "Número Nota": emissao.numero,
        "Série": emissao.serie,
        "Item Nº": 1,
        "Código Produto": "-",
        "Descrição Produto": "Nenhum item discriminado",
        "Quantidade": 1,
        "Unidade": "UN",
        "Valor Unitário (R$)": totais.valorTotal,
        "Valor Total (R$)": totais.valorTotal,
        "Forma de Pagamento": totais.formaPagamento,
      }
    ];
  }

  return nfceData.itens.map((item) => ({
    "Chave de Acesso": chave,
    "UF": uf,
    "Razão Social Emitente": emitente.razaoSocial,
    "CNPJ Emitente": emitente.cnpj,
    "Data Emissão": emissao.dataEmissao,
    "Número Nota": emissao.numero,
    "Série": emissao.serie,
    "Item Nº": item.numero,
    "Código Produto": item.codigo,
    "Descrição Produto": item.descricao,
    "Quantidade": item.quantidade,
    "Unidade": item.unidade,
    "Valor Unitário (R$)": item.valorUnitario,
    "Valor Total (R$)": item.valorTotal,
    "Forma de Pagamento": totais.formaPagamento,
  }));
}

/**
 * Generates XLSX Buffer
 */
export function exportToXlsx(nfceData) {
  const rows = prepareFlatRows(nfceData);
  const worksheet = XLSX.utils.json_to_sheet(rows);

  // Auto-fit column widths
  const max_widths = Object.keys(rows[0] || {}).map(key => ({
    wch: Math.max(key.length, ...rows.map(r => String(r[key] || '').length)) + 2
  }));
  worksheet['!cols'] = max_widths;

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, "Itens NFC-e");

  return XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
}

/**
 * Generates CSV String
 */
export function exportToCsv(nfceData) {
  const rows = prepareFlatRows(nfceData);
  const parser = new CsvParser({ delimiter: ";" });
  const csv = parser.parse(rows);
  // Add UTF-8 BOM for Excel compatibility
  return "\uFEFF" + csv;
}

/**
 * Generates Formatted TXT String
 */
export function exportToTxt(nfceData) {
  const { emitente, emissao, totais, chave, uf } = nfceData;

  let txt = `========================================================================\n`;
  txt += `                      NOTA FISCAL DE CONSUMIDOR (NFC-e)                 \n`;
  txt += `========================================================================\n\n`;
  txt += `EMITENTE    : ${emitente.razaoSocial}\n`;
  txt += `CNPJ        : ${emitente.cnpj}\n`;
  txt += `ENDEREÇO    : ${emitente.endereco}\n`;
  txt += `CHAVE NFE   : ${chave}\n`;
  txt += `DATA EMISSÃO: ${emissao.dataEmissao}\n`;
  txt += `NÚMERO / SÉR: ${emissao.numero} / Série ${emissao.serie} (${uf})\n\n`;

  txt += `------------------------------------------------------------------------\n`;
  txt += `ITEM | CÓDIGO    | DESCRIÇÃO                        | QTD | UN | VL UNIT | VL TOTAL\n`;
  txt += `------------------------------------------------------------------------\n`;

  if (nfceData.itens && nfceData.itens.length > 0) {
    nfceData.itens.forEach((item) => {
      const numStr = String(item.numero).padStart(4, " ");
      const codStr = String(item.codigo).padEnd(9, " ").substring(0, 9);
      const descStr = String(item.descricao).padEnd(33, " ").substring(0, 33);
      const qtdStr = String(item.quantidade).padStart(3, " ");
      const unStr = String(item.unidade).padEnd(2, " ").substring(0, 2);
      const vlUnStr = item.valorUnitario.toFixed(2).padStart(7, " ");
      const vlTotStr = item.valorTotal.toFixed(2).padStart(8, " ");

      txt += `${numStr} | ${codStr} | ${descStr} | ${qtdStr} | ${unStr} | R$${vlUnStr} | R$${vlTotStr}\n`;
    });
  } else {
    txt += `Nenhum item discriminado na nota.\n`;
  }

  txt += `------------------------------------------------------------------------\n`;
  txt += `TOTAL DE ITENS: ${totais.qtdItens}\n`;
  txt += `VALOR TOTAL   : R$ ${totais.valorTotal.toFixed(2)}\n`;
  txt += `PAGAMENTO     : ${totais.formaPagamento}\n`;
  txt += `========================================================================\n`;

  return txt;
}
