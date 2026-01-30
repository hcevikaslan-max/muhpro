"use client";

import { useState } from "react";
import * as XLSX from "xlsx";
import { Upload, FileSpreadsheet, ArrowRightLeft, AlertCircle, CheckCircle, XCircle, Download } from "lucide-react";
import { toast } from "react-hot-toast";

interface ExcelRow {
  [key: string]: any;
}

interface ComparisonResult {
  matches: { left: ExcelRow; right: ExcelRow; diff?: number; dateDiff?: number }[];
  potentialMatches: { left: ExcelRow; right: ExcelRow; diff?: number; dateDiff?: number }[]; // Date mismatch
  leftOnly: ExcelRow[];
  rightOnly: ExcelRow[];
}

export default function ComparePage() {
  const [leftFiles, setLeftFiles] = useState<File[]>([]);
  const [rightFiles, setRightFiles] = useState<File[]>([]);
  const [leftData, setLeftData] = useState<ExcelRow[]>([]);
  const [rightData, setRightData] = useState<ExcelRow[]>([]);
  const [result, setResult] = useState<ComparisonResult | null>(null);
  const [comparing, setComparing] = useState(false);

  // Simple column mapping state (assuming standard naming or user selection later, keeping simple for now)
  // For MVP, we search for "Tutar", "Amount", "Borç", "Alacak" or assume the last numeric column is amount.
  
  const readExcel = (file: File): Promise<ExcelRow[]> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = e.target?.result;
          const workbook = XLSX.read(data, { type: "array" });
          const sheetName = workbook.SheetNames[0];
          const sheet = workbook.Sheets[sheetName];
          
          // 1. Read as array of arrays to find header
          const rawRows = XLSX.utils.sheet_to_json(sheet, { header: 1 }) as any[][];
          
          // 2. Find header row (look for typical Muavin columns)
          let headerRowIndex = 0;
          let headers: string[] = [];
          
          for (let i = 0; i < Math.min(20, rawRows.length); i++) {
            // Robust upper case for Turkish
            const rowStr = rawRows[i].join(" ").toLocaleUpperCase('tr-TR');
            // Check for standard or Turkish specific headers
            if (rowStr.includes("TARİH") && (rowStr.includes("BORÇ") || rowStr.includes("ALACAK") || rowStr.includes("TUTAR"))) {
                headerRowIndex = i;
                headers = rawRows[i].map(h => h?.toString().trim() || "");
                break;
            }
          }

          // If standard headers not found, fallback to row 0
          if (headers.length === 0) {
             headers = (rawRows[0] || []).map(h => h?.toString().trim() || "");
          }

          // 3. Process data rows
          const formattedData: ExcelRow[] = [];
          
          for (let i = headerRowIndex + 1; i < rawRows.length; i++) {
             const row = rawRows[i];
             if (!row || row.length === 0) continue;

             // Check for General Total rows to skip
             const rowString = row.join(" ").toLocaleUpperCase('tr-TR');
             if (rowString.includes("GENEL TOPLAM") || rowString.includes("TOPLAM BAKİYE")) {
                 continue;
             }

             const rowData: ExcelRow = {};
             let hasValue = false;

             headers.forEach((header, index) => {
                 if (!header) return;
                 let val = row[index];
                 
                 // Normalize Muavin columns to standard keys for easier matching
                 const h = header.toLocaleUpperCase('tr-TR');
                 if (h.includes("TARİH")) header = "Date";
                 else if (h.includes("FİŞ") || h.includes("BELGE") || h.includes("REF")) header = "DocumentNo";
                 else if (h.includes("AÇIKLAMA")) header = "Description";
                 else if (h === "BORÇ") header = "Debit";
                 else if (h === "ALACAK") header = "Credit";
                 else if (h === "BAKİYE") header = "Balance";

                 rowData[header] = val;
                 if (val) hasValue = true;
             });

             if (hasValue) {
                 formattedData.push(rowData);
             }
          }
          
          resolve(formattedData);
        } catch (error) {
          reject(error);
        }
      };
      reader.readAsArrayBuffer(file);
    });
  };

  const handleFilesChange = async (files: FileList | null, side: "left" | "right") => {
    if (!files || files.length === 0) return;

    const newFiles = Array.from(files);
    if (side === "left") {
        const updatedFiles = [...leftFiles, ...newFiles];
        setLeftFiles(updatedFiles);
        
        // Read and merge
        const allData: ExcelRow[] = [];
        for (const f of updatedFiles) {
            try {
                const data = await readExcel(f);
                // Add source info if needed, or just merge
                allData.push(...data);
            } catch (e) {
                toast.error(`${f.name} okunamadı`);
            }
        }
        setLeftData(allData);
        toast.success(`${newFiles.length} dosya eklendi (Toplam: ${allData.length} satır)`);
    } else {
        const updatedFiles = [...rightFiles, ...newFiles];
        setRightFiles(updatedFiles);

        // Read and merge
        const allData: ExcelRow[] = [];
        for (const f of updatedFiles) {
            try {
                const data = await readExcel(f);
                allData.push(...data);
            } catch (e) {
                toast.error(`${f.name} okunamadı`);
            }
        }
        setRightData(allData);
        toast.success(`${newFiles.length} dosya eklendi (Toplam: ${allData.length} satır)`);
    }
  };

  const clearFiles = (side: "left" | "right") => {
      if (side === "left") {
          setLeftFiles([]);
          setLeftData([]);
      } else {
          setRightFiles([]);
          setRightData([]);
      }
  };

  const getAmount = (row: ExcelRow): number => {
    // If we have Debit/Credit normalized columns
    if (row["Debit"] !== undefined || row["Credit"] !== undefined) {
        const debit = parseAmount(row["Debit"]);
        const credit = parseAmount(row["Credit"]);
        // For comparison, we usually compare absolute values or check cross-match (Debit vs Credit)
        // But here we need a single value. Let's return net.
        // Or better: return the non-zero one if only one exists.
        if (debit !== 0 && credit === 0) return debit;
        if (credit !== 0 && debit === 0) return credit; // Treat credit as positive for magnitude matching? No, better to keep sign if needed.
        return debit - credit;
    }

    // Heuristic for other columns
    const keys = Object.keys(row);
    for (const key of keys) {
      const lower = key.toLowerCase();
      if (lower.includes("tutar") || lower.includes("amount") || lower.includes("bakiye")) {
          return parseAmount(row[key]);
      }
    }
    
    // Fallback: first numeric
    for (const key of keys) {
       const val = row[key];
       if (typeof val === "number") return val;
       if (typeof val === "string" && /^[0-9,.-]+$/.test(val)) return parseAmount(val);
    }
    return 0;
  };

  const getDocNo = (row: ExcelRow): string => {
      if (row["DocumentNo"]) return String(row["DocumentNo"]).trim();
      // Try to find other doc no columns
      const keys = Object.keys(row);
      for (const key of keys) {
          const lower = key.toLowerCase();
          if (lower.includes("fiş") || lower.includes("belge") || lower.includes("doc") || lower.includes("ref")) {
              return String(row[key]).trim();
          }
      }
      return "";
  };

  const parseAmount = (val: any): number => {
    if (typeof val === "number") return val;
    if (!val) return 0;
    const str = val.toString().replace(/[^0-9,.-]/g, "");
    // Turkish format 1.000,00 -> 1000.00
    if (str.includes(",") && str.includes(".")) {
         return parseFloat(str.replace(/\./g, "").replace(",", "."));
    }
    if (str.includes(",")) return parseFloat(str.replace(",", "."));
    return parseFloat(str);
  };

  const renderTableHeaders = (row: ExcelRow) => {
      const standardKeys = ["Date", "DocumentNo", "Description", "Debit", "Credit", "Balance"];
      const otherKeys = Object.keys(row).filter(k => !standardKeys.includes(k)).slice(0, 2);
      const allKeys = [...standardKeys.filter(k => row[k] !== undefined), ...otherKeys];
      
      return (
          <tr>
              {allKeys.map(k => (
                  <th key={k} className="p-3 text-left font-bold text-slate-500">
                      {k === "Date" ? "Tarih" : 
                       k === "DocumentNo" ? "Fiş No" : 
                       k === "Description" ? "Açıklama" : 
                       k === "Debit" ? "Borç" : 
                       k === "Credit" ? "Alacak" : 
                       k === "Balance" ? "Bakiye" : k}
                  </th>
              ))}
          </tr>
      );
  };

  const renderTableRows = (rows: ExcelRow[]) => {
      if (!rows.length) return null;
      const row = rows[0];
      const standardKeys = ["Date", "DocumentNo", "Description", "Debit", "Credit", "Balance"];
      const otherKeys = Object.keys(row).filter(k => !standardKeys.includes(k)).slice(0, 2);
      const allKeys = [...standardKeys.filter(k => row[k] !== undefined), ...otherKeys];

      return rows.map((r, i) => (
          <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
              {allKeys.map(k => (
                  <td key={k} className="p-3 text-slate-700 dark:text-slate-300">
                      {typeof r[k] === 'number' ? r[k].toLocaleString('tr-TR', { minimumFractionDigits: 2 }) : r[k]}
                  </td>
              ))}
          </tr>
      ));
  };

  const parseDate = (val: any): Date | null => {
      if (!val) return null;
      if (val instanceof Date) return val;
      if (typeof val === 'number') {
          return new Date(Math.round((val - 25569)*86400*1000));
      }
      if (typeof val === 'string') {
          const parts = val.trim().split('.');
          if (parts.length === 3) return new Date(parseInt(parts[2]), parseInt(parts[1]) - 1, parseInt(parts[0]));
          const d = new Date(val);
          if (!isNaN(d.getTime())) return d;
      }
      return null;
  };

  const compare = () => {
    if (leftData.length === 0 || rightData.length === 0) {
      toast.error("Lütfen iki dosyayı da yükleyin");
      return;
    }

    setComparing(true);
    setTimeout(() => {
      const matches: { left: ExcelRow; right: ExcelRow; diff?: number; dateDiff?: number }[] = [];
      const potentialMatches: { left: ExcelRow; right: ExcelRow; diff?: number; dateDiff?: number }[] = [];
      
      const lVisited = new Array(leftData.length).fill(false);
      const rVisited = new Array(rightData.length).fill(false);

      // Amount Match (with Date check)
      for (let i = 0; i < leftData.length; i++) {
          const lRow = leftData[i];
          const lAmount = getAmount(lRow);
          if (lAmount === 0) continue;
          
          const lDate = parseDate(lRow["Date"]);

          for (let j = 0; j < rightData.length; j++) {
              if (rVisited[j]) continue;
              const rRow = rightData[j];
              const rAmount = getAmount(rRow);
              
              if (Math.abs(lAmount - rAmount) < 0.05) {
                  const rDate = parseDate(rRow["Date"]);
                  let dateDiff = 0;
                  let isDateMatch = true;

                  if (lDate && rDate) {
                      const diffTime = Math.abs(lDate.getTime() - rDate.getTime());
                      dateDiff = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
                      if (dateDiff > 4) { // Tolerance: 4 days
                          isDateMatch = false;
                      }
                  }

                  if (isDateMatch) {
                      matches.push({ left: lRow, right: rRow, diff: lAmount - rAmount, dateDiff });
                  } else {
                      potentialMatches.push({ left: lRow, right: rRow, diff: lAmount - rAmount, dateDiff });
                  }
                  
                  lVisited[i] = true;
                  rVisited[j] = true;
                  break; 
              }
          }
      }

      // Calculate Summaries
      let myTotalDebit = 0;
      let myTotalCredit = 0;
      let theirTotalDebit = 0;
      let theirTotalCredit = 0;

      leftData.forEach(row => {
        myTotalDebit += parseAmount(row["Debit"]);
        myTotalCredit += parseAmount(row["Credit"]);
      });

      rightData.forEach(row => {
        theirTotalDebit += parseAmount(row["Debit"]);
        theirTotalCredit += parseAmount(row["Credit"]);
      });

      const myBalance = myTotalDebit - myTotalCredit;
      const theirBalance = theirTotalCredit - theirTotalDebit;
      const difference = myBalance - theirBalance;

      setResult({
          matches,
          potentialMatches,
          leftOnly: leftData.filter((_, i) => !lVisited[i]),
          rightOnly: rightData.filter((_, i) => !rVisited[i]),
          summary: {
            myTotalDebit,
            myTotalCredit,
            theirTotalDebit,
            theirTotalCredit,
            difference
          }
      });
      setComparing(false);
      toast.success(`${matches.length} eşleşme bulundu`);
    }, 500);
  };

  const handleExport = () => {
    if (!result) return;

    const wb = XLSX.utils.book_new();

    // Summary Sheet
    const summaryData = [
        ["Özet", "Tutar"],
        ["Benim Toplam Borç", result.summary.myTotalDebit],
        ["Benim Toplam Alacak", result.summary.myTotalCredit],
        ["Benim Bakiye", result.summary.myTotalDebit - result.summary.myTotalCredit],
        ["Karşı Toplam Borç", result.summary.theirTotalDebit],
        ["Karşı Toplam Alacak", result.summary.theirTotalCredit],
        ["Karşı Bakiye", result.summary.theirTotalCredit - result.summary.theirTotalDebit],
        ["Fark", result.summary.difference],
    ];
    const wsSummary = XLSX.utils.aoa_to_sheet(summaryData);
    XLSX.utils.book_append_sheet(wb, wsSummary, "Özet");

    // Matches
    const matchData = result.matches.map(m => ({
        "Tarih": m.left["Date"],
        "Açıklama": m.left["Description"],
        "Benim Tutar": m.left["Debit"] || m.left["Credit"] || m.left["Balance"],
        "Karşı Tutar": m.right["Debit"] || m.right["Credit"] || m.right["Balance"],
        "Durum": "Eşleşti"
    }));
    if (matchData.length) {
        const wsMatches = XLSX.utils.json_to_sheet(matchData);
        XLSX.utils.book_append_sheet(wb, wsMatches, "Eşleşenler");
    }
    
    // Mismatches (Left Only)
    const leftOnlyData = result.leftOnly.map(row => ({
        ...row,
        "Durum": "Sadece Bende"
    }));
    if (leftOnlyData.length) {
         const wsLeft = XLSX.utils.json_to_sheet(leftOnlyData);
         XLSX.utils.book_append_sheet(wb, wsLeft, "Sadece Bende");
    }

    // Mismatches (Right Only)
    const rightOnlyData = result.rightOnly.map(row => ({
        ...row,
        "Durum": "Sadece Karşıda"
    }));
    if (rightOnlyData.length) {
         const wsRight = XLSX.utils.json_to_sheet(rightOnlyData);
         XLSX.utils.book_append_sheet(wb, wsRight, "Sadece Karşıda");
    }

    XLSX.writeFile(wb, "Karsilastirma_Sonucu.xlsx");
  };

  return (
    <div className="p-8 max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-black text-slate-800 dark:text-white tracking-tighter">Akıllı Fark Bulucu</h1>
          <p className="text-slate-500 font-medium">İki hesap ekstresini karşılaştırın ve farkları anında bulun.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {/* Left Side */}
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-slate-700 dark:text-slate-300">Sizin Kayıtlarınız (Kaynak 1)</h3>
          <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 flex flex-col items-center justify-center text-center hover:border-blue-500 transition-colors bg-white dark:bg-slate-900">
            <input 
                type="file" 
                accept=".xlsx, .xls, .csv"
                multiple
                onChange={(e) => handleFilesChange(e.target.files, "left")}
                className="hidden" 
                id="left-upload" 
            />
            <label htmlFor="left-upload" className="cursor-pointer flex flex-col items-center gap-2">
                <FileSpreadsheet size={48} className={leftFiles.length > 0 ? "text-green-500" : "text-slate-400"} />
                <span className="font-bold text-slate-600 dark:text-slate-400">
                    {leftFiles.length > 0 ? `${leftFiles.length} Dosya Seçildi` : "Excel/CSV Dosyası Seçin"}
                </span>
                <span className="text-xs text-slate-400">Sürükleyip bırakın veya tıklayın</span>
                {leftFiles.length > 0 && (
                    <div className="flex flex-col gap-1 mt-2">
                        {leftFiles.map((f, i) => (
                            <span key={i} className="text-xs text-slate-500">{f.name}</span>
                        ))}
                    </div>
                )}
            </label>
          </div>
          {leftData.length > 0 && (
             <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-500 uppercase mb-2">Önizleme ({leftData.length} satır)</p>
                <div className="max-h-40 overflow-y-auto text-xs">
                    <pre>{JSON.stringify(leftData[0], null, 2)}</pre>
                </div>
             </div>
          )}
        </div>

        {/* Right Side */}
        <div className="space-y-4">
          <h3 className="font-bold text-lg text-slate-700 dark:text-slate-300">Karşı Taraf (Kaynak 2)</h3>
          <div className="border-2 border-dashed border-slate-300 dark:border-slate-700 rounded-2xl p-8 flex flex-col items-center justify-center text-center hover:border-purple-500 transition-colors bg-white dark:bg-slate-900">
            <input 
                type="file" 
                accept=".xlsx, .xls, .csv"
                multiple
                onChange={(e) => handleFilesChange(e.target.files, "right")}
                className="hidden" 
                id="right-upload" 
            />
            <label htmlFor="right-upload" className="cursor-pointer flex flex-col items-center gap-2">
                <FileSpreadsheet size={48} className={rightFiles.length > 0 ? "text-green-500" : "text-slate-400"} />
                <span className="font-bold text-slate-600 dark:text-slate-400">
                    {rightFiles.length > 0 ? `${rightFiles.length} Dosya Seçildi` : "Excel/CSV Dosyası Seçin"}
                </span>
                <span className="text-xs text-slate-400">Sürükleyip bırakın veya tıklayın</span>
                {rightFiles.length > 0 && (
                    <div className="flex flex-col gap-1 mt-2">
                        {rightFiles.map((f, i) => (
                            <span key={i} className="text-xs text-slate-500">{f.name}</span>
                        ))}
                    </div>
                )}
            </label>
          </div>
          {rightData.length > 0 && (
             <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
                <p className="text-xs font-bold text-slate-500 uppercase mb-2">Önizleme ({rightData.length} satır)</p>
                <div className="max-h-40 overflow-y-auto text-xs">
                    <pre>{JSON.stringify(rightData[0], null, 2)}</pre>
                </div>
             </div>
          )}
        </div>
      </div>

      <div className="flex justify-center">
        <button 
            onClick={compare}
            disabled={comparing || leftData.length === 0 || rightData.length === 0}
            className="flex items-center gap-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 text-white px-8 py-4 rounded-2xl font-black text-lg transition-all shadow-xl shadow-indigo-500/30 transform hover:scale-105 active:scale-95"
        >
            <ArrowRightLeft size={24} />
            {comparing ? "Karşılaştırılıyor..." : "Karşılaştır ve Farkları Bul"}
        </button>
      </div>

      {result && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* New Summary Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gradient-to-br from-blue-600 to-blue-700 p-6 rounded-3xl text-white shadow-xl shadow-blue-500/20">
                  <p className="text-xs font-black uppercase tracking-widest opacity-70 mb-2">BENİM BAKİYEM</p>
                  <p className="text-3xl font-black">{new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(result.summary.myTotalDebit - result.summary.myTotalCredit)}</p>
                  <div className="mt-4 flex justify-between text-[10px] font-bold opacity-80 border-t border-white/20 pt-3">
                    <span>BORÇ: {result.summary.myTotalDebit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                    <span>ALACAK: {result.summary.myTotalCredit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
                <div className="bg-gradient-to-br from-emerald-600 to-emerald-700 p-6 rounded-3xl text-white shadow-xl shadow-emerald-500/20">
                  <p className="text-xs font-black uppercase tracking-widest opacity-70 mb-2">KARŞI BAKİYE</p>
                  <p className="text-3xl font-black">{new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(result.summary.theirTotalCredit - result.summary.theirTotalDebit)}</p>
                  <div className="mt-4 flex justify-between text-[10px] font-bold opacity-80 border-t border-white/20 pt-3">
                    <span>BORÇ: {result.summary.theirTotalDebit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                    <span>ALACAK: {result.summary.theirTotalCredit.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</span>
                  </div>
                </div>
                <div className={`${Math.abs(result.summary.difference) < 0.01 ? "bg-gradient-to-br from-slate-800 to-slate-900" : "bg-gradient-to-br from-red-600 to-red-700"} p-6 rounded-3xl text-white shadow-xl`}>
                  <p className="text-xs font-black uppercase tracking-widest opacity-70 mb-2">TOPLAM FARK</p>
                  <p className="text-3xl font-black">{new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(result.summary.difference)}</p>
                  <div className="mt-4 flex items-center gap-2 text-[10px] font-bold opacity-80 border-t border-white/20 pt-3">
                    <AlertCircle size={14} />
                    <span>{Math.abs(result.summary.difference) < 0.01 ? "Tam Mutabakat Sağlandı" : "Kayıtlar Arasında Fark Var"}</span>
                  </div>
                </div>
            </div>
            
            <div className="flex justify-end">
                <button
                    onClick={handleExport}
                    className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-green-500/20 transition-all"
                >
                    <Download size={20} />
                    Excel'e Aktar
                </button>
            </div>

            {/* Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-green-50 dark:bg-green-900/20 p-6 rounded-2xl border border-green-100 dark:border-green-900 text-center">
                    <div className="text-3xl font-black text-green-600 dark:text-green-400 mb-1">{result.matches.length}</div>
                    <div className="text-sm font-bold text-green-700 dark:text-green-300 uppercase tracking-wide flex items-center justify-center gap-2">
                        <CheckCircle size={16} /> Tam Eşleşme
                    </div>
                </div>
                <div className="bg-yellow-50 dark:bg-yellow-900/20 p-6 rounded-2xl border border-yellow-100 dark:border-yellow-900 text-center">
                    <div className="text-3xl font-black text-yellow-600 dark:text-yellow-400 mb-1">{result.potentialMatches.length}</div>
                    <div className="text-sm font-bold text-yellow-700 dark:text-yellow-300 uppercase tracking-wide flex items-center justify-center gap-2">
                        <AlertCircle size={16} /> Olası (Tarih Farklı)
                    </div>
                </div>
                <div className="bg-red-50 dark:bg-red-900/20 p-6 rounded-2xl border border-red-100 dark:border-red-900 text-center">
                    <div className="text-3xl font-black text-red-600 dark:text-red-400 mb-1">{result.leftOnly.length}</div>
                    <div className="text-sm font-bold text-red-700 dark:text-red-300 uppercase tracking-wide flex items-center justify-center gap-2">
                        <AlertCircle size={16} /> Sadece Sizde Var
                    </div>
                </div>
                <div className="bg-orange-50 dark:bg-orange-900/20 p-6 rounded-2xl border border-orange-100 dark:border-orange-900 text-center">
                    <div className="text-3xl font-black text-orange-600 dark:text-orange-400 mb-1">{result.rightOnly.length}</div>
                    <div className="text-sm font-bold text-orange-700 dark:text-orange-300 uppercase tracking-wide flex items-center justify-center gap-2">
                        <AlertCircle size={16} /> Sadece Karşıda Var
                    </div>
                </div>
            </div>

            {/* Potential Matches Table */}
            {result.potentialMatches.length > 0 && (
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                    <div className="bg-yellow-50 dark:bg-yellow-900/20 p-4 border-b border-yellow-100 dark:border-yellow-900">
                        <h4 className="font-bold text-yellow-700 dark:text-yellow-300 flex items-center gap-2">
                            <AlertCircle size={18} />
                            Olası Eşleşmeler (Tutar Tutuyor, Tarih Farklı)
                        </h4>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0">
                                <tr>
                                    <th className="p-3 text-left font-bold text-slate-500">Tarih Farkı</th>
                                    {result.potentialMatches[0]?.left && Object.keys(result.potentialMatches[0].left).slice(0, 3).map(k => (
                                        <th key={`l-${k}`} className="p-3 text-left font-bold text-slate-500">Siz: {k}</th>
                                    ))}
                                    {result.potentialMatches[0]?.right && Object.keys(result.potentialMatches[0].right).slice(0, 3).map(k => (
                                        <th key={`r-${k}`} className="p-3 text-left font-bold text-slate-500">Karşı: {k}</th>
                                    ))}
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {result.potentialMatches.map((match, i) => (
                                    <tr key={i} className="hover:bg-yellow-50/50 dark:hover:bg-yellow-900/10">
                                        <td className="p-3 font-bold text-yellow-600">{match.dateDiff} Gün</td>
                                        {Object.values(match.left).slice(0, 3).map((v: any, j) => (
                                            <td key={`l-${j}`} className="p-3">{v}</td>
                                        ))}
                                        {Object.values(match.right).slice(0, 3).map((v: any, j) => (
                                            <td key={`r-${j}`} className="p-3">{v}</td>
                                        ))}
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Detailed Tables */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                    <div className="bg-red-50 dark:bg-red-900/20 p-4 border-b border-red-100 dark:border-red-900">
                        <h4 className="font-bold text-red-700 dark:text-red-300 flex items-center gap-2">
                            <XCircle size={18} />
                            Sizde Olup Karşıda Olmayanlar
                        </h4>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0">
                                {result.leftOnly.length > 0 && renderTableHeaders(result.leftOnly[0])}
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {renderTableRows(result.leftOnly)}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                    <div className="bg-orange-50 dark:bg-orange-900/20 p-4 border-b border-orange-100 dark:border-orange-900">
                        <h4 className="font-bold text-orange-700 dark:text-orange-300 flex items-center gap-2">
                            <XCircle size={18} />
                            Karşıda Olup Sizde Olmayanlar
                        </h4>
                    </div>
                    <div className="max-h-96 overflow-y-auto">
                        <table className="w-full text-xs">
                            <thead className="bg-slate-50 dark:bg-slate-800 sticky top-0">
                                {result.rightOnly.length > 0 && renderTableHeaders(result.rightOnly[0])}
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {renderTableRows(result.rightOnly)}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
      )}
    </div>
  );
}
