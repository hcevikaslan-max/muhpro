"use client";

import { useState, useEffect } from "react";
import { 
  Percent, 
  ArrowLeft,
  Calculator,
  RotateCcw,
  Copy,
  Check,
  Scissors
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function TevkifatCalcPage() {
  const [amount, setAmount] = useState<string>("");
  const [kdvRate, setKdvRate] = useState<number>(20);
  const [tevkifatRate, setTevkifatRate] = useState<number>(0.5);
  const [tevkifatLimit, setTevkifatLimit] = useState<number>(12000);
  const [tevkifatRates, setTevkifatRates] = useState<any[]>([]);
  const [kdvRates, setKdvRates] = useState<number[]>([1, 10, 20]);
  const [loading, setLoading] = useState(true);

  const [results, setResults] = useState<{
    baseAmount: number;
    totalKdv: number;
    tevkifatAmount: number;
    payableKdv: number;
    totalPayable: number;
    totalWithKdv: number;
    isBelowLimit: boolean;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchParameters();
  }, []);

  useEffect(() => {
    calculate();
  }, [amount, kdvRate, tevkifatRate, tevkifatLimit]);

  const fetchParameters = async () => {
    try {
      const res = await fetch("/api/sa/system-parameters?category=Calculations");
      if (res.ok) {
        const data = await res.json();
        const rates = data.find((p: any) => p.key === "TEVKIFAT_RATES");
        if (rates) {
          const parsedRates = typeof rates.value === "string" ? JSON.parse(rates.value) : rates.value;
          setTevkifatRates(parsedRates);
          if (parsedRates.length > 0) {
            setTevkifatRate(parsedRates[3]?.value || parsedRates[0].value); // Default to 5/10 if exists
          }
        }
        const limit = data.find((p: any) => p.key === "TEVKIFAT_LIMIT");
        if (limit) {
          setTevkifatLimit(typeof limit.value === "string" ? JSON.parse(limit.value) : limit.value);
        }
        const kRates = data.find((p: any) => p.key === "KDV_RATES");
        if (kRates) {
          setKdvRates(typeof kRates.value === "string" ? JSON.parse(kRates.value) : kRates.value);
        }
      }
    } catch (error) {
      console.error("Error fetching parameters:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculate = () => {
    const val = parseFloat(amount.replace(",", "."));
    if (isNaN(val)) {
      setResults(null);
      return;
    }

    const totalKdv = val * (kdvRate / 100);
    const totalWithKdv = val + totalKdv;
    const isBelowLimit = totalWithKdv < tevkifatLimit;
    
    // If below limit, tevkifat is usually not applied unless specified
    const effectiveTevkifatRate = isBelowLimit ? 0 : tevkifatRate;
    
    const tevkifatAmount = totalKdv * effectiveTevkifatRate;
    const payableKdv = totalKdv - tevkifatAmount;
    const totalPayable = val + payableKdv;

    setResults({
      baseAmount: val,
      totalKdv,
      tevkifatAmount,
      payableKdv,
      totalPayable,
      totalWithKdv,
      isBelowLimit
    });
  };

  const handleCopy = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat("tr-TR", {
      style: "currency",
      currency: "TRY",
    }).format(val);
  };

  return (
    <div className="flex flex-col gap-8 p-8 max-w-4xl mx-auto">
      <div className="flex items-center gap-4">
        <Link 
          href="/dashboard"
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-600 dark:text-slate-400" />
        </Link>
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">KDV Tevkifat Hesaplama</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Matrah, KDV oranı ve tevkifat oranını seçerek hesaplama yapın.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Matrah (TL)
            </label>
            <div className="relative">
              <input
                type="text"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0,00"
                className="w-full pl-4 pr-12 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₺</span>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              KDV Oranı
            </label>
            <div className="grid grid-cols-3 gap-2">
              {kdvRates.map((r) => (
                <button
                  key={r}
                  onClick={() => setKdvRate(r)}
                  className={cn(
                    "py-2 rounded-lg text-sm font-bold border transition-all",
                    kdvRate === r
                      ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/20"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-blue-500"
                  )}
                >
                  %{r}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              İşlem Türü ve Tevkifat Oranı
            </label>
            <div className="flex flex-col gap-2 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
              {tevkifatRates.map((r) => (
                <button
                  key={r.label}
                  onClick={() => setTevkifatRate(r.value)}
                  className={cn(
                    "flex flex-col gap-1 p-3 rounded-xl text-left border transition-all",
                    tevkifatRate === r.value
                      ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/20"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-blue-500"
                  )}
                >
                  <div className="flex justify-between items-center w-full">
                    <span className="font-bold text-sm">{r.label}</span>
                    {tevkifatRate === r.value && <Check size={14} />}
                  </div>
                  {r.description && (
                    <span className={cn(
                      "text-[10px] leading-tight",
                      tevkifatRate === r.value ? "text-blue-100" : "text-slate-500 dark:text-slate-500"
                    )}>
                      {r.description}
                    </span>
                  )}
                </button>
              ))}
            </div>
            <div className="mt-2 p-3 rounded-lg bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800">
              <p className="text-[11px] text-blue-700 dark:text-blue-300 leading-relaxed">
                <strong>Bilgi:</strong> 2026 yılı tevkifat sınırı KDV dahil <strong>{formatCurrency(tevkifatLimit)}</strong>'dir. Bu tutarın altındaki işlemler tevkifata tabi değildir.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setAmount("");
              setResults(null);
            }}
            className="mt-4 flex items-center justify-center gap-2 py-3 text-sm font-semibold text-slate-500 hover:text-red-500 transition-colors"
          >
            <RotateCcw size={16} />
            Temizle
          </button>
        </div>

        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-white/20">
              <Scissors size={20} />
            </div>
            <h2 className="font-bold text-lg">Sonuçlar</h2>
          </div>

          {results ? (
            <div className="flex flex-col gap-4 mt-2">
              {results.isBelowLimit && (
                <div className="p-3 rounded-xl bg-yellow-400/20 border border-yellow-400/30 text-yellow-100 text-[11px] leading-tight">
                  Toplam tutar ({formatCurrency(results.totalWithKdv)}) {formatCurrency(tevkifatLimit)} sınırının altında olduğu için tevkifat uygulanmamıştır.
                </div>
              )}
              <div className="flex justify-between items-center py-2 border-b border-white/10">
                <span className="text-blue-100 text-sm">Matrah</span>
                <span className="font-bold">{formatCurrency(results.baseAmount)}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-white/10">
                <span className="text-blue-100 text-sm">Hesaplanan KDV (%{kdvRate})</span>
                <span className="font-bold">{formatCurrency(results.totalKdv)}</span>
              </div>
              {!results.isBelowLimit && (
                <div className="flex justify-between items-center py-2 border-b border-white/10">
                  <span className="text-blue-100 text-sm">Tevkifat Tutarı</span>
                  <span className="font-bold text-yellow-300">-{formatCurrency(results.tevkifatAmount)}</span>
                </div>
              )}
              <div className="flex justify-between items-center py-2 border-b border-white/10">
                <span className="text-blue-100 text-sm">Tahsil Edilecek KDV</span>
                <span className="font-bold">{formatCurrency(results.payableKdv)}</span>
              </div>
              <div className="flex flex-col gap-2 mt-4 p-4 rounded-xl bg-white/10">
                <span className="text-blue-100 text-xs font-semibold uppercase tracking-wider">Genel Toplam (Ödenecek)</span>
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-black">{formatCurrency(results.totalPayable)}</span>
                  <button 
                    onClick={() => handleCopy(results.totalPayable.toFixed(2))}
                    className="p-2 rounded-lg bg-white text-blue-600 hover:bg-blue-50 transition-colors"
                  >
                    {copied ? <Check size={18} /> : <Copy size={18} />}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 opacity-50 text-center">
              <div className="w-16 h-16 rounded-full border-2 border-dashed border-white/40 flex items-center justify-center">
                <Calculator size={32} />
              </div>
              <p className="text-sm font-medium">
                Hesaplama yapmak için <br /> matrah girin.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
