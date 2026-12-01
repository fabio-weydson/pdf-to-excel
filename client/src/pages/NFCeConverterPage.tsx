import { useState } from "react";
import { Link } from "react-router-dom";
import { fetchNfce } from "../services/nfceApi";
import type { NfceData } from "../services/nfceApi";
import { NFCeScanner } from "../components/NFCeScanner";
import { NFCeResultView } from "../components/NFCeResultView";

const SAMPLE_CE_URL = "http://nfce.sefaz.ce.gov.br/pages/ShowNFCe.html?p=23260800063960057712650100000383141952781194%7C2%7C1%7C1%7C3ab20c402061743a04f53e8c21107a8f37abce36";

export function NFCeConverterPage() {
  const [activeTab, setActiveTab] = useState<"key" | "url">("url");
  const [inputVal, setInputVal] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [nfceResult, setNfceResult] = useState<NfceData | null>(null);
  const [showScannerModal, setShowScannerModal] = useState(false);

  const handleProcessInput = async (targetInput?: string) => {
    const textToProcess = (targetInput || inputVal).trim();
    if (!textToProcess) {
      setErrorMsg("Insira uma chave de acesso de 44 dígitos ou a URL da SEFAZ.");
      return;
    }

    try {
      setIsLoading(true);
      setErrorMsg(null);
      const data = await fetchNfce(textToProcess);
      setNfceResult(data);
    } catch (err) {
      console.error("Erro no processamento da nota:", err);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Não foi possível consultar a nota fiscal. Verifique a chave/URL digitada."
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleScanSuccess = (decodedUrl: string) => {
    setShowScannerModal(false);
    setInputVal(decodedUrl);
    handleProcessInput(decodedUrl);
  };

  const handleLoadSample = () => {
    setInputVal(SAMPLE_CE_URL);
    setActiveTab("url");
    handleProcessInput(SAMPLE_CE_URL);
  };

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8 sm:px-6 sm:py-12 flex flex-col items-center">
      {/* Hero Section */}
      <div className="text-center max-w-3xl mb-10">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold mb-4">
          ✨ NOVO RECURSO
        </div>
        <h1 className="text-3xl sm:text-5xl font-black text-gray-900 tracking-tight leading-tight">
          Conversor de Nota Fiscal <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-700 to-indigo-600">
            NFC-e para Excel, CSV e TXT
          </span>
        </h1>
        <p className="text-gray-600 text-sm sm:text-base mt-4 leading-relaxed">
          Escaneie o QR Code com a câmera do seu celular, digite a chave de acesso de 44 dígitos ou cole o link da SEFAZ para converter seus cupons fiscais em planilhas instantaneamente.
        </p>
      </div>

      {/* Main Converter Card */}
      {!nfceResult ? (
        <div className="w-full max-w-2xl bg-white rounded-3xl shadow-xl border border-gray-100 p-6 sm:p-8 transition-all">
          {/* Quick Action: Camera Button */}
          <div className="mb-8 p-6 bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl text-white flex flex-col sm:flex-row items-center justify-between gap-4 shadow-lg shadow-blue-900/10">
            <div className="flex items-center gap-4 text-center sm:text-left">
              <div className="w-12 h-12 rounded-2xl bg-white/10 flex items-center justify-center text-2xl">
                📷
              </div>
              <div>
                <h3 className="font-bold text-base">Escanear com a Câmera</h3>
                <p className="text-xs text-blue-200 mt-0.5">
                  Aponte a câmera para o QR Code impresso na sua nota
                </p>
              </div>
            </div>
            <button
              onClick={() => setShowScannerModal(true)}
              className="w-full sm:w-auto px-6 py-3 bg-white text-blue-900 font-bold text-xs rounded-xl shadow hover:bg-blue-50 transition-all active:scale-95"
            >
              Abrir Câmera
            </button>
          </div>

          {/* Divider with OR */}
          <div className="relative flex items-center justify-center my-6">
            <div className="border-t border-gray-200 w-full" />
            <span className="bg-white px-4 text-xs font-bold uppercase text-gray-400 absolute">
              ou insira manualmente
            </span>
          </div>

          {/* Input Method Tabs */}
          <div className="flex bg-gray-100 p-1.5 rounded-2xl mb-6">
            <button
              onClick={() => setActiveTab("url")}
              className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all ${
                activeTab === "url"
                  ? "bg-white text-blue-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              🔗 Link / URL do QR Code
            </button>
            <button
              onClick={() => setActiveTab("key")}
              className={`flex-1 py-2.5 text-xs font-bold rounded-xl transition-all ${
                activeTab === "key"
                  ? "bg-white text-blue-900 shadow-sm"
                  : "text-gray-500 hover:text-gray-800"
              }`}
            >
              ⌨️ Chave de Acesso (44 Dígitos)
            </button>
          </div>

          {/* Input Form */}
          <div className="space-y-4">
            {activeTab === "url" ? (
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  URL da Consulta NFC-e da SEFAZ:
                </label>
                <input
                  type="url"
                  placeholder="Ex: http://nfce.sefaz.ce.gov.br/pages/ShowNFCe.html?p=2326..."
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs text-gray-900 outline-none focus:border-blue-600 focus:bg-white transition-colors"
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Chave de Acesso da Nota (44 dígitos numéricos):
                </label>
                <input
                  type="text"
                  maxLength={44}
                  placeholder="Ex: 23260800063960057712650100000383141952781194"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value.replace(/\D/g, ""))}
                  className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-xs font-mono text-gray-900 outline-none focus:border-blue-600 focus:bg-white transition-colors tracking-wider"
                />
                {inputVal.length > 0 && inputVal.length !== 44 && (
                  <p className="text-[11px] text-amber-600 mt-1 font-medium">
                    A chave contém {inputVal.length}/44 dígitos.
                  </p>
                )}
              </div>
            )}

            {errorMsg && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs font-medium">
                ⚠️ {errorMsg}
              </div>
            )}

            <button
              onClick={() => handleProcessInput()}
              disabled={isLoading || !inputVal.trim()}
              className="w-full py-3.5 bg-gradient-to-r from-blue-700 to-indigo-700 hover:from-blue-800 hover:to-indigo-800 text-white font-bold text-sm rounded-xl shadow-md hover:shadow-lg transition-all disabled:opacity-50 flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Consultando SEFAZ...
                </>
              ) : (
                "⚡ Extrair e Converter Nota Fiscal"
              )}
            </button>

            {/* Test Sample Link */}
            <div className="pt-4 text-center">
              <button
                onClick={handleLoadSample}
                disabled={isLoading}
                className="text-xs font-bold text-blue-600 hover:text-blue-800 underline transition-colors"
              >
                🧪 Clique aqui para testar com uma nota de exemplo (SEFAZ-CE)
              </button>
            </div>
          </div>
        </div>
      ) : (
        /* Results View */
        <NFCeResultView data={nfceResult} onReset={() => setNfceResult(null)} />
      )}

      {/* Camera Scanner Modal */}
      {showScannerModal && (
        <NFCeScanner
          onScanSuccess={handleScanSuccess}
          onClose={() => setShowScannerModal(false)}
        />
      )}

      {/* SEO & Features Info Section */}
      <section className="mt-16 w-full max-w-4xl grid grid-cols-1 md:grid-cols-3 gap-6 text-gray-600">
        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="text-2xl mb-2">⚡</div>
          <h4 className="font-bold text-gray-900 text-sm mb-1">Leitura Rápida por QR Code</h4>
          <p className="text-xs leading-relaxed">
            Aponte a câmera diretamente para o cupom fiscal impresso no supermercado ou restaurante e obtenha os produtos instantaneamente.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="text-2xl mb-2">📊</div>
          <h4 className="font-bold text-gray-900 text-sm mb-1">Exportação Flexível</h4>
          <p className="text-xs leading-relaxed">
            Baixe a lista discriminada de produtos em Excel (.xlsx), CSV, TXT ou JSON organizados por quantidade, valor unitário e total.
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm">
          <div className="text-2xl mb-2">🛡️</div>
          <h4 className="font-bold text-gray-900 text-sm mb-1">Suporte aos Principais Estados</h4>
          <p className="text-xs leading-relaxed">
            Consulta às SEFAZs do Ceará (CE), São Paulo (SP), Rio de Janeiro (RJ), Minas Gerais (MG), Rio Grande do Sul (RS), Paraná (PR), Pernambuco (PE) e Bahia (BA).
          </p>
        </div>
      </section>

      {/* Internal links to the statement and bill converters */}
      <nav
        aria-label="Outros conversores"
        className="mt-12 w-full max-w-4xl text-center text-sm text-gray-600"
      >
        <p className="font-bold text-gray-800 mb-3">Também convertemos extratos e faturas em PDF</p>
        <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          <li>
            <Link className="text-blue-700 hover:underline" to="/extrato-para-excel">
              Extrato bancário PDF para Excel
            </Link>
          </li>
          <li>
            <Link className="text-blue-700 hover:underline" to="/fatura-de-cartao-pdf-para-excel">
              Fatura de cartão PDF para Excel
            </Link>
          </li>
          <li>
            <Link className="text-blue-700 hover:underline" to="/pdf-para-csv">
              PDF para CSV
            </Link>
          </li>
        </ul>
      </nav>
    </main>
  );
}
