"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import { 
  Calendar, 
  Search, 
  Filter, 
  Download, 
  Save, 
  ChevronLeft, 
  ChevronRight,
  MessageSquare,
  Info,
  Loader2,
  X,
  User,
  Building2,
  Tag
} from "lucide-react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { toast } from "react-hot-toast";
import * as XLSX from "xlsx";

interface Personnel {
  id: string;
  name: string;
  department: string | null;
  position: string | null;
  category: string | null;
  startDate: string | null;
  endDate: string | null;
}

interface PuantajRecord {
  id?: string;
  personnelId: string;
  date: string;
  value: string;
  note: string | null;
}

const CODES = {
  "2": { label: "Normal Çalışma", color: "bg-yellow-400 text-black", type: "working" },
  "1": { label: "Yarım Gün", color: "bg-orange-400 text-black", type: "working" },
  "H": { label: "Haftalık İzin", color: "bg-cyan-400 text-black", type: "paid_leave" },
  "S": { label: "Senelik İzin", color: "bg-green-500 text-white", type: "paid_leave" },
  "M": { label: "Mazeret İzni", color: "bg-amber-100 text-amber-800", type: "paid_leave" },
  "R": { label: "Raporlu", color: "bg-red-500 text-white", type: "paid_leave" },
  "Ü": { label: "Ücretsiz İzin", color: "bg-purple-500 text-white", type: "unpaid_leave" },
  "E": { label: "Eksik Gün", color: "bg-slate-400 text-white", type: "unpaid_leave" },
  "Ç": { label: "Çıkış", color: "bg-black text-white", type: "none" },
};

