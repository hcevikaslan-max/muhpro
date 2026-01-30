"use client";

import { useState, useEffect } from "react";
import { 
  ArrowLeft,
  Calendar,
  RotateCcw,
  Calculator,
  History,
  Info
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface LeaveRight {
  minYear: number;
  maxYear: number | null;
  days: number;
}

export default function YillikIzinCalcPage() {
  const [startDate, setStartDate] = useState<string>("");
  const [calcDate, setCalcDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [age, setAge] = useState<string>("");
  const [leaveRights, setLeaveRights] = useState<LeaveRight[]>([]);
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<{
    totalYears: number;
    totalDays: number;
    description: string;
  } | null>(null);

  useEffect(() => {
    fetchParameters();
  }, []);

  useEffect(() => {
    calculate();
  }, [startDate, calcDate, age, leaveRights]);

  const fetchParameters = async () => {
    try {
      const res = await fetch("/api/sa/system-parameters?category=Calculations");
      if (res.ok) {
        const data = await res.json();
        const rights = data.find((p: any) => p.key === "YILLIK_IZIN_HAKLARI");
        if (rights) {
          setLeaveRights(typeof rights.value === "string" ? JSON.parse(rights.value) : rights.value);
        }
      }
    } catch (error) {
      console.error("Error fetching parameters:", error);
    } finally {
      setLoading(false);
    }
  };

  const calculate = () => {
    if (!startDate || !calcDate) {
      setResults(null);
      return;
    }

    const start = new Date(startDate);
    const end = new Date(calcDate);
    const userAge = parseInt(age);

    if (isNaN(start.getTime()) || isNaN(end.getTime()) || end < start) {
      setResults(null);
      return;
    }

    const diffTime = Math.abs(end.getTime() - start.getTime());
    const totalYears = Math.floor(diffTime / (1000 * 60 * 60 * 24 * 365.25));

    let days = 0;
    let description = "";

    // Age rule: Under 18 or over 50 get at least 20 days
    if (userAge < 18 || userAge >= 50) {
      days = 20;
      description = "18 yaş altı veya 50 yaş üstü çalışanlar için minimum 20 gün izin hakkı uygulanmıştır.";
    } else {
      const right = leaveRights.find(r => 
        totalYears >= r.minYear && (r.maxYear === null || totalYears < r.maxYear)
      );
      days = right ? right.days : (totalYears >= 1 ? 14 : 0);
      description = totalYears >= 1 
        ? `${totalYears} yıl kıdem için standart izin hakkı.`
        : "1 yıldan az kıdemi olan çalışanların yasal yıllık izin hakkı bulunmamaktadır.";
    }

    setResults({
      totalYears,
      totalDays: days,
      description
    });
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Yıllık İzin Hesaplama</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">İşe giriş tarihine göre yıllık izin hak edişini hesaplayın.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              İşe Giriş Tarihi
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Hesaplama Tarihi
            </label>
            <input
              type="date"
              value={calcDate}
              onChange={(e) => setCalcDate(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            />
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Çalışan Yaşı (Opsiyonel)
            </label>
            <input
              type="number"
              value={age}
              onChange={(e) => setAge(e.target.value)}
              placeholder="Yaş giriniz"
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
            />
            <p className="text-[10px] text-slate-400">18 yaş altı ve 50 yaş üstü için yasal sınır 20 gündür.</p>
          </div>

          <button
            onClick={() => {
              setStartDate("");
              setAge("");
              setResults(null);
            }}
            className="mt-4 flex items-center justify-center gap-2 py-3 text-sm font-semibold text-slate-500 hover:text-red-500 transition-colors"
          >
            <RotateCcw size={16} />
            Temizle
          </button>
        </div>

        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-orange-500 text-white shadow-xl shadow-orange-500/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-white/20">
              <Calendar size={20} />
            </div>
            <h2 className="font-bold text-lg">Hesaplama Sonucu</h2>
          </div>

          {results ? (
            <div className="flex flex-col gap-6 mt-2">
              <div className="flex flex-col gap-1">
                <span className="text-orange-100 text-sm">Toplam Kıdem</span>
                <span className="text-3xl font-bold">{results.totalYears} Yıl</span>
              </div>

              <div className="flex flex-col gap-1">
                <span className="text-orange-100 text-sm">Yıllık İzin Hakkı</span>
                <div className="flex items-baseline gap-2">
                  <span className="text-5xl font-black">{results.totalDays}</span>
                  <span className="text-xl font-bold">Gün</span>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-white/10 border border-white/20 flex gap-3">
                <Info size={20} className="shrink-0" />
                <p className="text-sm leading-relaxed">
                  {results.description}
                </p>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full py-12 text-center gap-4">
              <Calculator size={48} className="opacity-20" />
              <p className="text-orange-100">
                Lütfen geçerli tarihler girerek<br />hesaplamayı başlatın.
              </p>
            </div>
          )}
        </div>
      </div>

      <div className="p-6 rounded-2xl bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800">
        <h3 className="font-bold text-slate-900 dark:text-white mb-4 flex items-center gap-2">
          <History size={18} className="text-blue-500" />
          Yasal Bilgilendirme
        </h3>
        <div className="space-y-3 text-sm text-slate-600 dark:text-slate-400">
          <p>4857 sayılı İş Kanunu'na göre yıllık ücretli izin süreleri:</p>
          <ul className="list-disc list-inside space-y-1 ml-2">
            <li>1 yıldan 5 yıla kadar (5 yıl dahil) olanlara 14 günden,</li>
            <li>5 yıldan fazla 15 yıldan az olanlara 20 günden,</li>
            <li>15 yıl (dahil) ve daha fazla olanlara 26 günden az olamaz.</li>
            <li>Yer altı işlerinde çalışan işçilerin yıllık ücretli izin süreleri dörder gün arttırılarak uygulanır.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
