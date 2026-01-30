"use client";

import { useState, useEffect } from "react";
import { 
  ArrowLeft,
  Calculator,
  RotateCcw,
  Shield,
  Copy,
  Check,
  Calendar,
  Download,
  FileText,
  FileSpreadsheet,
  Plus,
  Info
} from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import * as XLSX from "xlsx";
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

interface DistributionRow {
  period: string;
  days: number;
  amount: number;
  quarterlyTotal?: number;
  deductibleAmount?: number;
  kkegAmount?: number;
}

export default function SigortaPoliceCalcPage() {
  const [policyNo, setPolicyNo] = useState<string>("");
  const [policyType, setPolicyType] = useState<string>("Ticari Araç");
  const [policyTypes, setPolicyTypes] = useState<string[]>(["Ticari Araç", "Binek Araç", "Konut", "İşyeri", "Sağlık", "Diğer"]);
  const [loading, setLoading] = useState(true);
  const [totalPremium, setTotalPremium] = useState<string>("");
  const [expenseRate, setExpenseRate] = useState<number>(70);
  const [companyInfo, setCompanyInfo] = useState<any>(null);

  useEffect(() => {
    fetchParameters();
    fetchCompanyInfo();
  }, []);

  const fetchParameters = async () => {
    try {
      const res = await fetch("/api/sa/system-parameters?category=Calculations");
      if (res.ok) {
        const data = await res.json();
        const types = data.find((p: any) => p.key === "POLICE_TUR_LISTESI");
        if (types) {
          const parsedTypes = typeof types.value === "string" ? JSON.parse(types.value) : types.value;
          setPolicyTypes(parsedTypes);
          if (parsedTypes.length > 0 && !parsedTypes.includes(policyType)) {
            setPolicyType(parsedTypes[0]);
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

  const fetchCompanyInfo = async () => {
    try {
      const res = await fetch("/api/companies/active");
      if (res.ok) {
        const data = await res.json();
        setCompanyInfo(data);
      }
    } catch (error) {
      console.error("Error fetching company info:", error);
    }
  };

  const [startDate, setStartDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [duration, setDuration] = useState<number>(12);
  const [description, setDescription] = useState<string>("");
  
  const [results, setResults] = useState<{
    totalDays: number;
    dailyPremium: number;
    distribution: DistributionRow[];
    totalDeductible: number;
    totalKKEG: number;
  } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    calculate();
  }, [totalPremium, startDate, duration, policyType]);

  const calculate = () => {
    const premium = parseFloat(totalPremium.replace(",", "."));
    if (isNaN(premium) || !startDate || !duration) {
      setResults(null);
      return;
    }

    const start = new Date(startDate);
    const end = new Date(start);
    end.setMonth(start.getMonth() + duration);
    end.setDate(end.getDate() - 1);
    
    const totalDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const dailyPremium = premium / totalDays;

    const distribution: DistributionRow[] = [];
    let current = new Date(start);
    let remainingAmount = premium;
    
    const isBinek = policyType === "Binek Araç";
    let runningQuarterlyTotal = 0;
    let totalDeductible = 0;
    let totalKKEG = 0;

    while (current <= end) {
      const year = current.getFullYear();
      const month = current.getMonth();
      
      const firstDayOfMonth = new Date(year, month, 1);
      const lastDayOfMonth = new Date(year, month + 1, 0);
      
      const periodStart = current > firstDayOfMonth ? current : firstDayOfMonth;
      const periodEnd = end < lastDayOfMonth ? end : lastDayOfMonth;
      
      const daysInPeriod = Math.ceil((periodEnd.getTime() - periodStart.getTime()) / (1000 * 60 * 60 * 24)) + 1;
      let amount = daysInPeriod * dailyPremium;
      
      const nextMonth = new Date(year, month + 1, 1);
      if (nextMonth > end) {
        amount = remainingAmount;
      } else {
        remainingAmount -= amount;
      }

      runningQuarterlyTotal += amount;
      
      let quarterlyTotal = undefined;
      if ([2, 5, 8, 11].includes(month) || nextMonth > end) {
        quarterlyTotal = runningQuarterlyTotal;
        runningQuarterlyTotal = 0;
      }

      const row: DistributionRow = {
        period: `${current.toLocaleString('tr-TR', { month: 'long' })} ${year}`,
        days: daysInPeriod,
        amount: amount,
        quarterlyTotal
      };

      if (isBinek) {
        row.deductibleAmount = amount * (expenseRate / 100);
        row.kkegAmount = amount * (1 - expenseRate / 100);
        totalDeductible += row.deductibleAmount;
        totalKKEG += row.kkegAmount;
      }

      distribution.push(row);
      current = new Date(year, month + 1, 1);
    }

    setResults({
      totalDays,
      dailyPremium,
      distribution,
      totalDeductible,
      totalKKEG
    });
  };

  const exportExcel = () => {
    if (!results) return;

    const isBinek = policyType === "Binek Araç";
    const data = results.distribution.map(row => {
      const rowData: any = {
        "Dönem": row.period,
        "Gün Sayısı": row.days,
        "Prim Tutarı": row.amount,
      };

      if (isBinek) {
        rowData[`Gider (%${expenseRate})`] = row.deductibleAmount || 0;
        rowData[`KKEG (Kanunen Kabul Edilmeyen Gider)`] = row.kkegAmount || 0;
      }

      rowData["3 Aylık Toplam"] = row.quarterlyTotal || null;
      
      return rowData;
    });

    // Toplam satırı ekle
    const totalRow: any = {
      "Dönem": "TOPLAM",
      "Gün Sayısı": results.totalDays,
      "Prim Tutarı": results.distribution.reduce((acc, curr) => acc + curr.amount, 0),
    };

    if (isBinek) {
      totalRow[`Gider (%${expenseRate})`] = results.totalDeductible;
      totalRow[`KKEG (Kanunen Kabul Edilmeyen Gider)`] = results.totalKKEG;
    }

    totalRow["3 Aylık Toplam"] = results.distribution.reduce((acc, curr) => acc + curr.amount, 0);

    data.push(totalRow);

    const ws = XLSX.utils.json_to_sheet(data);
    
    // Hücre formatlarını ayarla (Sayısal olması için)
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1');
    for (let R = range.s.r + 1; R <= range.e.r; ++R) {
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const cell_address = { c: C, r: R };
        const cell_ref = XLSX.utils.encode_cell(cell_address);
        if (!ws[cell_ref]) continue;
        
        // Eğer değer sayıysa formatı ayarla
        if (typeof ws[cell_ref].v === 'number') {
          ws[cell_ref].z = '#,##0.00';
        }
      }
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Poliçe Gider Dağılımı");
    XLSX.writeFile(wb, `police_gider_${policyNo || 'hesaplama'}.xlsx`);
  };

  const exportPDF = () => {
    if (!results) return;

    const doc = new jsPDF();
    const isBinek = policyType === "Binek Araç";
    
    // Logo (if exists)
    let startY = 15;
    if (companyInfo?.stampUrl) {
      try {
        doc.addImage(companyInfo.stampUrl, "PNG", 14, 10, 30, 15);
        startY = 35; // Shift content down
      } catch (e) {
        console.error("Logo adding failed:", e);
      }
    }

    // Title
    doc.setFont("helvetica", "bold");
    doc.text("Sigorta Police Gider Hesaplama Raporu", 14, startY);
    
    // Info section
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Police No: ${policyNo || "-"}`, 14, startY + 10);
    doc.text(`Police Turu: ${policyType}`, 14, startY + 15);
    doc.text(`Baslangic Tarihi: ${new Date(startDate).toLocaleDateString('tr-TR')}`, 14, startY + 20);
    doc.text(`Police Suresi: ${duration} Ay`, 14, startY + 25);
    doc.text(`Toplam Tutar: ${formatCurrency(parseFloat(totalPremium.replace(",", ".")))}`, 14, startY + 30);
    if (isBinek) {
      doc.text(`Gider Orani: %${expenseRate}`, 14, startY + 35);
      doc.text(`Toplam Gider: ${formatCurrency(results.totalDeductible)}`, 14, startY + 40);
      doc.text(`Toplam KKEG: ${formatCurrency(results.totalKKEG)}`, 14, startY + 45);
    }
    if (description) doc.text(`Aciklama: ${description}`, 14, startY + (isBinek ? 50 : 35));

    // Table
    const head = [['Donem', 'Gun', 'Prim Tutari']];
    if (isBinek) {
      head[0].push(`Gider (%${expenseRate})`);
      head[0].push(`KKEG`);
    }
    head[0].push('3 Aylik');

    const foot = [['TOPLAM', results.totalDays.toString(), formatCurrency(results.distribution.reduce((acc, curr) => acc + curr.amount, 0))]];
    if (isBinek) {
      foot[0].push(formatCurrency(results.totalDeductible));
      foot[0].push(formatCurrency(results.totalKKEG));
    }
    foot[0].push(formatCurrency(results.distribution.reduce((acc, curr) => acc + curr.amount, 0)));

    autoTable(doc, {
      startY: startY + (isBinek ? (description ? 55 : 50) : (description ? 40 : 35)),
      head: head,
      body: results.distribution.map(row => {
        const bodyRow = [
          row.period,
          row.days.toString(),
          row.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
        ];
        if (isBinek) {
          bodyRow.push((row.deductibleAmount || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
          bodyRow.push((row.kkegAmount || 0).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }));
        }
        bodyRow.push(row.quarterlyTotal ? row.quarterlyTotal.toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "-");
        return bodyRow;
      }),
      foot: foot,
      styles: { font: "helvetica", fontSize: 8 },
      headStyles: { fillColor: [37, 99, 235] },
      footStyles: { fillColor: [241, 245, 249], textColor: [0, 0, 0], fontStyle: 'bold' }
    });

    doc.save(`police_gider_${policyNo || 'hesaplama'}.pdf`);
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sigorta Poliçe Gideri Hesaplama</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Poliçe tutarını gün bazında dönemlere paylaştırın.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="flex flex-col gap-6 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2 mb-2 text-slate-900 dark:text-white font-bold text-lg">
            <Calculator className="w-5 h-5" />
            <h3>Poliçe Bilgileri</h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Poliçe No <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={policyNo}
                onChange={(e) => setPolicyNo(e.target.value)}
                placeholder="Örn: POL2025001"
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
              />
            </div>

            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Poliçe Türü
              </label>
              <select
                value={policyType}
                onChange={(e) => setPolicyType(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all appearance-none"
              >
                {policyTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Poliçe Tutarı (TL) <span className="text-red-500">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={totalPremium}
                onChange={(e) => setTotalPremium(e.target.value)}
                placeholder="0,00"
                className="w-full pl-4 pr-12 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all font-mono text-lg"
              />
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium">₺</span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                Başlangıç Tarihi <span className="text-red-500">*</span>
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
                Poliçe Süresi
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={duration}
                  onChange={(e) => setDuration(parseInt(e.target.value) || 12)}
                  className="w-full pl-4 pr-20 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all"
                />
                <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 font-medium text-sm">Ay ({duration / 12} Yıl)</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
              Açıklama
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Sigortalanan varlık açıklaması"
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-white focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition-all resize-none"
            />
          </div>

          <button
            onClick={() => {
              setTotalPremium("");
              setPolicyNo("");
              setDescription("");
              setStartDate(new Date().toISOString().split('T')[0]);
              setDuration(12);
              setResults(null);
            }}
            className="mt-2 flex items-center justify-center gap-2 py-3 text-sm font-semibold text-slate-500 hover:text-red-500 transition-colors w-full border border-dashed border-slate-300 dark:border-slate-700 rounded-xl hover:bg-red-50 dark:hover:bg-red-900/10 hover:border-red-200"
          >
            <RotateCcw size={16} />
            Formu Temizle
          </button>
        </div>

        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-6 p-6 rounded-2xl bg-blue-600 text-white shadow-xl shadow-blue-500/20">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-white/20">
                <Shield size={20} />
              </div>
              <h2 className="font-bold text-lg">Hesaplama Özeti</h2>
            </div>

            {results ? (
              <div className="flex flex-col gap-4 mt-2">
                <div className="grid grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1 p-3 rounded-xl bg-white/10">
                    <span className="text-blue-100 text-xs uppercase tracking-wider">Toplam Gün</span>
                    <span className="font-bold text-xl">{results.totalDays}</span>
                  </div>
                  <div className="flex flex-col gap-1 p-3 rounded-xl bg-white/10">
                    <span className="text-blue-100 text-xs uppercase tracking-wider">Günlük Maliyet</span>
                    <span className="font-bold text-xl">{formatCurrency(results.dailyPremium)}</span>
                  </div>
                </div>

                <div className="mt-4 flex gap-3">
                  <button 
                    onClick={exportPDF}
                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-white text-blue-600 rounded-xl font-bold hover:bg-blue-50 transition-colors shadow-lg shadow-black/10"
                  >
                    <FileText size={18} />
                    PDF İndir
                  </button>
                  <button 
                    onClick={exportExcel}
                    className="flex-1 flex items-center justify-center gap-2 py-3 bg-emerald-500 text-white rounded-xl font-bold hover:bg-emerald-600 transition-colors shadow-lg shadow-black/10"
                  >
                    <FileSpreadsheet size={18} />
                    Excel İndir
                  </button>
                </div>
              </div>
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 opacity-50 text-center min-h-[200px]">
                <div className="w-16 h-16 rounded-full border-2 border-dashed border-white/40 flex items-center justify-center">
                  <Calculator size={32} />
                </div>
                <p className="text-sm font-medium">
                  Hesaplama yapmak için <br /> poliçe bilgilerini girin.
                </p>
              </div>
            )}
          </div>

          {results && (
            <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden flex flex-col">
              <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
                <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-slate-500" />
                  Dönemsel Dağılım
                </h3>
                <span className="text-xs font-mono text-slate-500 bg-slate-200 dark:bg-slate-700 px-2 py-1 rounded">
                  {results.distribution.length} Dönem
                </span>
              </div>
              <div className="overflow-y-auto max-h-[400px]">
                <table className="w-full text-left border-collapse">
                  <thead className="sticky top-0 bg-white dark:bg-slate-900 z-10 shadow-sm">
                    <tr className="text-[10px] font-bold text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800 uppercase tracking-wider">
                      <th className="px-4 py-3">Dönem</th>
                      <th className="px-4 py-3 text-center">Gün</th>
                      <th className="px-4 py-3 text-right">Prim Tutarı</th>
                      {policyType === "Binek Araç" && (
                        <>
                          <th className="px-4 py-3 text-right text-emerald-600 dark:text-emerald-400">Gider (%{expenseRate})</th>
                          <th className="px-4 py-3 text-right text-red-600 dark:text-red-400">KKEG (Kanunen Kabul Edilmeyen Gider)</th>
                        </>
                      )}
                      <th className="px-4 py-3 text-right text-blue-600">3 Aylık</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {results.distribution.map((row, index) => (
                      <tr key={index} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors text-sm">
                        <td className="px-4 py-3 font-medium text-slate-900 dark:text-white">
                          {row.period}
                        </td>
                        <td className="px-4 py-3 text-center text-slate-600 dark:text-slate-400 font-mono text-xs">
                          {row.days.toString().padStart(2, '0')}
                        </td>
                        <td className="px-4 py-3 text-right font-mono font-medium text-slate-700 dark:text-slate-300">
                          {formatCurrency(row.amount)}
                        </td>
                        {policyType === "Binek Araç" && (
                          <>
                            <td className="px-4 py-3 text-right font-mono text-xs text-emerald-600 dark:text-emerald-500">
                              {formatCurrency(row.deductibleAmount || 0)}
                            </td>
                            <td className="px-4 py-3 text-right font-mono text-xs text-red-600 dark:text-red-500">
                              {formatCurrency(row.kkegAmount || 0)}
                            </td>
                          </>
                        )}
                        <td className="px-4 py-3 text-right font-mono font-bold text-blue-600 dark:text-blue-400">
                          {row.quarterlyTotal ? formatCurrency(row.quarterlyTotal) : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="sticky bottom-0 bg-slate-50 dark:bg-slate-800 border-t border-slate-200 dark:border-slate-700 font-bold text-sm">
                    <tr>
                      <td className="px-4 py-3 text-slate-900 dark:text-white">Toplam</td>
                      <td className="px-4 py-3 text-center text-slate-900 dark:text-white">{results.totalDays}</td>
                      <td className="px-4 py-3 text-right text-slate-900 dark:text-white">
                        {formatCurrency(results.distribution.reduce((acc, curr) => acc + curr.amount, 0))}
                      </td>
                      {policyType === "Binek Araç" && (
                        <>
                          <td className="px-4 py-3 text-right text-emerald-600">
                            {formatCurrency(results.totalDeductible)}
                          </td>
                          <td className="px-4 py-3 text-right text-red-600">
                            {formatCurrency(results.totalKKEG)}
                          </td>
                        </>
                      )}
                      <td className="px-4 py-3 text-right text-blue-600 dark:text-blue-400">
                        {formatCurrency(results.distribution.reduce((acc, curr) => acc + curr.amount, 0))}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              
              {policyType === "Binek Araç" && (
                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
                      <Info size={14} />
                      Binek Araç Gider Kısıtlaması Özeti
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-1">
                      <div className="p-3 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700">
                        <div className="text-[10px] text-slate-500 uppercase">Toplam Poliçe Tutarı</div>
                        <div className="text-sm font-bold text-slate-900 dark:text-white">
                          {formatCurrency(results.distribution.reduce((acc, curr) => acc + curr.amount, 0))}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-100 dark:border-emerald-900/30">
                        <div className="text-[10px] text-emerald-600 uppercase">Gider Yazılabilir (%{expenseRate})</div>
                        <div className="text-sm font-bold text-emerald-700 dark:text-emerald-400">
                          {formatCurrency(results.totalDeductible)}
                        </div>
                      </div>
                      <div className="p-3 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-100 dark:border-red-900/30">
                        <div className="text-[10px] text-red-600 uppercase">Kanunen Kabul Edilmeyen Gider (%{100 - expenseRate})</div>
                        <div className="text-sm font-bold text-red-700 dark:text-red-400">
                          {formatCurrency(results.totalKKEG)}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
