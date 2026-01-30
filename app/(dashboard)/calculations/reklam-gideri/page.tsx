"use client";

import { useState, useEffect } from "react";
import { 
  ArrowLeft,
  Calculator,
  RotateCcw,
  Globe,
  Copy,
  Check,
  AlertTriangle
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function ReklamGideriCalcPage() {
  const [invoiceAmount, setInvoiceAmount] = useState<string>("");
  const [withholdingRate, setWithholdingRate] = useState<number>(15);
  const [kdvRate, setKdvRate] = useState<number>(20);
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<{
    grossAmount: number;
    withholdingAmount: number;
    netToProvider: number;
    kdv2Amount: number;
    totalCost: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchParameters();
  }, []);

  useEffect(() => {
    calculate();
  }, [invoiceAmount, withholdingRate, kdvRate]);

  const fetchParameters = async () => {
    try {
      const res = await fetch("/api/sa/system-parameters?category=Calculations");
      if (res.ok) {
        const data = await res.json();
        const stopaj = data.find((p: any) => p.key === "REKLAM_STOPAJ_RATE");
        const kdvRates = data.find((p: any) => p.key === "KDV_RATES");

        if (stopaj) {
          setWithholdingRate(typeof stopaj.value === "string" ? JSON.parse(stopaj.value) : stopaj.value);
        }
        if (kdvRates) {
          const parsedKdv = typeof kdvRates.value === "string" ? JSON.parse(kdvRates.value) : kdvRates.value;
          if (Array.isArray(parsedKdv) && parsedKdv.length > 0) {
            setKdvRate(parsedKdv[parsedKdv.length - 1]); // Default to highest KDV rate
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
    const val = parseFloat(invoiceAmount.replace(",", "."));
    if (isNaN(val)) {
      setResults(null);
      return;
    }

    // Grossing up if the invoice is net
    const grossAmount = val / (1 - withholdingRate / 100);
    const withholdingAmount = grossAmount * (withholdingRate / 100);
    const kdv2Amount = grossAmount * (kdvRate / 100);
    
    setResults({
      grossAmount,
      withholdingAmount,
      netToProvider: val,
      kdv2Amount,
      totalCost: grossAmount + kdv2Amount,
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Yurtdışı Reklam Gideri</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Yurtdışı dijital reklam ödemeleri için stopaj ve KDV2 hesaplayın.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Ödenen Net Tutar (TL)
            </label>
            <div className="relative">
              <input
                type="text"
                value={invoiceAmount}
                onChange={(e) => setInvoiceAmount(e.target.value)}
                placeholder="0,00"
                className="w-full pl-4 pr-12 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₺</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Stopaj Oranı
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={withholdingRate}
                  onChange={(e) => setWithholdingRate(parseFloat(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">%</span>
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                KDV Oranı
              </label>
              <div className="relative">
                <input
                  type="number"
                  value={kdvRate}
                  onChange={(e) => setKdvRate(parseFloat(e.target.value))}
                  className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">%</span>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/50">
            <div className="flex gap-3">
              <AlertTriangle size={18} className="text-amber-600 dark:text-amber-500 flex-shrink-0" />
              <p className="text-xs text-amber-800 dark:text-amber-400 leading-relaxed">
                476 sayılı Karar uyarınca, yurtdışından alınan dijital reklam hizmetlerinde <b>%15 stopaj</b> uygulanmaktadır.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setInvoiceAmount("");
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
              <Globe size={20} />
            </div>
            <h2 className="font-bold text-lg">Yükümlülükler</h2>
          </div>

          {results ? (
            <div className="flex flex-col gap-4 mt-2">
              <div className="flex justify-between items-center py-2 border-b border-white/10">
                <span className="text-blue-100 text-sm">Brüt Tutar (Matrah)</span>
                <span className="font-bold">{formatCurrency(results.grossAmount)}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-white/10 text-yellow-300">
                <span className="text-blue-100 text-sm">Muhtasar Stopaj (%{withholdingRate})</span>
                <span className="font-bold">{formatCurrency(results.withholdingAmount)}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-white/10 text-yellow-300">
                <span className="text-blue-100 text-sm">Sorumlu Sıf. KDV (%{kdvRate})</span>
                <span className="font-bold">{formatCurrency(results.kdv2Amount)}</span>
              </div>
              
              <div className="flex flex-col gap-2 mt-4 p-4 rounded-xl bg-white/10">
                <span className="text-blue-100 text-xs font-semibold uppercase tracking-wider">Toplam Maliyet</span>
                <div className="flex items-center justify-between">
                  <span className="text-3xl font-black">{formatCurrency(results.totalCost)}</span>
                  <button 
                    onClick={() => handleCopy(results.totalCost.toFixed(2))}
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
                Hesaplama yapmak için <br /> ödenen tutarı girin.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
