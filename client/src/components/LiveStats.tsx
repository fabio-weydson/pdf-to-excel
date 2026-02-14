import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";

export const LiveStats = () => {
  const { t } = useTranslation();
  const [count, setCount] = useState(898);

  useEffect(() => {
    // Basic logic: start at 898 and increment.
    // To make it look "persistent" without backend, we can use localStorage.

    const storedCount = localStorage.getItem("doc_converted_count");
    let startVal = storedCount ? parseInt(storedCount, 10) : 898;
    if (isNaN(startVal)) startVal = 898;

    setCount(startVal);

    const interval = setInterval(
      () => {
        setCount((prev) => {
          const newVal = prev + 1;
          localStorage.setItem("doc_converted_count", newVal.toString());
          return newVal;
        });
      },
      60000 + Math.random() * 30000,
    ); // 60s to 90s interval

    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex items-center justify-center gap-2 py-4 text-gray-500 font-mono text-sm animate-in fade-in duration-700">
      <span className="relative flex h-3 w-3">
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
        <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
      </span>
      <span>
        <strong className="text-gray-900 font-bold">
          {new Intl.NumberFormat().format(count)}
        </strong>{" "}
        {t("files_converted_count")}
      </span>
    </div>
  );
};
