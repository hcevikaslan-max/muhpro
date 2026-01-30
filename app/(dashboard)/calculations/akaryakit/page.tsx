"use client";

import { useState, useEffect } from "react";
import { 
  ArrowLeft,
  Calculator,
  RotateCcw,
  Fuel,
  Copy,
  Check,
  TrendingDown
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function AkaryakitCalcPage() {
  const [totalAmount, setTotalAmount] = useState<string>("");
  const [kdvRate, setKdvRate] = useState<number>(20);
  const [kdvRates, setKdvRates] = useState<number[]>([1, 10, 20]);
  const [expenseRate, setExpenseRate] = useState<number>(70);
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<{
    baseAmount: number;
    totalKdv: number;
    deductibleBase: number;
    deductibleKdv: number;
    kkegBase: number;
    kkegKdv: number;
    totalDeductible: number;
    totalKKEG: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchParameters();
  }, []);

  useEffect(() => {
    calculate();
  }, [totalAmount, kdvRate, expenseRate]);

  const fetchParameters = async () => {
    try {
      const res = await fetch("/api/sa/system-parameters?category=Calculations");
      if (res.ok) {
        const data = await res.json();
        const rates = data.find((p: any) => p.key === "KDV_RATES");
        if (rates) {
          const parsedRates = typeof rates.value === "string" ? JSON.parse(rates.value) : rates.value;
          setKdvRates(parsedRates);
          if (parsedRates.length > 0 && !parsedRates.includes(kdvRate)) {
            setKdvRate(parsedRates[parsedRates.length - 1]);
          }
        }
        const gRate = data.find((p: any) => p.key === "AKARYAKIT_GIDER_ORANI");
        if (gRate) {
          setExpenseRate(typeof gRate.value === "string" ? JSON.parse(gRate.value) : gRate.value);
        }
      }
    } catch (error) {
      console.error("Error fetching parameters:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculate = () => {
    const total = parseFloat(totalAmount.replace(",", "."));
    if (isNaN(total)) {
      setResults(null);
      return;
    }

    const base = total / (1 + kdvRate / 100);
    const totalKdv = total - base;

    const deductibleRatio = expenseRate / 100;
    const kkegRatio = 1 - deductibleRatio;

    const deductibleBase = base * deductibleRatio;
    const deductibleKdv = totalKdv * deductibleRatio;
    
    const kkegBase = base * kkegRatio;
    const kkegKdv = totalKdv * kkegRatio;

    setResults({
      baseAmount: base,
      totalKdv,
      deductibleBase,
      deductibleKdv,
      kkegBase,
      kkegKdv,
      totalDeductible: deductibleBase + deductibleKdv,
      totalKKEG: kkegBase + kkegKdv,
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Binek Araç Akaryakıt Gideri</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Binek araç akaryakıt giderlerinin %70 gider ve %30 KKEG ayrımını yapın.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Toplam Fatura Tutarı (TL)
            </label>
            <div className="relative">
              <input
                type="text"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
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

          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800">
            <div className="flex gap-3">
              <TrendingDown size={18} className="text-blue-600 flex-shrink-0" />
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                7194 sayılı Kanun uyarınca binek otomobillere ilişkin giderlerin <b>en fazla %70'i</b> indirilecek gider olarak kabul edilmektedir.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              setTotalAmount("");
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
              <Fuel size={20} />
            </div>
            <h2 className="font-bold text-lg">Muhasebe Kaydı Detayları</h2>
          </div>

          {results ? (
            <div className="flex flex-col gap-4 mt-2">
              <div className="p-4 rounded-xl bg-white/10 flex flex-col gap-3">
                <span className="text-blue-100 text-xs font-bold uppercase tracking-wider">İndirilebilir Gider (%70)</span>
                <div className="flex justify-between items-center">
                  <span className="text-sm">Matrah (760/770):</span>
                  <span className="font-bold">{formatCurrency(results.deductibleBase)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm">KDV (191):</span>
                  <span className="font-bold">{formatCurrency(results.deductibleKdv)}</span>
                </div>
                <div className="h-px bg-white/20 my-1" />
                <div className="flex justify-between items-center text-yellow-300">
                  <span className="text-sm font-bold">Toplam İndirilebilir:</span>
                  <span className="text-lg font-black">{formatCurrency(results.totalDeductible)}</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/5 border border-white/10 flex flex-col gap-3">
                <span className="text-blue-200 text-xs font-bold uppercase tracking-wider">Kanunen Kabul Edilmeyen Gider (%30)</span>
                <div className="flex justify-between items-center opacity-80">
                  <span className="text-sm">KKEG Matrah:</span>
                  <span className="font-bold">{formatCurrency(results.kkegBase)}</span>
                </div>
                <div className="flex justify-between items-center opacity-80">
                  <span className="text-sm">KKEG KDV:</span>
                  <span className="font-bold">{formatCurrency(results.kkegKdv)}</span>
                </div>
                <div className="h-px bg-white/10 my-1" />
                <div className="flex justify-between items-center">
                  <span className="text-sm font-bold">Toplam KKEG:</span>
                  <span className="text-lg font-bold">{formatCurrency(results.totalKKEG)}</span>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 opacity-50 text-center">
              <div className="w-16 h-16 rounded-full border-2 border-dashed border-white/40 flex items-center justify-center">
                <Calculator size={32} />
              </div>
              <p className="text-sm font-medium">
                Hesaplama yapmak için <br /> fatura tutarı girin.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
