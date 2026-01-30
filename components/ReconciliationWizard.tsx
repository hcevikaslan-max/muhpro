"use client";

import { useState, useEffect } from "react";
import { X, ChevronRight, ChevronLeft, Upload, Check, AlertCircle, FileText, Download, Cpu, Plus, XCircle, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import * as XLSX from 'xlsx';
import { runComparisonRobot, StatementLine, ComparisonResult } from "@/lib/comparison-robot";

interface ReconciliationWizardProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function ReconciliationWizard({ isOpen, onClose }: ReconciliationWizardProps) {
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  
  const [ledgerData, setLedgerData] = useState<StatementLine[]>([]);
  const [ledgerFiles, setLedgerFiles] = useState<string[]>([]);
  const [statementData, setStatementData] = useState<StatementLine[]>([]);
  const [statementFiles, setStatementFiles] = useState<string[]>([]);
  const [comparisonResult, setComparisonResult] = useState<ComparisonResult | null>(null);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, target: "ledger" | "statement") => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: 'binary' });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        
        // 1. Read as array of arrays to find header
        const rawRows = XLSX.utils.sheet_to_json(ws, { header: 1 }) as any[][];
        
        // 2. Find header row
        let headerRowIndex = 0;
        let headers: string[] = [];
        
        for (let i = 0; i < Math.min(20, rawRows.length); i++) {
          const rowStr = rawRows[i].join(" ").toLocaleUpperCase('tr-TR');
          if (rowStr.includes("TARİH") && (rowStr.includes("BORÇ") || rowStr.includes("ALACAK") || rowStr.includes("TUTAR"))) {
              headerRowIndex = i;
              headers = rawRows[i].map(h => h?.toString().trim() || "");
              break;
          }
        }

        // Fallback to row 0 if not found
        if (headers.length === 0) {
             headers = (rawRows[0] || []).map(h => h?.toString().trim() || "");
        }

        const parsedData: StatementLine[] = [];

        for (let i = headerRowIndex + 1; i < rawRows.length; i++) {
             const row = rawRows[i];
             if (!row || row.length === 0) continue;

             // Check for General Total rows to skip
             const rowString = row.join(" ").toLocaleUpperCase('tr-TR');
             if (rowString.includes("GENEL TOPLAM") || rowString.includes("TOPLAM BAKİYE")) {
                 continue;
             }

             const line: StatementLine = {
                 date: "",
                 description: "",
                 documentNo: "",
                 debit: 0,
                 credit: 0,
                 balance: 0
             };

             headers.forEach((header, index) => {
                 if (!header) return;
                 const val = row[index];
                 const h = header.toLocaleUpperCase('tr-TR');
                 
                 if (h.includes("TARİH")) line.date = String(val); // Better date parsing needed ideally
                 else if (h.includes("FİŞ") || h.includes("BELGE") || h.includes("REF")) line.documentNo = String(val);
                 else if (h.includes("AÇIKLAMA")) line.description = String(val);
                 else if (h === "BORÇ") line.debit = parseAmount(val);
                 else if (h === "ALACAK") line.credit = parseAmount(val);
                 else if (h === "BAKİYE") line.balance = parseAmount(val);
             });

             // Fallback if debit/credit not explicit but "Tutar" exists (simple logic)
             if (line.debit === 0 && line.credit === 0) {
                 // Try to find generic Amount column? 
                 // For now, assume Muavin always has Borç/Alacak
             }
             
             if (line.date || line.debit > 0 || line.credit > 0) {
                 parsedData.push(line);
             }
        }
        
        if (target === "ledger") {
          setLedgerData(prev => [...prev, ...parsedData]);
          setLedgerFiles(prev => [...prev, file.name]);
        } else {
          setStatementData(prev => [...prev, ...parsedData]);
          setStatementFiles(prev => [...prev, file.name]);
        }
        
        toast.success(`${file.name} başarıyla eklendi (${parsedData.length} satır).`);
      } catch (error) {
        console.error(error);
        toast.error("Dosya okunurken hata oluştu.");
      }
    };
    reader.readAsBinaryString(file);
    e.target.value = '';
  };

  const parseAmount = (val: any): number => {
    if (typeof val === "number") return val;
    if (!val) return 0;
    const str = val.toString().replace(/[^0-9,.-]/g, "");
    if (str.includes(",") && str.includes(".")) {
         return parseFloat(str.replace(/\./g, "").replace(",", "."));
    }
    if (str.includes(",")) return parseFloat(str.replace(",", "."));
    return parseFloat(str);
  };

  const handleRunRobot = () => {
    if (ledgerData.length === 0 || statementData.length === 0) {
      toast.error("Karşılaştırma için her iki dosyanın da yüklü olması gerekir.");
      return;
    }
    const result = runComparisonRobot(ledgerData, statementData);
    setComparisonResult(result);
    setStep(3);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-xl flex items-center justify-center">
              <Cpu size={24} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">Akıllı Karşılaştırma</h3>
              <p className="text-xs text-slate-500 font-medium">Ekstreleri otomatik karşılaştırın ve farkları bulun.</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-400">
            <X size={20} />
          </button>
        </div>

        {/* Wizard Steps Indicator */}
        <div className="px-6 py-4 bg-slate-50/50 dark:bg-slate-800/30 border-b border-slate-100 dark:border-slate-800 flex justify-center gap-12">
          {[
            { id: 1, label: "Kendi Ekstreleriniz" },
            { id: 2, label: "Karşı Taraf Ekstreleri" },
            { id: 3, label: "Karşılaştırma Sonuçları" }
          ].map((s) => (
            <div key={s.id} className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold transition-all ${
                step === s.id ? "bg-blue-600 text-white ring-4 ring-blue-600/20" : 
                step > s.id ? "bg-emerald-500 text-white" : "bg-slate-200 dark:bg-slate-700 text-slate-500"
              }`}>
                {step > s.id ? <Check size={14} /> : s.id}
              </div>
              <span className={`text-sm font-bold ${step === s.id ? "text-slate-900 dark:text-white" : "text-slate-400"}`}>{s.label}</span>
            </div>
          ))}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {step === 1 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="p-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-center space-y-6 bg-slate-50/30">
                <div className="w-20 h-20 bg-blue-100 dark:bg-blue-900/30 text-blue-600 rounded-2xl flex items-center justify-center mx-auto shadow-xl shadow-blue-500/10">
                  <Upload size={40} />
                </div>
                <div className="max-w-md mx-auto">
                  <h4 className="font-black text-2xl text-slate-900 dark:text-white mb-2">Kendi Ekstrelerinizi Yükleyin</h4>
                  <p className="text-slate-500 font-medium">Muhasebe sisteminizden aldığınız bir veya birden fazla Excel dosyasını buraya ekleyin.</p>
                </div>
                <div className="flex flex-col items-center gap-4">
                  <input type="file" accept=".xlsx, .xls" onChange={(e) => handleFileUpload(e, "ledger")} className="hidden" id="ledger-upload" />
                  <label htmlFor="ledger-upload" className="inline-flex items-center gap-3 px-8 py-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl cursor-pointer transition-all shadow-xl shadow-blue-600/30 hover:-translate-y-1">
                    <Plus size={24} /> Dosya Ekle
                  </label>
                  {ledgerFiles.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2">
                      {ledgerFiles.map((name, i) => (
                        <div key={i} className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 shadow-sm">
                          <FileText size={14} className="text-blue-500" />
                          {name}
                          <button onClick={() => {
                            setLedgerFiles(prev => prev.filter((_, idx) => idx !== i));
                            if (ledgerFiles.length === 1) setLedgerData([]);
                          }} className="hover:text-red-500 transition-colors"><X size={14} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {ledgerData.length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Yüklenen Veri Önizleme ({ledgerData.length} Satır)</span>
                    <button onClick={() => {setLedgerData([]); setLedgerFiles([]);}} className="text-xs text-red-500 font-bold hover:underline">Temizle</button>
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="sticky top-0 bg-white dark:bg-slate-900 shadow-sm">
                        <tr>
                          <th className="p-3 font-bold text-slate-400">TARİH</th>
                          <th className="p-3 font-bold text-slate-400">AÇIKLAMA</th>
                          <th className="p-3 font-bold text-slate-400 text-right">BORÇ</th>
                          <th className="p-3 font-bold text-slate-400 text-right">ALACAK</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {ledgerData.slice(0, 50).map((row, i) => (
                          <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="p-3 font-medium">{row.date}</td>
                            <td className="p-3 text-slate-500 truncate max-w-[300px]">{row.description}</td>
                            <td className="p-3 text-right font-bold text-red-600">{row.debit > 0 ? row.debit.toLocaleString('tr-TR') : "-"}</td>
                            <td className="p-3 text-right font-bold text-emerald-600">{row.credit > 0 ? row.credit.toLocaleString('tr-TR') : "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="p-12 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-3xl text-center space-y-6 bg-slate-50/30">
                <div className="w-20 h-20 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto shadow-xl shadow-emerald-500/10">
                  <Upload size={40} />
                </div>
                <div className="max-w-md mx-auto">
                  <h4 className="font-black text-2xl text-slate-900 dark:text-white mb-2">Karşı Tarafın Ekstrelerini Yükleyin</h4>
                  <p className="text-slate-500 font-medium">Karşı firmadan gelen bir veya birden fazla Excel dosyasını buraya ekleyin.</p>
                </div>
                <div className="flex flex-col items-center gap-4">
                  <input type="file" accept=".xlsx, .xls" onChange={(e) => handleFileUpload(e, "statement")} className="hidden" id="statement-upload" />
                  <label htmlFor="statement-upload" className="inline-flex items-center gap-3 px-8 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl cursor-pointer transition-all shadow-xl shadow-emerald-600/30 hover:-translate-y-1">
                    <Plus size={24} /> Dosya Ekle
                  </label>
                  {statementFiles.length > 0 && (
                    <div className="flex flex-wrap justify-center gap-2">
                      {statementFiles.map((name, i) => (
                        <div key={i} className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-xs font-bold border border-slate-200 dark:border-slate-700 shadow-sm">
                          <FileText size={14} className="text-emerald-500" />
                          {name}
                          <button onClick={() => {
                            setStatementFiles(prev => prev.filter((_, idx) => idx !== i));
                            if (statementFiles.length === 1) setStatementData([]);
                          }} className="hover:text-red-500 transition-colors"><X size={14} /></button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              {statementData.length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                  <div className="bg-slate-50 dark:bg-slate-800/50 px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                    <span className="text-xs font-black text-slate-500 uppercase tracking-widest">Karşı Taraf Veri Önizleme ({statementData.length} Satır)</span>
                    <button onClick={() => {setStatementData([]); setStatementFiles([]);}} className="text-xs text-red-500 font-bold hover:underline">Temizle</button>
                  </div>
                  <div className="max-h-60 overflow-y-auto">
                    <table className="w-full text-xs text-left">
                      <thead className="sticky top-0 bg-white dark:bg-slate-900 shadow-sm">
                        <tr>
                          <th className="p-3 font-bold text-slate-400">TARİH</th>
                          <th className="p-3 font-bold text-slate-400">AÇIKLAMA</th>
                          <th className="p-3 font-bold text-slate-400 text-right">BORÇ</th>
                          <th className="p-3 font-bold text-slate-400 text-right">ALACAK</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {statementData.slice(0, 50).map((row, i) => (
                          <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                            <td className="p-3 font-medium">{row.date}</td>
                            <td className="p-3 text-slate-500 truncate max-w-[300px]">{row.description}</td>
                            <td className="p-3 text-right font-bold text-red-600">{row.debit > 0 ? row.debit.toLocaleString('tr-TR') : "-"}</td>
                            <td className="p-3 text-right font-bold text-emerald-600">{row.credit > 0 ? row.credit.toLocaleString('tr-TR') : "-"}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 3 && comparisonResult && (
            <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-6 rounded-3xl text-white shadow-xl shadow-blue-500/20">
                  <p className="text-xs font-black uppercase tracking-widest opacity-70 mb-2">BENİM BAKİYEM</p>
                  <p className="text-3xl font-black">{new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(comparisonResult.summary.myTotalDebit - comparisonResult.summary.myTotalCredit)}</p>
                  <div className="mt-4 flex justify-between text-[10px] font-bold opacity-80 border-t border-white/20 pt-3">
                    <span>BORÇ: {comparisonResult.summary.myTotalDebit.toLocaleString()}</span>
                    <span>ALACAK: {comparisonResult.summary.myTotalCredit.toLocaleString()}</span>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 p-6 rounded-3xl text-white shadow-xl shadow-emerald-500/20">
                  <p className="text-xs font-black uppercase tracking-widest opacity-70 mb-2">KARŞI BAKİYE</p>
                  <p className="text-3xl font-black">{new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(comparisonResult.summary.theirTotalCredit - comparisonResult.summary.theirTotalDebit)}</p>
                  <div className="mt-4 flex justify-between text-[10px] font-bold opacity-80 border-t border-white/20 pt-3">
                    <span>BORÇ: {comparisonResult.summary.theirTotalDebit.toLocaleString()}</span>
                    <span>ALACAK: {comparisonResult.summary.theirTotalCredit.toLocaleString()}</span>
                  </div>
                </div>
                <div className={`${Math.abs(comparisonResult.summary.difference) < 0.01 ? "bg-gradient-to-br from-slate-800 to-slate-900" : "bg-gradient-to-br from-red-600 to-red-700"} p-6 rounded-3xl text-white shadow-xl`}>
                  <p className="text-xs font-black uppercase tracking-widest opacity-70 mb-2">TOPLAM FARK</p>
                  <p className="text-3xl font-black">{new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(comparisonResult.summary.difference)}</p>
                  <div className="mt-4 flex items-center gap-2 text-[10px] font-bold opacity-80 border-t border-white/20 pt-3">
                    <AlertCircle size={14} />
                    <span>{Math.abs(comparisonResult.summary.difference) < 0.01 ? "Tam Mutabakat Sağlandı" : "Kayıtlar Arasında Fark Var"}</span>
                  </div>
                </div>
              </div>

              <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-lg">
                <div className="bg-slate-50 dark:bg-slate-800/50 px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
                  <h4 className="font-black text-slate-900 dark:text-white uppercase tracking-widest text-sm">DETAYLI KARŞILAŞTIRMA RAPORU</h4>
                  <div className="flex gap-2">
                    <span className="px-3 py-1 bg-emerald-100 dark:bg-emerald-900/30 text-emerald-600 rounded-full text-[10px] font-black">{comparisonResult.matched.length} EŞLEŞEN</span>
                    <span className="px-3 py-1 bg-red-100 dark:bg-red-900/30 text-red-600 rounded-full text-[10px] font-black">{comparisonResult.mismatched.length} FARKLI</span>
                  </div>
                </div>
                <div className="max-h-[400px] overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="sticky top-0 bg-white dark:bg-slate-900 shadow-sm">
                      <tr>
                        <th className="p-4 font-bold text-slate-400">DURUM</th>
                        <th className="p-4 font-bold text-slate-400">BENİM KAYDIM</th>
                        <th className="p-4 font-bold text-slate-400">KARŞI KAYIT</th>
                        <th className="p-4 font-bold text-slate-400">ROBOT NOTU</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {comparisonResult.mismatched.map((m, i) => (
                        <tr key={i} className="bg-red-50/30 dark:bg-red-900/5 hover:bg-red-50/50 transition-colors">
                          <td className="p-4">
                            <div className="flex items-center gap-2 text-red-600 font-black">
                              <XCircle size={16} /> FARK
                            </div>
                          </td>
                          <td className="p-4">
                            {m.myLine ? (
                              <div className="space-y-1">
                                <p className="font-bold">{m.myLine.date}</p>
                                <p className="text-slate-500 truncate max-w-[200px]">{m.myLine.description}</p>
                                <p className="text-blue-600 font-black">{m.myLine.debit > 0 ? `${m.myLine.debit.toLocaleString()} (B)` : `${m.myLine.credit.toLocaleString()} (A)`}</p>
                              </div>
                            ) : "-"}
                          </td>
                          <td className="p-4">
                            {m.theirLine ? (
                              <div className="space-y-1">
                                <p className="font-bold">{m.theirLine.date}</p>
                                <p className="text-slate-500 truncate max-w-[200px]">{m.theirLine.description}</p>
                                <p className="text-emerald-600 font-black">{m.theirLine.debit > 0 ? `${m.theirLine.debit.toLocaleString()} (B)` : `${m.theirLine.credit.toLocaleString()} (A)`}</p>
                              </div>
                            ) : "-"}
                          </td>
                          <td className="p-4 font-bold text-red-700">{m.reason}</td>
                        </tr>
                      ))}
                      {comparisonResult.matched.map((l, i) => (
                        <tr key={i} className="opacity-60 hover:opacity-100 transition-opacity">
                          <td className="p-4">
                            <div className="flex items-center gap-2 text-emerald-600 font-black">
                              <CheckCircle size={16} /> EŞLEŞTİ
                            </div>
                          </td>
                          <td className="p-4">{l.date} - {l.debit || l.credit} TL</td>
                          <td className="p-4">{l.date} - {l.credit || l.debit} TL</td>
                          <td className="p-4 text-slate-400 italic font-medium">Kayıtlar tam olarak eşleşti.</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50 rounded-b-2xl">
          <button
            onClick={() => setStep(step - 1)}
            disabled={step === 1}
            className="flex items-center gap-2 px-8 py-3 text-slate-600 dark:text-slate-400 font-black hover:bg-slate-200 dark:hover:bg-slate-700 rounded-2xl transition-all disabled:opacity-0"
          >
            <ChevronLeft size={20} /> GERİ
          </button>
          
          <div className="flex gap-4">
            {step === 2 && (
              <button
                onClick={handleRunRobot}
                disabled={ledgerData.length === 0 || statementData.length === 0}
                className="flex items-center gap-3 px-10 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl transition-all shadow-xl shadow-emerald-500/30 hover:-translate-y-1 disabled:opacity-50"
              >
                <Cpu size={24} /> KARŞILAŞTIR
              </button>
            )}
            
            {step === 1 && (
              <button
                onClick={() => setStep(2)}
                disabled={ledgerData.length === 0}
                className="flex items-center gap-3 px-10 py-4 bg-blue-600 hover:bg-blue-700 text-white font-black rounded-2xl transition-all shadow-xl shadow-blue-500/30 hover:-translate-y-1 disabled:opacity-50"
              >
                DEVAM ET <ChevronRight size={24} />
              </button>
            )}

            {step === 3 && (
              <>
                <button
                    onClick={handleExport}
                    className="flex items-center gap-3 px-10 py-4 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-2xl transition-all shadow-xl shadow-emerald-500/30 hover:-translate-y-1"
                >
                    <Download size={24} /> EXCEL'E AKTAR
                </button>
                <button
                    onClick={onClose}
                    className="flex items-center gap-3 px-10 py-4 bg-slate-900 dark:bg-white dark:text-slate-900 text-white font-black rounded-2xl transition-all shadow-xl hover:-translate-y-1"
                >
                    KAPAT
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