export default function PuantajPage() {
  const { data: session } = useSession();
  const activeCompanyId = (session?.user as any)?.activeCompanyId;

  const [startYear, setStartYear] = useState(new Date().getFullYear());
  const [startMonth, setStartMonth] = useState(new Date().getMonth() + 1);
  const [endYear, setEndYear] = useState(new Date().getFullYear());
  const [endMonth, setEndMonth] = useState(new Date().getMonth() + 1);

  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [puantaj, setPuantaj] = useState<Record<string, Record<string, { value: string, note: string | null }>>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [positionFilter, setPositionFilter] = useState("");
  const [codeFilter, setCodeFilter] = useState("");
  const [activeNote, setActiveNote] = useState<{ personnelId: string, date: string, note: string } | null>(null);

  const saveTimeoutRefs = useRef<Record<string, NodeJS.Timeout>>({});

  const updateCategory = async (personnelId: string, category: string) => {
    // Current personnel
    const currentP = personnel.find(p => p.id === personnelId);
    const currentCategories = currentP?.category ? currentP.category.split(',') : [];
    
    let newCategories;
    if (currentCategories.includes(category)) {
      newCategories = currentCategories.filter(c => c !== category);
    } else {
      newCategories = [...currentCategories, category];
    }
    
    const newCategoryString = newCategories.length > 0 ? newCategories.join(',') : null;

    // Optimistik güncelleme
    setPersonnel(prev => prev.map(p => 
        p.id === personnelId ? { ...p, category: newCategoryString } : p
    ));
    
    try {
        const res = await fetch(`/api/personnel/${personnelId}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ category: newCategoryString })
        });
        if (!res.ok) {
            const data = await res.json();
            throw new Error(data.details || data.error || 'Güncelleme başarısız');
        }
    } catch (err) {
        toast.error(`Kategori güncellenemedi: ${err instanceof Error ? err.message : 'Bilinmeyen hata'}`);
        fetchPersonnel(); // Hata durumunda geri al
    }
  };

  const monthsInRange = useMemo(() => {
    const months = [];
    let currYear = startYear;
    let currMonth = startMonth;
    
    while (currYear < endYear || (currYear === endYear && currMonth <= endMonth)) {
      months.push({ year: currYear, month: currMonth });
      currMonth++;
      if (currMonth > 12) {
        currMonth = 1;
        currYear++;
      }
    }
    return months;
  }, [startYear, startMonth, endYear, endMonth]);

  const dayNumbers = Array.from({ length: 31 }, (_, i) => i + 1);

  const fetchPersonnel = useCallback(async () => {
    try {
      const companyId = activeCompanyId || "all";
      const res = await fetch(`/api/personnel?companyId=${companyId}`);
      if (res.ok) {
        const data = await res.json();
        setPersonnel(data.map((p: any) => ({
          id: p.id,
          externalId: p.externalId,
          name: p.name,
          department: p.department,
          position: p.position,
          category: p.category,
          startDate: p.startDate,
          endDate: p.endDate
        })));
      }
    } catch (error) {
      console.error("Failed to fetch personnel:", error);
    }
  }, [activeCompanyId]);

  const fetchPuantaj = useCallback(async () => {
    setLoading(true);
    try {
      const companyId = activeCompanyId || "all";
      const start = new Date(startYear, startMonth - 1, 1);
      const end = new Date(endYear, endMonth, 0);
      const startIso = `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, '0')}-01`;
      const endIso = `${end.getFullYear()}-${String(end.getMonth() + 1).padStart(2, '0')}-${String(end.getDate()).padStart(2, '0')}`;
      
      const res = await fetch(`/api/personnel/puantaj?companyId=${companyId}&startDate=${startIso}&endDate=${endIso}`);
      if (res.ok) {
        const data: PuantajRecord[] = await res.json();
        const mappedData: Record<string, Record<string, { value: string, note: string | null }>> = {};
        
        data.forEach(record => {
          const isoDate = new Date(record.date).toISOString().split('T')[0];
          if (!mappedData[record.personnelId]) mappedData[record.personnelId] = {};
          mappedData[record.personnelId][isoDate] = { value: record.value, note: record.note };
        });
        
        setPuantaj(mappedData);
      }
    } catch (error) {
      console.error("Failed to fetch puantaj:", error);
    } finally {
      setLoading(false);
    }
  }, [activeCompanyId, startMonth, startYear, endMonth, endYear]);

  useEffect(() => {
    fetchPersonnel();
    fetchPuantaj();
  }, [activeCompanyId, startMonth, startYear, endMonth, endYear, fetchPersonnel, fetchPuantaj]);

  const savePuantaj = async (personnelId: string, isoDate: string, value: string, note: string | null) => {
    if (!activeCompanyId) return;
    setSaving(true);
    try {
      // isoDate is YYYY-MM-DD
      const record = {
        personnelId,
        date: isoDate, // Send YYYY-MM-DD directly to avoid timezone issues
        value,
        note
      };

      const res = await fetch("/api/personnel/puantaj", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId: activeCompanyId, records: [record] })
      });

      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.error || errorData.details || `Hata: ${res.status}`);
      }
    } catch (error) {
      console.error("Save error:", error);
      toast.error(error instanceof Error ? error.message : "Otomatik kaydetme başarısız oldu.");
    } finally {
      setSaving(false);
    }
  };

  const handleValueChange = (personnelId: string, isoDate: string, value: string) => {
    const newValue = value.toUpperCase();
    if (newValue !== "" && !CODES[newValue as keyof typeof CODES]) return;

    const currentNote = puantaj[personnelId]?.[isoDate]?.note || null;

    setPuantaj(prev => {
      const next = { ...prev };
      if (!next[personnelId]) next[personnelId] = {};
      next[personnelId][isoDate] = { 
        value: newValue, 
        note: currentNote 
      };
      return next;
    });

    const timeoutKey = `${personnelId}-${isoDate}`;
    if (saveTimeoutRefs.current[timeoutKey]) clearTimeout(saveTimeoutRefs.current[timeoutKey]);
    
    saveTimeoutRefs.current[timeoutKey] = setTimeout(() => {
      savePuantaj(personnelId, isoDate, newValue, currentNote);
      delete saveTimeoutRefs.current[timeoutKey];
    }, 1000);
  };

  const handleKeyDown = (e: React.KeyboardEvent, personnelId: string, year: number, month: number, day: number) => {
    const isoDate = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const lastDay = new Date(year, month, 0).getDate();
      if (day < lastDay) {
          const nextDate = `${year}-${String(month).padStart(2, '0')}-${String(day + 1).padStart(2, '0')}`;
          const nextInput = document.getElementById(`input-${personnelId}-${nextDate}`);
          if (nextInput) nextInput.focus();
      }
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      if (day > 1) {
          const prevDate = `${year}-${String(month).padStart(2, '0')}-${String(day - 1).padStart(2, '0')}`;
          const prevInput = document.getElementById(`input-${personnelId}-${prevDate}`);
          if (prevInput) prevInput.focus();
      }
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        // Find all inputs for this day across all rows
        const allInputs = Array.from(document.querySelectorAll(`input[id$="-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}"]`)) as HTMLInputElement[];
        const currentInput = document.getElementById(`input-${personnelId}-${isoDate}`) as HTMLInputElement;
        const currentIndex = allInputs.indexOf(currentInput);
        
        if (e.key === "ArrowDown" && currentIndex < allInputs.length - 1) {
            allInputs[currentIndex + 1].focus();
        } else if (e.key === "ArrowUp" && currentIndex > 0) {
            allInputs[currentIndex - 1].focus();
        }
    }
  };

  const handleNoteSave = () => {
    if (!activeNote) return;
    const { personnelId, date, note } = activeNote;
    const currentValue = puantaj[personnelId]?.[date]?.value || "";
    const newNote = note === "" ? null : note;

    setPuantaj(prev => {
      const next = { ...prev };
      if (!next[personnelId]) next[personnelId] = {};
      next[personnelId][date] = { 
        value: currentValue, 
        note: newNote 
      };
      return next;
    });

    savePuantaj(personnelId, date, currentValue, newNote);
    setActiveNote(null);
  };

  const calculateTotals = (personnelId: string, year: number, month: number) => {
    let working = 0;
    let paid = 0;
    let unpaid = 0;
    
    const personnelPuantaj = puantaj[personnelId] || {};
    const lastDay = new Date(year, month, 0).getDate();

    for (let day = 1; day <= lastDay; day++) {
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      const record = personnelPuantaj[iso];
      if (record?.value) {
        const code = record.value as keyof typeof CODES;
        if (CODES[code]) {
          const type = CODES[code].type;
          if (type === "working") {
            working += (code === "1" ? 0.5 : 1);
          } else if (type === "paid_leave") {
            paid += 1;
          } else if (type === "unpaid_leave") {
            unpaid += 1;
          }
        }
      }
    }
    
    return {
      working,
      paid,
      unpaid,
      total: working + paid
    };
  };

  const handleDownload = () => {
    if (filteredPersonnel.length === 0) {
        toast.error("İndirilecek veri bulunamadı.");
        return;
    }

    try {
        const headers = ["ID", "Personel", "Ay", "Departman", ...Array.from({length: 31}, (_, i) => i + 1), "Çalışma", "İzin", "Ücretsiz", "Toplam"];
        const rows = filteredPersonnel.flatMap(p => 
          monthsInRange
            .filter(m => {
              const monthStart = new Date(m.year, m.month - 1, 1);
              const monthEnd = new Date(m.year, m.month, 0);
              const pStart = p.startDate ? new Date(p.startDate) : null;
              const pEnd = p.endDate ? new Date(p.endDate) : null;
              if (pStart && pStart > monthEnd) return false;
              if (pEnd && pEnd < monthStart) return false;
              return true;
            })
            .map(m => {
            const totals = calculateTotals(p.id, m.year, m.month);
            const monthLabel = `${String(m.month).padStart(2, '0')}/${String(m.year).slice(-2)}`;
            const dailyValues = Array.from({length: 31}, (_, i) => {
              const day = i + 1;
              const iso = `${m.year}-${String(m.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
              return puantaj[p.id]?.[iso]?.value || "";
            });

            return [
                p.externalId || p.id,
                p.name,
                monthLabel,
                p.department || "",
                ...dailyValues,
                totals.working,
                totals.paid,
                totals.unpaid,
                totals.total
            ];
          })
        );

        const data = [
            headers,
            ...rows
        ];

        const worksheet = XLSX.utils.aoa_to_sheet(data);
        const workbook = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(workbook, worksheet, "Puantaj");

        XLSX.writeFile(workbook, `puantaj_${startMonth}-${startYear}_${endMonth}-${endYear}.xlsx`);
    } catch (error) {
        console.error("Download failed:", error);
        toast.error("İndirme işlemi başarısız oldu.");
    }
  };

  const departments = Array.from(new Set(personnel.map(p => p.department).filter(Boolean)));
  const allPositions = Array.from(new Set(personnel.map(p => p.position).filter(Boolean)));
  
  const filteredPersonnel = personnel.filter(p => {
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          p.department?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesDept = !departmentFilter || p.department === departmentFilter;
    const matchesPos = !positionFilter || p.position === positionFilter;
    
    // Check if user has specific code in current month if code filter is active
    let matchesCode = true;
    if (codeFilter) {
        const userPuantaj = puantaj[p.id] || {};
        const hasCode = Object.values(userPuantaj).some(val => val.value === codeFilter);
        matchesCode = hasCode;
    }

    return matchesSearch && matchesDept && matchesPos && matchesCode;
  });

  return (
    <div className="flex flex-col gap-4 px-0 py-2 bg-slate-50 dark:bg-slate-950 min-h-screen w-full">
      {/* Header */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Calendar className="text-blue-600" size={28} />
            Puantaj Takibi
          </h1>
          <p className="text-slate-500 dark:text-slate-400 text-base font-medium">Personel çalışma saatlerini ve izinlerini yönetin.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
            {/* Date Range Selection */}
            <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-2 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400 uppercase">Başlangıç</span>
                    <select 
                        value={startMonth} 
                        onChange={(e) => setStartMonth(Number(e.target.value))}
                        className="bg-slate-50 dark:bg-slate-800 border-none rounded-lg px-2 py-1.5 font-bold text-slate-700 dark:text-slate-200 outline-none text-sm"
                    >
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                            <option key={m} value={m}>{new Date(2000, m - 1).toLocaleString('tr-TR', { month: 'short' })}</option>
                        ))}
                    </select>
                    <select 
                        value={startYear} 
                        onChange={(e) => setStartYear(Number(e.target.value))}
                        className="bg-slate-50 dark:bg-slate-800 border-none rounded-lg px-2 py-1.5 font-bold text-slate-700 dark:text-slate-200 outline-none text-sm"
                    >
                        {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map(y => (
                            <option key={y} value={y}>{y}</option>
                        ))}
                    </select>
                </div>

                <div className="w-px h-6 bg-slate-200 dark:bg-slate-700 mx-1"></div>

                <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-slate-400 uppercase">Bitiş</span>
                    <select 
                        value={endMonth} 
                        onChange={(e) => setEndMonth(Number(e.target.value))}
                        className="bg-slate-50 dark:bg-slate-800 border-none rounded-lg px-2 py-1.5 font-bold text-slate-700 dark:text-slate-200 outline-none text-sm"
                    >
                        {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                            <option key={m} value={m}>{new Date(2000, m - 1).toLocaleString('tr-TR', { month: 'short' })}</option>
                        ))}
                    </select>
                    <select 
                        value={endYear} 
                        onChange={(e) => setEndYear(Number(e.target.value))}
                        className="bg-slate-50 dark:bg-slate-800 border-none rounded-lg px-2 py-1.5 font-bold text-slate-700 dark:text-slate-200 outline-none text-sm"
                    >
                        {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - 2 + i).map(y => (
                            <option key={y} value={y}>{y}</option>
                        ))}
                    </select>
                </div>
            </div>

          <div className="flex items-center gap-2 text-base text-slate-500 font-medium">
            {saving ? (
              <div className="flex items-center gap-2 px-4 py-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-lg animate-pulse">
                <Loader2 size={20} className="animate-spin" />
                Kaydediliyor...
              </div>
            ) : (
              <div className="flex items-center gap-2 px-4 py-2 bg-green-50 dark:bg-green-900/20 text-green-600 rounded-lg">
                <Save size={20} />
                Kaydedildi
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Legend */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
        <div className="flex flex-col lg:flex-row gap-6">
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-3 text-xs font-bold text-slate-400 uppercase tracking-wider">
              <Info size={14} />
              Puantaj Kodları
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.entries(CODES).map(([code, { label, color }]) => (
                <div key={code} className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/50 px-2 py-1 rounded-lg border border-slate-100 dark:border-slate-800">
                  <span className={cn("w-5 h-5 flex items-center justify-center rounded font-bold text-[10px] shadow-sm", color)}>
                    {code}
                  </span>
                  <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300 whitespace-nowrap">{label}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="w-full lg:w-auto lg:min-w-[300px] border-t lg:border-t-0 lg:border-l border-slate-100 dark:border-slate-800 pt-4 lg:pt-0 lg:pl-6">
            <div className="flex items-center gap-2 mb-3 text-xs font-bold text-slate-400 uppercase tracking-wider">
              <Tag size={14} />
              Kategoriler (Çoklu Seçilebilir)
            </div>
            <div className="flex flex-wrap gap-2">
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/50 px-2 py-1 rounded-lg border border-slate-100 dark:border-slate-800">
                <span className="w-5 h-5 flex items-center justify-center rounded font-bold text-[10px] bg-yellow-400 text-black border border-yellow-500 shadow-sm">B</span>
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">BORDRO</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/50 px-2 py-1 rounded-lg border border-slate-100 dark:border-slate-800">
                <span className="w-5 h-5 flex items-center justify-center rounded font-bold text-[10px] bg-blue-500 text-white border border-blue-600 shadow-sm">M</span>
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">MUHASEBE</span>
              </div>
              <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800/50 px-2 py-1 rounded-lg border border-slate-100 dark:border-slate-800">
                <span className="w-5 h-5 flex items-center justify-center rounded font-bold text-[10px] bg-green-500 text-white border border-green-600 shadow-sm">Ö</span>
                <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">ÖDEME</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden flex flex-col">
        <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row gap-3 justify-between items-center bg-slate-50/50 dark:bg-slate-900/50">
          <div className="flex flex-col md:flex-row gap-3 w-full md:w-auto">
             <div className="relative w-full md:w-64">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <input 
                type="text" 
                placeholder="Personel ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 text-sm transition-all"
                />
            </div>
            
            <div className="relative w-full md:w-40">
                <Tag className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <select 
                    value={codeFilter}
                    onChange={(e) => setCodeFilter(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 text-sm appearance-none cursor-pointer"
                >
                    <option value="">Kod Filtresi</option>
                    {Object.keys(CODES).map(code => (
                        <option key={code} value={code}>{code} - {CODES[code as keyof typeof CODES].label}</option>
                    ))}
                </select>
                <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
            </div>

            <div className="relative w-full md:w-48">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <select 
                    value={positionFilter}
                    onChange={(e) => setPositionFilter(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 text-sm appearance-none cursor-pointer"
                >
                    <option value="">Tüm Görevler</option>
                    {allPositions.map(p => (
                        <option key={p} value={p as string}>{p}</option>
                    ))}
                </select>
                <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
            </div>

            <div className="relative w-full md:w-48">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                <select 
                    value={departmentFilter}
                    onChange={(e) => setDepartmentFilter(e.target.value)}
                    className="w-full pl-9 pr-8 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 text-sm appearance-none cursor-pointer"
                >
                    <option value="">Tüm Departmanlar</option>
                    {departments.map(d => (
                        <option key={d} value={d as string}>{d}</option>
                    ))}
                </select>
                <Filter className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" size={16} />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button 
                onClick={handleDownload}
                className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors text-slate-600 dark:text-slate-300 text-sm font-medium"
            >
              <Download size={18} />
              <span className="hidden sm:inline">İndir</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto flex-1">
          <table className="w-full min-w-max border-collapse text-[13px]">
            <thead>
              <tr className="bg-slate-100 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 font-bold uppercase tracking-wider">
                <th className="sticky left-0 z-20 bg-slate-100 dark:bg-slate-800 px-1 py-1 text-center border-r border-slate-200 dark:border-slate-700 w-[35px] min-w-[35px] text-[10px] h-8">SIRA</th>
                <th className="sticky left-[35px] z-20 bg-slate-100 dark:bg-slate-800 px-1 py-1 text-center border-r border-slate-200 dark:border-slate-700 w-[35px] min-w-[35px] text-[10px] h-8">ID</th>
                <th className="sticky left-[70px] z-20 bg-slate-100 dark:bg-slate-800 px-2 py-1 text-left border-r border-slate-200 dark:border-slate-700 w-[110px] min-w-[110px] text-[10px] h-8">ADI SOYADI</th>
                <th className="sticky left-[180px] z-20 bg-slate-100 dark:bg-slate-800 px-1 py-1 text-center border-r border-slate-200 dark:border-slate-700 w-[50px] min-w-[50px] text-[10px] h-8">AY</th>
                
                {/* Custom Columns B M Ö */}
                <th className="px-1 py-1 border-r border-slate-200 dark:border-slate-700 text-center w-[26px] min-w-[26px] bg-yellow-100/50 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-500 h-8" title="BORDRO">B</th>
                <th className="px-1 py-1 border-r border-slate-200 dark:border-slate-700 text-center w-[26px] min-w-[26px] bg-blue-100/50 dark:bg-blue-900/30 text-blue-700 dark:text-blue-500 h-8" title="MUHASEBE">M</th>
                <th className="px-1 py-1 border-r border-slate-200 dark:border-slate-700 text-center w-[26px] min-w-[26px] bg-green-100/50 dark:bg-green-900/30 text-green-700 dark:text-green-500 h-8" title="ÖDEME">Ö</th>

                {dayNumbers.map(day => (
                  <th key={day} className="px-1 py-1 border-r border-slate-200 dark:border-slate-700 text-center w-[26px] min-w-[26px] h-8">
                    <span className="text-[11px] font-bold">{day}</span>
                  </th>
                ))}
                <th className="px-0 py-1 border-r border-slate-200 dark:border-slate-700 text-center bg-yellow-50 dark:bg-yellow-900/20 text-yellow-700 dark:text-yellow-400 w-[38px] min-w-[38px] text-[9px]">Ç.GÜN</th>
                <th className="px-0 py-1 border-r border-slate-200 dark:border-slate-700 text-center bg-blue-50 dark:bg-blue-900/20 text-blue-700 dark:text-blue-400 w-[38px] min-w-[38px] text-[9px]">İ.GÜN</th>
                <th className="px-0 py-1 border-r border-slate-200 dark:border-slate-700 text-center bg-purple-50 dark:bg-purple-900/20 text-purple-700 dark:text-purple-400 w-[38px] min-w-[38px] text-[9px]">Ü.GÜN</th>
                <th className="px-0 py-1 text-center bg-green-50 dark:bg-green-900/20 text-green-700 dark:text-green-400 w-[38px] min-w-[38px] text-[9px]">T.GÜN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={dayNumbers.length + 11} className="py-20 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <Loader2 className="animate-spin text-blue-500" size={40} />
                      <span className="text-slate-500 font-bold text-lg">Veriler yükleniyor...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredPersonnel.length === 0 ? (
                <tr>
                  <td colSpan={dayNumbers.length + 11} className="py-20 text-center text-slate-500 text-lg font-medium">Personel bulunamadı.</td>
                </tr>
              ) : (
                filteredPersonnel.flatMap((p, pIndex) => 
                  monthsInRange
                    .filter(m => {
                      // Check if the month is within the personnel's employment period
                      const monthStart = new Date(m.year, m.month - 1, 1);
                      const monthEnd = new Date(m.year, m.month, 0);
                      
                      const pStart = p.startDate ? new Date(p.startDate) : null;
                      const pEnd = p.endDate ? new Date(p.endDate) : null;

                      // If person started after this month ends, hide
                      if (pStart && pStart > monthEnd) return false;
                      // If person ended before this month starts, hide
                      if (pEnd && pEnd < monthStart) return false;
                      
                      return true;
                    })
                    .map((m, mIndex) => {
                    const totals = calculateTotals(p.id, m.year, m.month);
                    const monthLabel = `${String(m.month).padStart(2, '0')}/${String(m.year).slice(-2)}`;
                    
                    return (
                      <tr key={`${p.id}-${m.year}-${m.month}`} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="sticky left-0 z-10 bg-white dark:bg-slate-900 px-1 py-0 border-r border-slate-100 dark:border-slate-800 text-center text-slate-500 font-medium h-8 w-[35px] min-w-[35px] text-[10px]">
                          {pIndex + 1}
                        </td>
                        <td className="sticky left-[35px] z-10 bg-white dark:bg-slate-900 px-1 py-0 border-r border-slate-100 dark:border-slate-800 text-slate-500 font-mono text-[10px] h-8 w-[35px] min-w-[35px] text-center">
                          {p.externalId || p.id.substring(0, 4)}
                        </td>
                        <td className="sticky left-[70px] z-10 bg-white dark:bg-slate-900 px-1 py-0 border-r border-slate-100 dark:border-slate-800 shadow-[2px_0_5px_-2px_rgba(0,0,0,0.1)] w-[110px] min-w-[110px] h-8">
                          <div className="flex flex-col justify-center h-full">
                            <span className="font-bold text-slate-900 dark:text-white truncate text-[10px]">{p.name}</span>
                          </div>
                        </td>
                        <td className="sticky left-[180px] z-10 bg-slate-50 dark:bg-slate-800 px-1 py-0 border-r border-slate-100 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-[10px] h-8 text-center font-bold w-[50px] min-w-[50px]">
                          {monthLabel}
                        </td>

                        {/* B M Ö Indicators */}
                        <td 
                          className="border-r border-slate-100 dark:border-slate-800 text-center cursor-pointer bg-white dark:bg-slate-900 hover:bg-slate-50 transition-colors w-[26px] min-w-[26px] p-0 h-8"
                          onClick={() => updateCategory(p.id, 'B')}
                        >
                          <span className={cn("inline-block w-5 h-5 leading-5 font-bold rounded text-[10px] transition-all border", p.category?.split(',').includes('B') ? "bg-yellow-400 text-black border-yellow-500 scale-110 shadow-sm" : "text-slate-400 border-slate-200 dark:border-slate-700 scale-100 bg-slate-50/50 dark:bg-slate-800/50")}>B</span>
                        </td>
                        <td 
                          className="border-r border-slate-100 dark:border-slate-800 text-center cursor-pointer bg-white dark:bg-slate-900 hover:bg-slate-50 transition-colors w-[26px] min-w-[26px] p-0 h-8"
                          onClick={() => updateCategory(p.id, 'M')}
                        >
                          <span className={cn("inline-block w-5 h-5 leading-5 font-bold rounded text-[10px] transition-all border", p.category?.split(',').includes('M') ? "bg-blue-500 text-white border-blue-600 scale-110 shadow-sm" : "text-slate-400 border-slate-200 dark:border-slate-700 scale-100 bg-slate-50/50 dark:bg-slate-800/50")}>M</span>
                        </td>
                        <td 
                          className="border-r border-slate-100 dark:border-slate-800 text-center cursor-pointer bg-white dark:bg-slate-900 hover:bg-slate-50 transition-colors w-[26px] min-w-[26px] p-0 h-8"
                          onClick={() => updateCategory(p.id, 'Ö')}
                        >
                          <span className={cn("inline-block w-5 h-5 leading-5 font-bold rounded text-[10px] transition-all border", p.category?.split(',').includes('Ö') ? "bg-green-500 text-white border-green-600 scale-110 shadow-sm" : "text-slate-400 border-slate-200 dark:border-slate-700 scale-100 bg-slate-50/50 dark:bg-slate-800/50")}>Ö</span>
                        </td>

                        {dayNumbers.map((day, idx) => {
                          const isoDate = `${m.year}-${String(m.month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                          const isInvalidDay = new Date(m.year, m.month, 0).getDate() < day;
                          
                          // Check if person was working on this specific day
                          const currentDayDate = new Date(m.year, m.month - 1, day);
                          const pStart = p.startDate ? new Date(p.startDate) : null;
                          const pEnd = p.endDate ? new Date(p.endDate) : null;
                          
                          // If day is before start date or after end date, mark as invalid/empty
                          const isOutsideEmployment = (pStart && currentDayDate < new Date(pStart.getFullYear(), pStart.getMonth(), pStart.getDate())) || 
                                                     (pEnd && currentDayDate > new Date(pEnd.getFullYear(), pEnd.getMonth(), pEnd.getDate()));

                          if (isInvalidDay || isOutsideEmployment) {
                            return (
                              <td key={isoDate} className="p-0 border-r border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/20 h-8 w-[26px] min-w-[26px]"></td>
                            );
                          }

                          const item = puantaj[p.id]?.[isoDate];
                          const codeData = item?.value ? CODES[item.value as keyof typeof CODES] : null;
                          return (
                            <td key={isoDate} className="p-0 border-r border-slate-100 dark:border-slate-800 relative group h-8 w-[26px] min-w-[26px]">
                              <input 
                                id={`input-${p.id}-${isoDate}`}
                                type="text"
                                maxLength={1}
                                tabIndex={0}
                                value={item?.value || ""}
                                onChange={(e) => handleValueChange(p.id, isoDate, e.target.value)}
                                onKeyDown={(e) => handleKeyDown(e, p.id, m.year, m.month, day)}
                                className={cn(
                                  "w-full h-full text-center outline-none transition-all font-bold uppercase text-[11px]",
                                  codeData ? codeData.color : "bg-transparent text-slate-700 dark:text-slate-300 focus:bg-blue-50 dark:focus:bg-blue-900/20"
                                )}
                              />
                              {item?.note && (
                                <div className="absolute top-0 right-0 w-2 h-2 bg-red-500 rounded-bl-sm" title={item.note} />
                              )}
                              <button 
                                onClick={() => setActiveNote({ personnelId: p.id, date: isoDate, note: item?.note || "" })}
                                className="absolute bottom-0 right-0 p-0.5 opacity-0 group-hover:opacity-100 text-slate-400 hover:text-blue-500 transition-all bg-white/80 dark:bg-slate-900/80 rounded"
                                tabIndex={-1}
                              >
                                <MessageSquare size={10} />
                              </button>
                            </td>
                          );
                        })}
                        <td className="text-center font-bold bg-yellow-50/30 dark:bg-yellow-900/5 text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800 text-[10px] w-[38px] min-w-[38px]">{totals.working}</td>
                        <td className="text-center font-bold bg-blue-50/30 dark:bg-blue-900/5 text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800 text-[10px] w-[38px] min-w-[38px]">{totals.paid}</td>
                        <td className="text-center font-bold bg-purple-50/30 dark:bg-purple-900/5 text-slate-700 dark:text-slate-300 border-r border-slate-100 dark:border-slate-800 text-[10px] w-[38px] min-w-[38px]">{totals.unpaid}</td>
                        <td className="text-center font-bold bg-green-50/30 dark:bg-green-900/5 text-slate-700 dark:text-slate-300 text-[10px] w-[38px] min-w-[38px]">{totals.total}</td>
                      </tr>
                    );
                  })
                )
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Note Modal */}
      {activeNote && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <MessageSquare className="text-blue-500" size={18} />
                Günlük Açıklama - {new Date(activeNote.date).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })}
              </h3>
              <button onClick={() => setActiveNote(null)} className="p-1 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-4">
              <p className="text-xs text-slate-500 mb-2 uppercase font-bold tracking-wider">Personel</p>
              <p className="text-sm font-bold text-slate-900 dark:text-white mb-4">
                {personnel.find(p => p.id === activeNote.personnelId)?.name}
              </p>
              
              <textarea 
                autoFocus
                value={activeNote.note}
                onChange={(e) => setActiveNote({ ...activeNote, note: e.target.value })}
                placeholder="Bu gün için açıklama girin..."
                className="w-full h-32 p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20 text-sm transition-all resize-none"
              />
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-3">
              <button 
                onClick={() => setActiveNote(null)}
                className="px-4 py-2 text-sm font-bold text-slate-500 hover:text-slate-700 transition-colors"
              >
                Vazgeç
              </button>
              <button 
                onClick={handleNoteSave}
                className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl transition-all shadow-lg shadow-blue-500/25"
              >
                Kaydet
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}