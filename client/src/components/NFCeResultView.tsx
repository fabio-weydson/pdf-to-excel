import { useState } from "react";
import { exportNfceFile } from "../services/nfceApi";
import type { NfceData } from "../services/nfceApi";

interface NFCeResultViewProps {
  data: NfceData;
  onReset: () => void;
}

export function NFCeResultView({ data, onReset }: NFCeResultViewProps) {
  const [searchFilter, setSearchFilter] = useState("");
  const [isExporting, setIsExporting] = useState<string | null>(null);

  const filteredItems = data.itens.filter(
    (item) =>
      item.descricao.toLowerCase().includes(searchFilter.toLowerCase()) ||
      item.codigo.toLowerCase().includes(searchFilter.toLowerCase())
  );

  const handleExport = async (format: "xlsx" | "csv" | "txt" | "json") => {
    try {
      setIsExporting(format);
      await exportNfceFile(data, format);
    } catch (err) {
      alert("Erro ao exportar arquivo: " + (err instanceof Error ? err.message : "Tente novamente."));
    } finally {
      setIsExporting(null);
    }
  };

  return (
    <div className="w-full bg-white rounded-3xl shadow-xl border border-gray-100 overflow-hidden transition-all duration-300">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 text-xs font-bold border border-emerald-500/30">
                ✓ Nota Processada ({data.uf})
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-white/10 text-white/80 text-xs font-medium">
                {data.emissao.modelo}
              </span>
            </div>
            <h2 className="text-2xl font-black tracking-tight">{data.emitente.razaoSocial}</h2>
            <p className="text-sm text-blue-200 mt-1 flex flex-wrap gap-x-4">
              <span><strong>CNPJ:</strong> {data.emitente.cnpj}</span>
              {data.emitente.endereco && data.emitente.endereco !== "Não informado" && (
                <span><strong>Endereço:</strong> {data.emitente.endereco}</span>
              )}
            </p>
          </div>

          <button
            onClick={onReset}
            className="self-start md:self-auto px-4 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-xl border border-white/20 transition-all flex items-center gap-2"
          >
            🔄 Ler Outra Nota
          </button>
        </div>

        {/* Chave de Acesso pill */}
        <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap items-center justify-between text-xs text-blue-200/80 gap-2">
          <span className="font-mono bg-black/30 px-3 py-1 rounded-lg border border-white/5 break-all">
            Chave: {data.chave}
          </span>
          <span>Data: {new Date(data.emissao.dataEmissao).toLocaleDateString("pt-BR")}</span>
        </div>
      </div>

      {/* Stats Summary & Export Toolbar */}
      <div className="p-6 sm:p-8 bg-gray-50 border-b border-gray-100 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm">
            <span className="text-xs font-bold uppercase text-gray-400">Total Pago</span>
            <p className="text-2xl font-black text-blue-900 mt-1">
              R$ {data.totais.valorTotal.toFixed(2).replace(".", ",")}
            </p>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm">
            <span className="text-xs font-bold uppercase text-gray-400">Qtd. Itens</span>
            <p className="text-2xl font-black text-gray-800 mt-1">
              {data.totais.qtdItens}
            </p>
          </div>

          <div className="col-span-2 sm:col-span-1 bg-white p-4 rounded-2xl border border-gray-200/80 shadow-sm">
            <span className="text-xs font-bold uppercase text-gray-400">Pagamento</span>
            <p className="text-sm font-bold text-gray-700 mt-2 truncate">
              {data.totais.formaPagamento}
            </p>
          </div>
        </div>

        {/* Export Buttons */}
        <div className="flex flex-col gap-2">
          <span className="text-xs font-bold uppercase text-gray-500 tracking-wider">
            Baixar Nota Convertida em:
          </span>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={() => handleExport("xlsx")}
              disabled={!!isExporting}
              className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-sm hover:shadow transition-all flex items-center gap-2 disabled:opacity-50"
            >
              📊 Excel (.XLSX)
            </button>
            <button
              onClick={() => handleExport("csv")}
              disabled={!!isExporting}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-sm hover:shadow transition-all flex items-center gap-2 disabled:opacity-50"
            >
              📄 CSV (.CSV)
            </button>
            <button
              onClick={() => handleExport("txt")}
              disabled={!!isExporting}
              className="px-4 py-2.5 bg-slate-700 hover:bg-slate-800 text-white text-xs font-bold rounded-xl shadow-sm hover:shadow transition-all flex items-center gap-2 disabled:opacity-50"
            >
              📝 Bloco de Notas (.TXT)
            </button>
            <button
              onClick={() => handleExport("json")}
              disabled={!!isExporting}
              className="px-4 py-2.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-sm hover:shadow transition-all flex items-center gap-2 disabled:opacity-50"
            >
              {} JSON
            </button>
          </div>
        </div>
      </div>

      {/* Filter and Items Table */}
      <div className="p-6 sm:p-8">
        <div className="flex items-center justify-between mb-4 gap-4">
          <h3 className="text-lg font-bold text-gray-900">
            Produtos & Itens da Nota ({filteredItems.length})
          </h3>
          <input
            type="text"
            placeholder="🔍 Filtrar produto por nome ou código..."
            value={searchFilter}
            onChange={(e) => setSearchFilter(e.target.value)}
            className="w-full max-w-xs px-4 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-800 outline-none focus:border-blue-500 focus:bg-white transition-colors"
          />
        </div>

        <div className="overflow-x-auto border border-gray-200 rounded-2xl">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-gray-100 text-gray-600 font-bold uppercase border-b border-gray-200">
                <th className="py-3 px-4 w-12 text-center">#</th>
                <th className="py-3 px-4 w-28">Código</th>
                <th className="py-3 px-4">Descrição do Produto</th>
                <th className="py-3 px-4 text-center w-16">Qtd</th>
                <th className="py-3 px-4 text-center w-16">UN</th>
                <th className="py-3 px-4 text-right w-28">Vl. Unit.</th>
                <th className="py-3 px-4 text-right w-28">Vl. Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium text-gray-700">
              {filteredItems.length > 0 ? (
                filteredItems.map((item) => (
                  <tr key={item.numero} className="hover:bg-blue-50/50 transition-colors">
                    <td className="py-3 px-4 text-center text-gray-400 font-bold">{item.numero}</td>
                    <td className="py-3 px-4 font-mono text-gray-500">{item.codigo}</td>
                    <td className="py-3 px-4 font-bold text-gray-900">{item.descricao}</td>
                    <td className="py-3 px-4 text-center">{item.quantidade}</td>
                    <td className="py-3 px-4 text-center font-bold text-gray-500">{item.unidade}</td>
                    <td className="py-3 px-4 text-right text-gray-600">
                      R$ {item.valorUnitario.toFixed(2).replace(".", ",")}
                    </td>
                    <td className="py-3 px-4 text-right font-bold text-blue-900">
                      R$ {item.valorTotal.toFixed(2).replace(".", ",")}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-gray-400">
                    Nenhum produto encontrado com o filtro "{searchFilter}".
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
