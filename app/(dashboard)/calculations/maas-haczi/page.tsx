"use client";

import { useState, useEffect } from "react";
import { 
  ArrowLeft,
  Wallet,
  RotateCcw,
  Calculator,
  Gavel,
  Info
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

export default function MaasHacziCalcPage() {
  const [netSalary, setNetSalary] = useState<string>("");
  const [bonusAmount, setBonusAmount] = useState<string>("");
  const [attachmentRate, setAttachmentRate] = useState<number>(25);
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<{
    salaryDeduction: number;
    bonusDeduction: number;
    totalDeduction: number;
    remainingNet: number;
  } | null>(null);

  useEffect(() => {
    fetchParameters();
  }, []);

  useEffect(() => {
    calculate();
  }, [netSalary, bonusAmount, attachmentRate]);

  const fetchParameters = async () => {
    try {
      const res = await fetch("/api/sa/system-parameters?category=Calculations");
      if (res.ok) {
        const data = await res.json();
        const rate = data.find((p: any) => p.key === "MAAS_HACZI_ORANI");
        if (rate) {
          setAttachmentRate(typeof rate.value === "string" ? JSON.parse(rate.value) : rate.value);
        }
      }
    } catch (error) {
      console.error("Error fetching parameters:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculate = () => {
    const salary = parseFloat(netSalary.replace(",", "."));
    const bonus = parseFloat(bonusAmount.replace(",", ".")) || 0;

    if (isNaN(salary)) {
      setResults(null);
      return;
    }

    const salaryDeduction = salary * (attachmentRate / 100);
    // Usually bonuses/overtime are fully deductible if specified, but standard is 1/4 of total or as specified by court.
    // Here we assume standard 1/4 for both as default.
    const bonusDeduction = bonus * (attachmentRate / 100);
    const totalDeduction = salaryDeduction + bonusDeduction;

    setResults({
      salaryDeduction,
      bonusDeduction,
      totalDeduction,
      remainingNet: (salary + bonus) - totalDeduction
    });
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
          href="/calculations"
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          <ArrowLeft size={20} className="text-slate-600 dark:text-slate-400" />
        </Link>
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Maaş Haczi Hesaplama</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Net maaş ve ek ödemeler üzerinden haciz kesintisini hesaplayın.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Net Maaş (TL)
            </label>
            <input
              type="text"
              value={netSalary}
              onChange={(e) => setNetSalary(e.target.value)}
              placeholder="0,00"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              İkramiye/Mesai vb. (TL)
            </label>
            <input
              type="text"
              value={bonusAmount}
              onChange={(e) => setBonusAmount(e.target.value)}
              placeholder="0,00"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Kesinti Oranı (%)
            </label>
            <input
              type="number"
              value={attachmentRate}
              onChange={(e) => setAttachmentRate(parseFloat(e.target.value))}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            />
          </div>

          <button
            onClick={() => {
              setNetSalary("");
              setBonusAmount("");
              setResults(null);
            }}
            className="mt-4 flex items-center justify-center gap-2 py-3 text-sm font-semibold text-slate-500 hover:text-red-500 transition-colors"
          >
            <RotateCcw size={16} />
            Temizle
          </button>
        </div>

        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-red-600 text-white shadow-xl shadow-red-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-white/20">
              <Wallet size={20} />
            </div>
            <h2 className="font-bold text-lg">Hesaplama Sonucu</h2>
          </div>

          {results ? (
            <div className="flex flex-col gap-4 mt-2">
              <div className="flex justify-between items-center py-2 border-b border-white/10">
                <span className="text-red-100 text-sm">Maaş Kesintisi ({attachmentRate}%)</span>
                <span className="font-bold">{formatCurrency(results.salaryDeduction)}</span>
              </div>
              <div className="flex justify-between items-center py-2 border-b border-white/10">
                <span className="text-red-100 text-sm">Ek Ödeme Kesintisi</span>
                <span className="font-bold">{formatCurrency(results.bonusDeduction)}</span>
              </div>
              <div className="flex justify-between items-center py-3">
                <span className="text-red-100 font-bold">Toplam Kesinti</span>
                <span className="text-2xl font-black">{formatCurrency(results.totalDeduction)}</span>
              </div>
              <div className="mt-4 p-4 rounded-xl bg-white/10 border border-white/20">
                <span className="text-red-100 text-xs uppercase tracking-wider font-bold">Ele Geçecek Net</span>
                <p className="text-3xl font-black mt-1">{formatCurrency(results.remainingNet)}</p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center gap-4">
              <Calculator size={48} className="opacity-20" />
              <p className="text-red-100">
                Lütfen maaş bilgilerini girerek<br />hesaplamayı başlatın.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <Gavel size={18} className="text-red-500" />
          Yasal Bilgilendirme
        </h3>
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
          <p>İcra ve İflas Kanunu (İİK) Madde 83'e göre:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>Maaşların en az 1/4'ü haczedilebilir.</li>
            <li>Borçlunun bakmakla yükümlü olduğu aile bireyleri için gerekli miktar tenzil edildikten sonra kalan kısım haczedilir.</li>
            <li>Nafaka borçlarında 1/4 sınırı uygulanmaz, hakim tarafından belirlenen tutarın tamamı kesilir.</li>
            <li>Birden fazla haciz varsa, bunlar sıraya konur ve önceki haciz bitmeden sonrakine geçilmez.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
