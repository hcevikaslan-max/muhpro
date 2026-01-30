"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import { useSession } from "next-auth/react";
import { useSearchParams, useRouter } from "next/navigation";
import { 
  Users, 
  Upload, 
  Download, 
  Search, 
  Filter, 
  MoreVertical,
  Building2,
  Briefcase,
  CreditCard,
  UserRound,
  ChevronRight,
  TrendingUp,
  PieChart,
  Calendar,
  Phone,
  Mail,
  MapPin,
  Plus,
  Edit2,
  X,
  Save,
  CheckCircle2,
  AlertCircle,
  Trash2,
  FileText,
  FileCheck,
  Info,
  ArrowRight
} from "lucide-react";
import * as XLSX from "xlsx";
import { cn } from "@/lib/utils";

interface Personnel {
  id: string;
  externalId: string | null;
  name: string;
  tcNo: string | null;
  gender: string | null;
  companyCode: string | null;
  branchCode: string | null;
  accountNo: string | null;
  iban: string | null;
  bank: string | null;
  startDate: string | null;
  endDate: string | null;
  phone: string | null;
  email: string | null;
  branchName: string | null;
  department: string | null;
  position: string | null;
  salary: number | null;
  fatherName: string | null;
  birthPlace: string | null;
  education: string | null;
  address: string | null;
  city: string | null;
  district: string | null;
contractDate: string | null;
  militaryStatus: string | null;
  maritalStatus: string | null;
  companyId: string;
  company?: {
    name: string;
    companyCode: string | null;
  };
}

export default function SicilPage() {
  return (
    <Suspense fallback={<div className="p-6 text-slate-500">Yükleniyor...</div>}>
      <SicilContent />
    </Suspense>
  );
}

