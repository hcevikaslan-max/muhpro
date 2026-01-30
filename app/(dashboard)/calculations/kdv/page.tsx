"use client";

import { useState, useEffect } from "react";
import { 
  Percent, 
  ArrowLeft,
  Calculator,
  RotateCcw,
  Copy,
  Check
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function KdvCalcPage() {
  const [amount, setAmount] = useState<string>("");
  const [rate, setRate] = useState<number>(20);
  const [kdvRates, setKdvRates] = useState<number[]>([1, 10, 20]);
  const [loading, setLoading] = useState(true);
  const [type, setType] = useState<"including" | "excluding">("excluding");
  const [results, setResults] = useState<{
    baseAmount: number;
    kdvAmount: number;
    totalAmount: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchParameters();
  }, []);

  useEffect(() => {
    calculate();
  }, [amount, rate, type]);

  const fetchParameters = async () => {
    try {
      const res = await fetch("/api/sa/system-parameters?category=Calculations");
      if (res.ok) {
        const data = await res.json();
        const rates = data.find((p: any) => p.key === "KDV_RATES");
        if (rates) {
          const parsedRates = typeof rates.value === "string" ? JSON.parse(rates.value) : rates.value;
          setKdvRates(parsedRates);
          if (parsedRates.length > 0 && !parsedRates.includes(rate)) {
            setRate(parsedRates[parsedRates.length - 1]);
          }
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

    let base, kdv, total;

    if (type === "excluding") {
      base = val;
      kdv = val * (rate / 100);
      total = val + kdv;
    } else {
      total = val;
      base = val / (1 + rate / 100);
      kdv = total - base;
    }

    setResults({
      baseAmount: base,
      kdvAmount: kdv,
      totalAmount: total,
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">KDV Hesaplama</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Tutar ve KDV oranını girerek hesaplama yapın.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Input Section */}
        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Tutar (TL)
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
                  onClick={() => setRate(r)}
                  className={cn(
                    "py-2 rounded-lg text-sm font-bold border transition-all",
                    rate === r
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
              Hesaplama Türü
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setType("excluding")}
                className={cn(
                  "py-2 px-4 rounded-lg text-xs font-bold border transition-all",
                  type === "excluding"
                    ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/20"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-blue-500"
                )}
              >
                KDV Hariçten Dahile
              </button>
              <button
                onClick={() => setType("including")}
                className={cn(
                  "py-2 px-4 rounded-lg text-xs font-bold border transition-all",
                  type === "including"
                    ? "bg-blue-600 border-blue-600 text-white shadow-lg shadow-blue-500/20"
                    : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-blue-500"
                )}
              >
                KDV Dahilden Harice
              </button>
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

        {/* Results Section */}
        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-white/20">
              <Calculator size={20} />
            </div>
            <h2 className="font-bold text-lg">Sonuçlar</h2>
          </div>

          {results ? (
            <div className="flex flex-col gap-6 mt-4">
              <div className="flex flex-col gap-1">
                <span className="text-blue-100 text-sm">KDV Hariç Tutar</span>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold">{formatCurrency(results.baseAmount)}</span>
                  <button 
                    onClick={() => handleCopy(results.baseAmount.toFixed(2))}
                    className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                </div>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-blue-100 text-sm">KDV Tutarı (%{rate})</span>
                <div className="flex items-center justify-between">
                  <span className="text-2xl font-bold">{formatCurrency(results.kdvAmount)}</span>
                  <button 
                    onClick={() => handleCopy(results.kdvAmount.toFixed(2))}
                    className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                  >
                    {copied ? <Check size={16} /> : <Copy size={16} />}
                  </button>
                </div>
              </div>

              <div className="h-px bg-white/20 my-2" />

              <div className="flex flex-col gap-1">
                <span className="text-blue-100 text-sm font-semibold uppercase tracking-wider">KDV Dahil Toplam</span>
                <div className="flex items-center justify-between">
                  <span className="text-4xl font-black">{formatCurrency(results.totalAmount)}</span>
                  <button 
                    onClick={() => handleCopy(results.totalAmount.toFixed(2))}
                    className="p-3 rounded-xl bg-white text-blue-600 hover:bg-blue-50 transition-colors shadow-lg"
                  >
                    {copied ? <Check size={20} /> : <Copy size={20} />}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 opacity-50 text-center">
              <div className="w-16 h-16 rounded-full border-2 border-dashed border-white/40 flex items-center justify-center">
                <Percent size={32} />
              </div>
              <p className="text-sm font-medium">
                Hesaplama yapmak için <br /> bir tutar girin.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
