"use client";

import { useState } from "react";
import { Upload, FileSpreadsheet, X, Check, AlertCircle } from "lucide-react";
import { parseExcel, ExcelRow } from "@/lib/excel";
import { cn } from "@/lib/utils";

export default function ContactUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<ExcelRow[]>([]);
  const [error, setError] = useState<string | null>(null);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      setError(null);
      try {
        const parsedData = await parseExcel(selectedFile) as ExcelRow[];
        setData(parsedData);
      } catch (err) {
        console.error("Excel parse error:", err);
        setError("Dosya okunurken hata oluştu. Lütfen geçerli bir Excel dosyası yükleyin.");
      }
    }
  };

  const handleUpload = async () => {
    if (!data.length) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/contacts", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ contacts: data }),
      });

      if (!response.ok) {
        throw new Error("Yükleme başarısız oldu.");
      }

      alert("Rehber başarıyla güncellendi!");
      setFile(null);
      setData([]);
    } catch (err) {
      console.error("Contact upload error:", err);
      setError("Veriler yüklenirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">Excel ile Yükle</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400">Şirket rehberinizi Excel dosyasından içe aktarın.</p>
        </div>
        <FileSpreadsheet className="text-green-600" size={32} />
      </div>

      {!file ? (
        <label className="flex flex-col items-center justify-center w-full h-48 border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-lg cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
          <div className="flex flex-col items-center justify-center pt-5 pb-6">
            <Upload className="w-10 h-10 text-slate-400 mb-3" />
            <p className="mb-2 text-sm text-slate-500 dark:text-slate-400">
              <span className="font-semibold">Dosya seçmek için tıklayın</span> veya sürükleyip bırakın
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">XLSX, XLS veya CSV (Maks. 10MB)</p>
          </div>
          <input type="file" className="hidden" accept=".xlsx, .xls, .csv" onChange={handleFileChange} />
        </label>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-700">
            <div className="flex items-center gap-3">
              <FileSpreadsheet className="text-green-600" size={24} />
              <div>
                <p className="text-sm font-medium text-slate-900 dark:text-white">{file.name}</p>
                <p className="text-xs text-slate-500 dark:text-slate-400">{(file.size / 1024).toFixed(1)} KB • {data.length} satır bulundu</p>
              </div>
            </div>
            <button 
              onClick={() => { setFile(null); setData([]); }}
              className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
            >
              <X size={18} />
            </button>
          </div>

          {error && (
            <div className="flex items-center gap-2 p-3 bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400 rounded-lg text-sm">
              <AlertCircle size={16} />
              {error}
            </div>
          )}

          <div className="flex gap-3">
            <button
              onClick={handleUpload}
              disabled={loading || !!error}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 rounded-lg transition-all disabled:opacity-50",
                loading && "animate-pulse"
              )}
            >
              {loading ? "Yükleniyor..." : <><Check size={18} /> Verileri Aktar</>}
            </button>
            <button
              onClick={() => { setFile(null); setData([]); }}
              className="px-4 py-2.5 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              İptal
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