function SicilContent() {
  const { data: session } = useSession();
  const searchParams = useSearchParams();
  const router = useRouter();
  
  const activeCompanyId = session?.user?.activeCompanyId;
  const [personnel, setPersonnel] = useState<Personnel[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [importing, setImporting] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingPersonnel, setEditingPersonnel] = useState<Personnel | null>(null);
  const [showHelpModal, setShowHelpModal] = useState(false);
  
  const initialStatus = (searchParams.get("status") as "all" | "active" | "resigned") || "active";
   const [statusFilter, setStatusFilter] = useState<"all" | "active" | "resigned">(initialStatus);

   // URL parametresi değiştiğinde state'i güncelle (Geri/İleri butonları için)
   useEffect(() => {
     const status = (searchParams.get("status") as "all" | "active" | "resigned") || "active";
     setStatusFilter(status);
   }, [searchParams]);

   const [formData, setFormData] = useState<Partial<Personnel>>({
    name: "",
    tcNo: "",
    gender: "Erkek",
    companyCode: "",
    branchCode: "",
    accountNo: "",
    iban: "",
    bank: "",
    startDate: "",
    endDate: "",
    phone: "",
    email: "",
    branchName: "",
    department: "",
    position: "",
    salary: 0,
    fatherName: "",
    birthPlace: "",
    education: "",
    address: "",
    city: "",
    district: "",
    contractDate: "",
    militaryStatus: "",
    maritalStatus: "",
  });
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchPersonnel();
  }, [activeCompanyId]);

  const handleEdit = (p: Personnel) => {
    setEditingPersonnel(p);
    setFormData({
      ...p,
      startDate: p.startDate ? new Date(p.startDate).toISOString().split('T')[0] : "",
      endDate: p.endDate ? new Date(p.endDate).toISOString().split('T')[0] : "",
      contractDate: p.contractDate ? new Date(p.contractDate).toISOString().split('T')[0] : "",
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu personeli silmek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`/api/personnel/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchPersonnel();
      } else {
        const err = await res.json();
        alert(`Hata: ${err.error}`);
      }
    } catch (error) {
      console.error("Delete error:", error);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    try {
      setIsSaving(true);
      const url = editingPersonnel ? `/api/personnel/${editingPersonnel.id}` : "/api/personnel";
      const method = editingPersonnel ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setIsModalOpen(false);
        setEditingPersonnel(null);
        resetForm();
        fetchPersonnel();
      } else {
        const err = await res.json();
        alert(`Hata: ${err.error}`);
      }
    } catch (error) {
      console.error("Save error:", error);
      alert("Bir hata oluştu.");
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      tcNo: "",
      gender: "Erkek",
      companyCode: "",
      branchCode: "",
      accountNo: "",
      iban: "",
      bank: "",
      startDate: "",
      endDate: "",
      phone: "",
      email: "",
      branchName: "",
      department: "",
      position: "",
      salary: 0,
      fatherName: "",
      birthPlace: "",
      education: "",
      address: "",
      city: "",
      district: "",
      contractDate: "",
      militaryStatus: "",
      maritalStatus: "",
    });
  };

  const fetchPersonnel = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/personnel");
      if (res.ok) {
        const data = await res.json();
        setPersonnel(data);
      }
    } catch (error) {
      console.error("Failed to fetch personnel:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = (status: "all" | "active" | "resigned") => {
    setStatusFilter(status);
    const params = new URLSearchParams(searchParams.toString());
    params.set("status", status);
    router.push(`?${params.toString()}`, { scroll: false });
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const data = evt.target?.result;
        const wb = XLSX.read(data, { type: "array" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const jsonData = XLSX.utils.sheet_to_json(ws);

        if (jsonData.length === 0) {
          alert("Dosya boş görünüyor veya veri okunamadı.");
          return;
        }

        const res = await fetch("/api/personnel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ personnel: jsonData }),
        });

        const result = await res.json();

        if (res.ok) {
          if (result.errors && result.errors.length > 0) {
            alert(`Kısmi Başarı: ${result.count} / ${result.total} kayıt aktarıldı.\n\nHatalar:\n${result.errors.join("\n")}`);
          } else {
            alert(`Başarıyla içe aktarıldı: ${result.count} kayıt.`);
          }
          fetchPersonnel();
        } else {
          alert(`Hata: ${result.error}${result.details ? "\nDetay: " + result.details : ""}`);
        }
      } catch (error) {
        console.error("Import error:", error);
        alert("Dosya işleme hatası! Lütfen geçerli bir Excel dosyası seçtiğinizden emin olun.");
      } finally {
        setImporting(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsArrayBuffer(file);
  };

  const handleDownloadTemplate = () => {
    const template = [
      {
        "ID": "",
        "Ad Soyad": "",
        "TC Kimlik No": "",
        "Cinsiyet": "",
        "Firma Kodu": "",
        "Şube Kodu": "",
        "Hesap No": "",
        "IBAN": "",
        "Banka": "",
        "Giriş Tarihi": "",
        "Çıkış Tarihi": "",
        "Telefon": "",
        "Email": "",
        "Şube": "",
        "Departman": "",
        "Görev": "",
        "Maaş": "",
        "Baba Adı": "",
        "Doğum Yeri": "",
        "Tahsili": "",
        "Adres": "",
        "İl": "",
        "İlçe": "",
        "Sözleşme Tarihi": "",
        "Askerlik": "",
        "Medeni Durum": "",
      }
    ];

    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Sicil Şablonu");
    XLSX.writeFile(wb, "sicil_aktarim_sablonu.xlsx");
  };

  const handleGenerateContract = async (p: Personnel, type: "personnel" | "kep", format: "pdf" | "docx" = "pdf") => {
    try {
      const res = await fetch(`/api/personnel/${p.id}/generate-contract?type=${type}&format=${format}`);
      if (res.ok) {
        const blob = await res.blob();
        const contentDisposition = res.headers.get("Content-Disposition");
        let filename = `${p.name}_${type === "personnel" ? "Sozlesme" : "KEP"}.${format}`;
        
        if (contentDisposition && contentDisposition.includes("filename=")) {
          const match = contentDisposition.match(/filename="(.+)"/);
          if (match) filename = match[1];
        }

        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = filename;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
      } else {
        const err = await res.json();
        alert(`${err.error || "Sözleşme oluşturulamadı."}${err.details ? "\nDetay: " + err.details : ""}`);
      }
    } catch (error) {
      console.error("Contract generation error:", error);
      alert("Bir hata oluştu.");
    }
  };

  const handleDeleteAll = async () => {
    if (!confirm("Tüm sicil kayıtlarını silmek istediğinize emin misiniz?")) return;
    
    try {
      const res = await fetch("/api/personnel", {
        method: "DELETE",
      });

      if (res.ok) {
        alert("Tüm kayıtlar silindi.");
        fetchPersonnel();
      } else {
        const err = await res.json();
        alert(`Hata: ${err.error}`);
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("Silme işlemi sırasında bir hata oluştu.");
    }
  };

  // Stats calculation
  const activePersonnel = personnel.filter(p => {
    if (!p.endDate) return true;
    const endDate = new Date(p.endDate);
    const now = new Date();
    // Reset hours for date-only comparison
    now.setHours(0, 0, 0, 0);
    return endDate >= now;
  });

  const stats = {
    total: activePersonnel.length,
    male: activePersonnel.filter(p => p.gender?.toLowerCase() === "erkek").length,
    female: activePersonnel.filter(p => p.gender?.toLowerCase() === "kadın").length,
    departments: activePersonnel.reduce((acc: any, p) => {
      const dept = p.department || "Belirtilmemiş";
      acc[dept] = (acc[dept] || 0) + 1;
      return acc;
    }, {}),
    banks: activePersonnel.reduce((acc: any, p) => {
      const bank = p.bank || "Belirtilmemiş";
      acc[bank] = (acc[bank] || 0) + 1;
      return acc;
    }, {}),
    companies: activePersonnel.reduce((acc: any, p) => {
      const companyName = p.company?.name || "Belirtilmemiş";
      acc[companyName] = (acc[companyName] || 0) + 1;
      return acc;
    }, {})
  };

  const filteredPersonnel = personnel.filter(p => {
    // 1. Search filter
    const search = searchTerm.toLocaleLowerCase("tr-TR").trim();
    const matchesSearch = !search || (
      p.name.toLocaleLowerCase("tr-TR").includes(search) ||
      (p.department?.toLocaleLowerCase("tr-TR") || "").includes(search) ||
      (p.position?.toLocaleLowerCase("tr-TR") || "").includes(search) ||
      (p.tcNo || "").includes(search)
    );

    if (!matchesSearch) return false;

    // 2. Status filter
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const isResigned = p.endDate && new Date(p.endDate) < now;

    if (statusFilter === "active") return !isResigned;
    if (statusFilter === "resigned") return isResigned;
    return true; // "all"
  });

  return (
    <div className="flex flex-col gap-8 p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sicil Yönetimi</h1>
          <p className="text-slate-500 dark:text-slate-400">Personel özlük bilgilerini yönetin ve Excel'den içe aktarın.</p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowHelpModal(true)}
            className="flex items-center gap-2 px-3 py-2 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all border border-slate-200 dark:border-slate-700"
            title="Sözleşme Taslak Yardım"
          >
            <Info size={18} />
            Taslak Yardım
          </button>
          <button
            onClick={() => {
              setEditingPersonnel(null);
              resetForm();
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-lg shadow-blue-500/25"
          >
            <Plus size={18} />
            Yeni Personel
          </button>
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleImport}
            accept=".xlsx, .xls"
            className="hidden"
          />
          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 rounded-xl transition-all font-semibold"
          >
            <Download size={18} />
            Şablon İndir
          </button>
          <button
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
            className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 hover:bg-blue-100 rounded-xl transition-all"
          >
            <Upload size={18} />
            {importing ? "Aktarılıyor..." : "Excel'den Aktar"}
          </button>
          <button
            onClick={() => {
              if (personnel.length === 0) {
                alert("Dışa aktarılacak veri bulunamadı.");
                return;
              }
              const exportData = personnel.map((p, index) => ({
                "Firma Adı": p.company?.name || "",
                "ID": p.externalId || "",
                "Ad Soyad": p.name,
                "TC Kimlik No": p.tcNo || "",
                "Cinsiyet": p.gender || "",
                "Firma Kodu": p.companyCode || "",
                "Şube Kodu": p.branchCode || "",
                "Hesap No": p.accountNo || "",
                "IBAN": p.iban || "",
                "Banka": p.bank || "",
                "Giriş Tarihi": p.startDate ? new Date(p.startDate).toLocaleDateString("tr-TR") : "",
                "Çıkış Tarihi": p.endDate ? new Date(p.endDate).toLocaleDateString("tr-TR") : "",
                "Telefon": p.phone || "",
                "Email": p.email || "",
                "Şube": p.branchName || "",
                "Departman": p.department || "",
                "Görev": p.position || "",
                "Maaş": p.salary || "",
                "Baba Adı": p.fatherName || "",
                "Doğum Yeri": p.birthPlace || "",
                "Tahsili": p.education || "",
                "Adres": p.address || "",
                "İl": p.city || "",
                "İlçe": p.district || "",
                "Sözleşme Tarihi": p.contractDate ? new Date(p.contractDate).toLocaleDateString("tr-TR") : "",
                "Askerlik": p.militaryStatus || "",
                "Medeni Durum": p.maritalStatus || "",
              }));

              const ws = XLSX.utils.json_to_sheet(exportData);
              const wb = XLSX.utils.book_new();
              XLSX.utils.book_append_sheet(wb, ws, "Personel Listesi");
              XLSX.writeFile(wb, "personel_listesi.xlsx");
            }}
            className="flex items-center gap-2 px-4 py-2 bg-slate-50 text-slate-600 hover:bg-slate-100 rounded-xl transition-all"
          >
            <Download size={18} />
            Excel Dışa Aktar
          </button>
          <button
            onClick={handleDeleteAll}
            className="flex items-center gap-2 px-4 py-2 bg-red-50 text-red-600 hover:bg-red-100 rounded-xl transition-all"
          >
            <Trash2 size={18} />
            Tümünü Sil
          </button>
        </div>
      </div>

      {/* Stats Section */}
      <div className={cn(
        "grid grid-cols-1 gap-6",
        !activeCompanyId ? "lg:grid-cols-4" : "lg:grid-cols-3"
      )}>
        {/* Main Stats */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-blue-50 dark:bg-blue-900/30 rounded-lg text-blue-600">
              <Building2 size={20} />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-sm">Genel Özet</h3>
          </div>
          <div className="space-y-6">
            <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-xl">
              <p className="text-sm text-slate-500 mb-1">Toplam Personel</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{stats.total} kişi</p>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 p-3 border border-slate-100 dark:border-slate-800 rounded-xl">
                <div className="flex items-center gap-2 text-blue-600 mb-1">
                  <UserRound size={16} />
                  <span className="text-xs font-bold">Erkek</span>
                </div>
                <p className="text-lg font-bold">{stats.male}</p>
              </div>
              <div className="flex-1 p-3 border border-slate-100 dark:border-slate-800 rounded-xl">
                <div className="flex items-center gap-2 text-pink-500 mb-1">
                  <UserRound size={16} />
                  <span className="text-xs font-bold">Kadın</span>
                </div>
                <p className="text-lg font-bold">{stats.female}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Company Stats - Only show when "All Companies" is selected */}
        {!activeCompanyId && (
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-indigo-50 dark:bg-indigo-900/30 rounded-lg text-indigo-600">
                <Building2 size={20} />
              </div>
              <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-sm">Firma Dağılımı</h3>
            </div>
            <div className="max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
              {Object.entries(stats.companies).length > 0 ? (
                <div className="space-y-2">
                  {Object.entries(stats.companies).map(([company, count]: any) => (
                    <div key={company} className="flex items-center justify-between py-2 border-b border-slate-50 dark:border-slate-800 last:border-0">
                      <span className="text-sm text-slate-600 dark:text-slate-400">{company}</span>
                      <span className="text-sm font-bold text-indigo-600">{count}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic">Veri bulunamadı.</p>
              )}
            </div>
          </div>
        )}

        {/* Department Stats */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-900/30 rounded-lg text-emerald-600">
              <Briefcase size={20} />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-sm">Departman Dağılımı</h3>
          </div>
          <div className="max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
            {Object.entries(stats.departments).length > 0 ? (
              <div className="space-y-2">
                {Object.entries(stats.departments).map(([dept, count]: any) => (
                  <div key={dept} className="flex items-center justify-between py-2 border-b border-slate-50 dark:border-slate-800 last:border-0">
                    <span className="text-sm text-slate-600 dark:text-slate-400">{dept}</span>
                    <span className="text-sm font-bold text-emerald-600">{count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400 italic">Veri bulunamadı.</p>
            )}
          </div>
        </div>

        {/* Bank Stats */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 bg-purple-50 dark:bg-purple-900/30 rounded-lg text-purple-600">
              <CreditCard size={20} />
            </div>
            <h3 className="font-bold text-slate-900 dark:text-white uppercase tracking-wider text-sm">Banka Dağılımı</h3>
          </div>
          <div className="max-h-[200px] overflow-y-auto pr-2 custom-scrollbar">
            {Object.entries(stats.banks).length > 0 ? (
              <div className="space-y-2">
                {Object.entries(stats.banks).map(([bank, count]: any) => (
                  <div key={bank} className="flex items-center justify-between py-2 border-b border-slate-50 dark:border-slate-800 last:border-0">
                    <span className="text-sm text-slate-600 dark:text-slate-400">{bank}</span>
                    <span className="text-sm font-bold text-purple-600">{count}</span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-400 italic">Veri bulunamadı.</p>
            )}
          </div>
        </div>
      </div>

      {/* Table Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-50/50 dark:bg-slate-800/50">
          <div className="flex flex-1 items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                placeholder="İsim, departman veya görev ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
              />
            </div>

            <div className="flex items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl p-1">
              <button
                onClick={() => handleStatusChange("active")}
                className={cn(
                  "px-4 py-1.5 text-sm font-medium rounded-lg transition-all",
                  statusFilter === "active" 
                    ? "bg-blue-600 text-white shadow-sm" 
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                Aktif
              </button>
              <button
                onClick={() => handleStatusChange("resigned")}
                className={cn(
                  "px-4 py-1.5 text-sm font-medium rounded-lg transition-all",
                  statusFilter === "resigned" 
                    ? "bg-blue-600 text-white shadow-sm" 
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                Ayrılmış
              </button>
              <button
                onClick={() => handleStatusChange("all")}
                className={cn(
                  "px-4 py-1.5 text-sm font-medium rounded-lg transition-all",
                  statusFilter === "all" 
                    ? "bg-blue-600 text-white shadow-sm" 
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                Tümü
              </button>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Personel</th>
                {!activeCompanyId && <th className="px-6 py-4">Firma</th>}
                <th className="px-6 py-4">Firma / Şube Kodu</th>
                <th className="px-6 py-4">Departman / Görev</th>
                <th className="px-6 py-4">İletişim</th>
                <th className="px-6 py-4">Banka Bilgileri</th>
                <th className="px-6 py-4">Durum</th>
                <th className="px-6 py-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={!activeCompanyId ? 8 : 7} className="px-6 py-12 text-center text-slate-500">Yükleniyor...</td>
                </tr>
              ) : filteredPersonnel.length === 0 ? (
                <tr>
                  <td colSpan={!activeCompanyId ? 8 : 7} className="px-6 py-12 text-center text-slate-500">Kayıt bulunamadı.</td>
                </tr>
              ) : (
                filteredPersonnel.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-500 font-bold">
                          {p.name.charAt(0)}
                        </div>
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{p.name}</p>
                          <p className="text-xs text-slate-500">{p.tcNo || "TC Belirtilmemiş"}</p>
                        </div>
                      </div>
                    </td>
                    {!activeCompanyId && (
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-slate-900 dark:text-white">{p.company?.name || "-"}</span>
                          <span className="text-[10px] text-slate-400 font-mono">{p.company?.companyCode || "-"}</span>
                        </div>
                      </td>
                    )}
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-sm font-medium text-slate-900 dark:text-white">{p.companyCode || "-"}</span>
                        <span className="text-xs text-slate-500">{p.branchCode || "-"}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{p.department || "-"}</p>
                      <p className="text-xs text-slate-500">{p.position || "-"}</p>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {p.phone && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Phone size={12} />
                            {p.phone}
                          </div>
                        )}
                        {p.email && (
                          <div className="flex items-center gap-1.5 text-xs text-slate-500">
                            <Mail size={12} />
                            {p.email}
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <p className="text-sm font-medium text-slate-900 dark:text-white">{p.bank || "-"}</p>
                      <p className="text-[10px] text-slate-500 font-mono">{p.iban || "-"}</p>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider",
                        p.endDate ? "bg-red-100 text-red-600" : "bg-green-100 text-green-600"
                      )}>
                        {p.endDate ? "Ayrıldı" : "Aktif"}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
                          <button 
                            onClick={() => handleGenerateContract(p, "personnel", "pdf")}
                            className="p-1.5 hover:bg-white dark:hover:bg-slate-700 text-orange-600 rounded-md transition-all"
                            title="Sözleşme PDF"
                          >
                            <FileText size={16} />
                          </button>
                          <button 
                            onClick={() => handleGenerateContract(p, "personnel", "docx")}
                            className="p-1.5 hover:bg-white dark:hover:bg-slate-700 text-slate-400 hover:text-orange-600 rounded-md transition-all text-[10px] font-bold"
                            title="Sözleşme Word"
                          >
                            W
                          </button>
                        </div>

                        <div className="flex items-center bg-slate-100 dark:bg-slate-800 rounded-lg p-0.5">
                          <button 
                            onClick={() => handleGenerateContract(p, "kep", "pdf")}
                            className="p-1.5 hover:bg-white dark:hover:bg-slate-700 text-emerald-600 rounded-md transition-all"
                            title="KEP PDF"
                          >
                            <FileCheck size={16} />
                          </button>
                          <button 
                            onClick={() => handleGenerateContract(p, "kep", "docx")}
                            className="p-1.5 hover:bg-white dark:hover:bg-slate-700 text-slate-400 hover:text-emerald-600 rounded-md transition-all text-[10px] font-bold"
                            title="KEP Word"
                          >
                            W
                          </button>
                        </div>
                        
                        <div className="w-px h-4 bg-slate-200 dark:bg-slate-700 mx-1" />

                        <button 
                          onClick={() => handleEdit(p)}
                          className="p-2 hover:bg-blue-50 text-blue-600 rounded-lg transition-colors"
                          title="Düzenle"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button 
                          onClick={() => handleDelete(p.id)}
                          className="p-2 hover:bg-red-50 text-red-600 rounded-lg transition-colors"
                          title="Sil"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800">
            <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                {editingPersonnel ? <Edit2 size={20} className="text-blue-600" /> : <Plus size={20} className="text-blue-600" />}
                {editingPersonnel ? "Personel Düzenle" : "Yeni Personel Ekle"}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Temel Bilgiler */}
                <div className="md:col-span-3">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-100 dark:border-slate-800 pb-2">Temel Bilgiler</h3>
                </div>
                
                <div className="space-y-2">
                  <label className="text-sm font-medium">Ad Soyad *</label>
                  <input
                    required
                    value={formData.name || ""}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">TC Kimlik No</label>
                  <input
                    maxLength={11}
                    value={formData.tcNo || ""}
                    onChange={(e) => setFormData({ ...formData, tcNo: e.target.value.replace(/\D/g, "") })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    placeholder="11 haneli TC No"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Cinsiyet</label>
                  <select
                    value={formData.gender || ""}
                    onChange={(e) => setFormData({ ...formData, gender: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  >
                    <option value="Erkek">Erkek</option>
                    <option value="Kadın">Kadın</option>
                  </select>
                </div>

                {/* Şirket ve Şube */}
                <div className="md:col-span-3 mt-4">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-100 dark:border-slate-800 pb-2">Şirket & Pozisyon</h3>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Firma Kodu</label>
                  <input
                    value={formData.companyCode || ""}
                    onChange={(e) => setFormData({ ...formData, companyCode: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Şube Kodu</label>
                  <input
                    value={formData.branchCode || ""}
                    onChange={(e) => setFormData({ ...formData, branchCode: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Şube Adı</label>
                  <input
                    value={formData.branchName || ""}
                    onChange={(e) => setFormData({ ...formData, branchName: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Departman</label>
                  <input
                    value={formData.department || ""}
                    onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Görev / Pozisyon</label>
                  <input
                    value={formData.position || ""}
                    onChange={(e) => setFormData({ ...formData, position: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Maaş</label>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.salary || 0}
                    onChange={(e) => setFormData({ ...formData, salary: parseFloat(e.target.value) })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                    placeholder="0.00"
                  />
                </div>

                {/* Tarihler */}
                <div className="md:col-span-3 mt-4">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-100 dark:border-slate-800 pb-2">Önemli Tarihler</h3>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">İşe Giriş Tarihi</label>
                  <input
                    type="date"
                    value={formData.startDate || ""}
                    onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">İşten Çıkış Tarihi</label>
                  <input
                    type="date"
                    value={formData.endDate || ""}
                    onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Sözleşme Tarihi</label>
                  <input
                    type="date"
                    value={formData.contractDate || ""}
                    onChange={(e) => setFormData({ ...formData, contractDate: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                {/* Banka Bilgileri */}
                <div className="md:col-span-3 mt-4">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-100 dark:border-slate-800 pb-2">Banka & Ödeme</h3>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Banka Adı</label>
                  <input
                    value={formData.bank || ""}
                    onChange={(e) => setFormData({ ...formData, bank: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium">IBAN</label>
                  <input
                    value={formData.iban || ""}
                    onChange={(e) => setFormData({ ...formData, iban: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 font-mono"
                    placeholder="TR00 0000 0000 0000 0000 0000 00"
                  />
                </div>

                {/* İletişim & Adres */}
                <div className="md:col-span-3 mt-4">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-100 dark:border-slate-800 pb-2">İletişim & Adres</h3>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Telefon</label>
                  <input
                    value={formData.phone || ""}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">E-posta</label>
                  <input
                    type="email"
                    value={formData.email || ""}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">İl</label>
                  <input
                    value={formData.city || ""}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">İlçe</label>
                  <input
                    value={formData.district || ""}
                    onChange={(e) => setFormData({ ...formData, district: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <label className="text-sm font-medium">Adres</label>
                  <textarea
                    value={formData.address || ""}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 min-h-[80px]"
                  />
                </div>

                {/* Diğer Bilgiler */}
                <div className="md:col-span-3 mt-4">
                  <h3 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-4 border-b border-slate-100 dark:border-slate-800 pb-2">Diğer Bilgiler</h3>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Baba Adı</label>
                  <input
                    value={formData.fatherName || ""}
                    onChange={(e) => setFormData({ ...formData, fatherName: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Doğum Yeri</label>
                  <input
                    value={formData.birthPlace || ""}
                    onChange={(e) => setFormData({ ...formData, birthPlace: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Eğitim Durumu</label>
                  <input
                    value={formData.education || ""}
                    onChange={(e) => setFormData({ ...formData, education: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Askerlik Durumu</label>
                  <input
                    value={formData.militaryStatus || ""}
                    onChange={(e) => setFormData({ ...formData, militaryStatus: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Medeni Durum</label>
                  <input
                    value={formData.maritalStatus || ""}
                    onChange={(e) => setFormData({ ...formData, maritalStatus: e.target.value })}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900"
                  />
                </div>
              </div>

              <div className="mt-8 flex items-center justify-end gap-3 pt-6 border-t border-slate-100 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-2 px-8 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                  {editingPersonnel ? "Güncelle" : "Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* Help Modal */}
      {showHelpModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-hidden shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-blue-50 dark:bg-blue-900/20 text-blue-600 rounded-lg">
                  <Info size={20} />
                </div>
                <div>
                  <h2 className="text-xl font-bold">Sözleşme Taslak Tanımları</h2>
                  <p className="text-sm text-slate-500">Word taslaklarınızda kullanabileceğiniz veri alanları</p>
                </div>
              </div>
              <button onClick={() => setShowHelpModal(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto">
              <div className="space-y-6">
                <div className="bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 p-4 rounded-2xl">
                  <h4 className="text-sm font-bold text-amber-800 dark:text-amber-400 mb-1 flex items-center gap-2">
                    <AlertCircle size={16} /> Önemli Not
                  </h4>
                  <p className="text-xs text-amber-700 dark:text-amber-500 leading-relaxed">
                    Word taslaklarınızda verilerin otomatik gelmesi için aşağıdaki kodları köşeli parantez içinde kullanmalısınız. 
                    Örn: <b>[NAME]</b> veya <b>[name]</b>. Büyük/küçük harf duyarlılığı yoktur.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-3">
                    <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Kişisel Bilgiler</h5>
                    <div className="space-y-2">
                      {[
                        { code: "NAME", desc: "Ad Soyad" },
                        { code: "TCNO", desc: "TC Kimlik Numarası" },
                        { code: "GENDER", desc: "Cinsiyet" },
                        { code: "FATHERNAME", desc: "Baba Adı" },
                        { code: "BIRTHPLACE", desc: "Doğum Yeri" },
                        { code: "PHONE", desc: "Telefon" },
                        { code: "EMAIL", desc: "E-posta" },
                      ].map(item => (
                        <div key={item.code} className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                          <code className="text-[11px] font-bold text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-900/30 px-1.5 py-0.5 rounded">[{item.code}]</code>
                          <span className="text-xs text-slate-600 dark:text-slate-400">{item.desc}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h5 className="text-xs font-bold text-slate-400 uppercase tracking-wider">İş Bilgileri</h5>
                    <div className="space-y-2">
                      {[
                        { code: "STARTDATE", desc: "İşe Giriş Tarihi" },
                        { code: "SALARY", desc: "Maaş Tutarı" },
                        { code: "POSITION", desc: "Görev / Unvan" },
                        { code: "DEPARTMENT", desc: "Departman" },
                        { code: "BRANCHNAME", desc: "Şube Adı" },
                        { code: "IBAN", desc: "IBAN Numarası" },
                        { code: "TODAY", desc: "Bugünün Tarihi" },
                      ].map(item => (
                        <div key={item.code} className="flex items-center justify-between p-2 bg-slate-50 dark:bg-slate-800/50 rounded-lg border border-slate-100 dark:border-slate-800">
                          <code className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/30 px-1.5 py-0.5 rounded">[{item.code}]</code>
                          <span className="text-xs text-slate-600 dark:text-slate-400">{item.desc}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <h4 className="text-sm font-bold mb-2">Hata Tanımları ve Çözümler</h4>
                  <ul className="space-y-2 text-xs text-slate-600 dark:text-slate-400">
                    <li className="flex gap-2">
                      <ArrowRight size={14} className="text-blue-500 shrink-0" />
                      <span><b>Şube Hatası:</b> Personelin şube kodu ile Şube Ayarlarındaki kod eşleşmelidir. Eşleşmezse varsayılan şube taslağı kullanılır.</span>
                    </li>
                    <li className="flex gap-2">
                      <ArrowRight size={14} className="text-blue-500 shrink-0" />
                      <span><b>Taslak Bulunamadı:</b> Şube ayarlarından ilgili şubeye mutlaka .docx veya .pdf taslağı yüklemelisiniz.</span>
                    </li>
                    <li className="flex gap-2">
                      <ArrowRight size={14} className="text-blue-500 shrink-0" />
                      <span><b>Veri Eksikliği:</b> Personel kartında eksik olan alanlar sözleşmede boş görünür. Kritik alanları doldurmanız önerilir.</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
            
            <div className="p-4 bg-slate-50 dark:bg-slate-800 border-t border-slate-100 dark:border-slate-800 text-center">
              <button 
                onClick={() => setShowHelpModal(false)}
                className="px-6 py-2 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-xl font-bold text-sm"
              >
                Anladım
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function Loader2({ className, size }: { className?: string; size?: number }) {
  return (
    <svg
      className={cn("animate-spin", className)}
      xmlns="http://www.w3.org/2000/svg"
      width={size || 24}
      height={size || 24}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  );
}
