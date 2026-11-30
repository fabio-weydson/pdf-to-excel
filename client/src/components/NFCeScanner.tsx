import { useEffect, useRef, useState } from "react";
import { Html5Qrcode } from "html5-qrcode";

interface NFCeScannerProps {
  onScanSuccess: (decodedText: string) => void;
  onClose: () => void;
}

export function NFCeScanner({ onScanSuccess, onClose }: NFCeScannerProps) {
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const qrRegionId = "html5qr-code-full-region";

  useEffect(() => {
    const html5Qrcode = new Html5Qrcode(qrRegionId);
    scannerRef.current = html5Qrcode;

    const config = {
      fps: 10,
      qrbox: { width: 260, height: 260 },
      aspectRatio: 1.0,
    };

    html5Qrcode
      .start(
        { facingMode: "environment" }, // Rear camera on mobile
        config,
        (decodedText) => {
          html5Qrcode.stop().then(() => {
            onScanSuccess(decodedText);
          });
        },
        () => {
          // Frame scan error (ignore intermittent non-QR frames)
        }
      )
      .then(() => setIsScanning(true))
      .catch((err) => {
        console.error("Camera access error:", err);
        setCameraError(
          "Não foi possível acessar a câmera. Verifique a permissão do seu navegador ou escolha uma foto do QR Code."
        );
      });

    return () => {
      if (scannerRef.current && scannerRef.current.isScanning) {
        scannerRef.current.stop().catch(console.error);
      }
    };
  }, [onScanSuccess]);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !scannerRef.current) return;

    scannerRef.current
      .scanFile(file, true)
      .then((decodedText) => {
        onScanSuccess(decodedText);
      })
      .catch((err) => {
        console.error("QR Code file scan error:", err);
        setCameraError("Não foi possível ler um QR Code válido nesta imagem.");
      });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fade-in">
      <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-900 to-indigo-900 text-white px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
              📷
            </div>
            <h3 className="font-bold text-lg">Escanear QR Code da NFC-e</h3>
          </div>
          <button
            onClick={onClose}
            className="text-white/70 hover:text-white text-xl font-bold p-1 rounded-lg hover:bg-white/10 transition-colors"
          >
            ✕
          </button>
        </div>

        {/* Camera Viewport */}
        <div className="p-6 flex flex-col items-center">
          <div className="relative w-full aspect-square max-w-xs bg-gray-900 rounded-xl overflow-hidden shadow-inner flex items-center justify-center">
            <div id={qrRegionId} className="w-full h-full" />
            {!isScanning && !cameraError && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-white gap-2 bg-gray-900/90">
                <div className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <p className="text-xs text-gray-300">Iniciando câmera...</p>
              </div>
            )}
          </div>

          {cameraError && (
            <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-800 text-xs text-center">
              ⚠️ {cameraError}
            </div>
          )}

          {/* Alternative Image Upload */}
          <div className="mt-6 w-full border-t border-gray-100 pt-4 flex flex-col items-center">
            <p className="text-xs text-gray-500 mb-2 font-medium">
              Prefere enviar uma foto?
            </p>
            <label className="cursor-pointer px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-semibold rounded-xl border border-gray-300 transition-colors flex items-center gap-2">
              📁 Selecionar Foto do QR Code
              <input
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="bg-gray-50 px-6 py-3 flex justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-bold rounded-xl transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
}
