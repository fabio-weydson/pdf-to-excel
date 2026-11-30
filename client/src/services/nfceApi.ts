import axios from "axios";

const getApiBaseUrl = (): string => {
  const rawUrl = (import.meta.env.VITE_API_URL || "http://localhost:3001/api").trim();
  const cleanUrl = rawUrl.endsWith("/") ? rawUrl.slice(0, -1) : rawUrl;
  return cleanUrl.endsWith("/api") ? cleanUrl : `${cleanUrl}/api`;
};

const API_BASE_URL = getApiBaseUrl();
const API_SECRET = import.meta.env.VITE_API_SECRET || "";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
    "X-API-Key": API_SECRET,
  },
});

export interface NfceItem {
  numero: number;
  codigo: string;
  descricao: string;
  quantidade: number;
  unidade: string;
  valorUnitario: number;
  valorTotal: number;
}

export interface NfceData {
  chave: string;
  keyInfo?: {
    uf: string;
    cnpjFormatted: string;
    modelo: string;
    serie: string;
    numero: string;
    valida: boolean;
  };
  uf: string;
  emitente: {
    razaoSocial: string;
    cnpj: string;
    endereco: string;
  };
  emissao: {
    numero: string;
    serie: string;
    dataEmissao: string;
    modelo: string;
  };
  itens: NfceItem[];
  totais: {
    qtdItens: number;
    valorTotal: number;
    formaPagamento: string;
  };
  fonteUrl?: string;
}

export async function fetchNfce(input: string): Promise<NfceData> {
  const response = await api.post("/nfce/fetch", { input });
  if (response.data && response.data.success) {
    return response.data.data;
  }
  throw new Error(response.data?.message || "Falha ao consultar Nota Fiscal.");
}

export async function exportNfceFile(nfceData: NfceData, format: "xlsx" | "csv" | "txt" | "json") {
  const response = await api.post(
    "/nfce/export",
    { nfceData, format },
    { responseType: format === "xlsx" ? "blob" : "text" }
  );

  const filename = `NFCe_${nfceData.chave || "Nota"}_${Date.now()}.${format}`;
  
  if (format === "json") {
    const blob = new Blob([JSON.stringify(nfceData, null, 2)], { type: "application/json" });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    window.URL.revokeObjectURL(url);
    return;
  }

  const blob = response.data instanceof Blob 
    ? response.data 
    : new Blob([response.data], { type: response.headers["content-type"] || "text/plain" });

  const url = window.URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  window.URL.revokeObjectURL(url);
}
