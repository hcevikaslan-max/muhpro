"use client";

import { useState, useEffect, useRef } from "react";
import { 
  Car, 
  Search, 
  Plus, 
  Download, 
  Upload, 
  Edit2, 
  Trash2, 
  X,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import { useSession } from "next-auth/react";
import * as XLSX from "xlsx";
import { cn } from "@/lib/utils";

interface Company {
  id: string;
  name: string;
}

interface Vehicle {
  id: string;
  plate: string;
  brand: string;
  model: string;
  year: number;
  ruhsatNo: string | null;
  inspectionDate: string | null;
  trafficInsuranceDate: string | null;
  trafficInsuranceAmount: number | null;
  insuranceDate: string | null;
  insuranceAmount: number | null;
  status: string;
  companyId: string | null;
  companyCode: string | null;
  branchCode: string | null;
  company?: {
    name: string;
  };
}

export default function VehicleTrackingPage() {
  const { data: session } = useSession();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCompanyId, setSelectedCompanyId] = useState<string>("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [formData, setFormData] = useState<Partial<Vehicle>>({
    plate: "",
    brand: "",
    model: "",
    year: new Date().getFullYear(),
    ruhsatNo: "",
    inspectionDate: "",
    trafficInsuranceDate: "",
    trafficInsuranceAmount: 0,
    insuranceDate: "",
    insuranceAmount: 0,
    status: "Aktif",
    companyId: "",
    companyCode: "",
    branchCode: ""
  });

  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (session) {
      fetchVehicles();
      fetchCompanies();
    }
  }, [session?.user?.activeCompanyId, session, selectedCompanyId]);

  const fetchCompanies = async () => {
    try {
      const res = await fetch("/api/companies");
      if (res.ok) {
        const data = await res.json();
        setCompanies(data);
      }
    } catch (error) {
      console.error("Şirketler yüklenirken hata:", error);
    }
  };

  const fetchVehicles = async () => {
    try {
      setLoading(true);
      let url = "/api/vehicles";
      const params = new URLSearchParams();
      
      if (selectedCompanyId === "all") {
        params.append("all", "true");
      } else if (selectedCompanyId) {
        params.append("companyId", selectedCompanyId);
      }
      
      if (params.toString()) {
        url += `?${params.toString()}`;
      }

      const res = await fetch(url);
      const data = await res.json();
      
      if (res.ok && Array.isArray(data)) {
        setVehicles(data);
      } else {
        const errorMessage = data.error || (Array.isArray(data) ? "Beklenmedik bir hata oluştu" : "Sunucu hatası");
        console.error("Araç listesi alınamadı:", errorMessage, data);
        setVehicles([]);
        // Optional: Show a toast or alert if it's a serious error and not just empty
        if (res.status !== 200 && data.error) {
          alert(`Hata: ${data.error}${data.details ? `\n\nDetay: ${data.details}` : ""}`);
        }
      }
    } catch (error) {
      console.error("Araçlar yüklenirken hata:", error);
      setVehicles([]);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    try {
      setIsSaving(true);
      
      if (!formData.companyId) {
        alert("Lütfen bir firma seçiniz");
        setIsSaving(false);
        return;
      }

      const url = editingVehicle ? `/api/vehicles/${editingVehicle.id}` : "/api/vehicles";
      const method = editingVehicle ? "PUT" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      let data;
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      }

      if (res.ok) {
        setIsModalOpen(false);
        setEditingVehicle(null);
        setFormData({
          plate: "",
          brand: "",
          model: "",
          year: new Date().getFullYear(),
          ruhsatNo: "",
          inspectionDate: "",
          trafficInsuranceDate: "",
          trafficInsuranceAmount: 0,
          insuranceDate: "",
          insuranceAmount: 0,
          status: "Aktif",
          companyId: "",
          companyCode: "",
          branchCode: ""
        });
        fetchVehicles();
      } else {
        alert(data?.error || "Bir hata oluştu");
      }
    } catch (error) {
      console.error("Kaydetme hatası:", error);
      alert("Sunucu bağlantısında bir hata oluştu");
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu aracı silmek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`/api/vehicles/${id}`, { method: "DELETE" });
      if (res.ok) fetchVehicles();
    } catch (error) {
      console.error("Silme hatası:", error);
    }
  };

  const handleExport = () => {
    if (!Array.isArray(vehicles) || vehicles.length === 0) return;
    const dataToExport = vehicles.map((v, index) => ({
      "Sıra No": index + 1,
      "Firma Kodu": v.companyCode || "-",
      "Şube Kodu": v.branchCode || "-",
      Firma: v.company?.name || "-",
      Plaka: v.plate,
      Marka: v.brand,
      Model: v.model,
      Yıl: v.year,
      "Ruhsat No": v.ruhsatNo,
      "Muayene Tarihi": v.inspectionDate ? new Date(v.inspectionDate).toLocaleDateString("tr-TR") : "-",
      "Trafik Sigorta Tarihi": v.trafficInsuranceDate ? new Date(v.trafficInsuranceDate).toLocaleDateString("tr-TR") : "-",
      "Trafik Sigorta Tutarı": v.trafficInsuranceAmount,
      "Kasko Tarihi": v.insuranceDate ? new Date(v.insuranceDate).toLocaleDateString("tr-TR") : "-",
      "Kasko Tutarı": v.insuranceAmount,
      Durum: v.status
    }));

    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Araç Listesi");
    XLSX.writeFile(wb, "arac-listesi.xlsx");
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const data = event.target?.result;
        const workbook = XLSX.read(data, { type: "binary" });
        const sheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[sheetName];
        const json = XLSX.utils.sheet_to_json(worksheet) as Record<string, string | number | null>[];

        if (json.length === 0) {
          alert("Excel dosyası boş veya okunamadı.");
          return;
        }

        let successCount = 0;
        let errorCount = 0;
        const errors: string[] = [];

        // Simple import logic - in real world would need more validation
        const formatDate = (dateStr: string | number | null | undefined) => {
          if (!dateStr) return null;
          if (typeof dateStr === "string" && dateStr.includes(".")) {
            const [day, month, year] = dateStr.split(".");
            if (day && month && year) {
              return `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}`;
            }
          }
          // Handle Excel date numbers if needed
          if (typeof dateStr === "number") {
            const date = new Date((dateStr - 25569) * 86400 * 1000);
            return date.toISOString().split('T')[0];
          }
          return dateStr.toString();
        };

        const vehiclesToImport = [];
        
        for (const row of json) {
          // Find company by name if provided, fallback to active company or selected company
          let rowCompanyId = formData.companyId || (session?.user as any)?.activeCompanyId; 
          const companyName = row.Firma || row.company || row.companyName;
          
          if (companyName) {
            const foundCompany = companies.find(c => 
              c.name.toLowerCase().trim() === companyName.toString().toLowerCase().trim() ||
              c.name.toLowerCase().includes(companyName.toString().toLowerCase())
            );
            if (foundCompany) {
              rowCompanyId = foundCompany.id;
            }
          }

          vehiclesToImport.push({
            plate: (row.Plaka || row.plate || "").toString().toUpperCase().trim(),
            brand: row.Marka || row.brand || "-",
            model: row.Model || row.model || "-",
            year: row.Yıl || row.year || new Date().getFullYear(),
            ruhsatNo: (row["Ruhsat No"] || row.ruhsatNo || "").toString(),
            inspectionDate: formatDate(row["Muayene Tarihi"] || row.inspectionDate),
            trafficInsuranceDate: formatDate(row["Trafik Sigorta Tarihi"] || row.trafficInsuranceDate),
            trafficInsuranceAmount: row["Trafik Sigorta Tutarı"] || row.trafficInsuranceAmount || 0,
            insuranceDate: formatDate(row["Kasko Tarihi"] || row.insuranceDate),
            insuranceAmount: row["Kasko Tutarı"] || row.insuranceAmount || 0,
            status: row.Durum || row.status || "Aktif",
            companyId: rowCompanyId,
            companyCode: (row["Firma Kodu"] || row.companyCode || "").toString(),
            branchCode: (row["Şube Kodu"] || row.branchCode || "").toString(),
          });
        }

        const res = await fetch("/api/vehicles", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(vehiclesToImport),
        });

        if (res.ok) {
          const result = await res.json();
          alert(`İçe aktarma tamamlandı.\nBaşarılı: ${result.count} araç eklendi.`);
        } else {
          const errorData = await res.json();
          alert(`İçe aktarma hatası: ${errorData.error || 'Bilinmeyen hata'}`);
        }

        fetchVehicles();
        if (fileInputRef.current) fileInputRef.current.value = "";
      } catch (err) {
        console.error("Excel okuma hatası:", err);
        alert("Excel dosyası okunamadı. Lütfen dosya formatını kontrol edin.");
      }
    };
    reader.readAsBinaryString(file);
  };

  const handleDownloadTemplate = () => {
    const template = [
      {
        "Firma Kodu": "",
        "Şube Kodu": "",
        "Firma": "",
        "Plaka": "",
        "Marka": "",
        "Model": "",
        "Yıl": "",
        "Ruhsat No": "",
        "Muayene Tarihi": "GG.AA.YYYY",
        "Trafik Sigorta Tarihi": "GG.AA.YYYY",
        "Trafik Sigorta Tutarı": "",
        "Kasko Tarihi": "GG.AA.YYYY",
        "Kasko Tutarı": "",
        "Durum": "Aktif"
      }
    ];

    const ws = XLSX.utils.json_to_sheet(template);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Araç Şablonu");
    XLSX.writeFile(wb, "arac_aktarim_sablonu.xlsx");
  };

  const getDaysRemaining = (dateStr: string | null) => {
    if (!dateStr) return null;
    const diff = new Date(dateStr).getTime() - new Date().getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  const getStats = (type: "inspection" | "traffic" | "insurance") => {
    const stats = { critical: 0, warning: 0, safe: 0, longTerm: 0, expired: 0 };
    if (!Array.isArray(filteredVehicles)) return stats;
    
    filteredVehicles.forEach(v => {
      const date = type === "inspection" ? v.inspectionDate : type === "traffic" ? v.trafficInsuranceDate : v.insuranceDate;
      const days = getDaysRemaining(date);
      if (days === null) return;
      
      if (days < 0) stats.expired++;
      else if (days <= 5) stats.critical++;
      else if (days <= 15) stats.warning++;
      else if (days <= 30) stats.safe++;
      else stats.longTerm++;
    });
    return stats;
  };

  const getStatusColor = (days: number | null) => {
    if (days === null) return "text-gray-400";
    if (days < 0) return "bg-gray-100 text-gray-600 border-gray-200";
    if (days <= 5) return "bg-red-100 text-red-600 border-red-200";
    if (days <= 15) return "bg-orange-100 text-orange-600 border-orange-200";
    if (days <= 30) return "bg-green-100 text-green-600 border-green-200";
    return "bg-blue-100 text-blue-900 border-blue-200";
  };

  const getVehicleOverallStatus = (vehicle: Vehicle) => {
    const inspectionDays = getDaysRemaining(vehicle.inspectionDate);
    const trafficDays = getDaysRemaining(vehicle.trafficInsuranceDate);
    const insuranceDays = getDaysRemaining(vehicle.insuranceDate);
    
    const allDays = [inspectionDays, trafficDays, insuranceDays].filter(d => d !== null) as number[];
    if (allDays.length === 0) return null;
    
    return Math.min(...allDays);
  };

  const filteredVehicles = Array.isArray(vehicles) ? vehicles.filter(v => {
    const search = searchTerm.toLocaleLowerCase("tr-TR").trim();
    if (!search) return true;
    
    return (
      (v.plate?.toLocaleLowerCase("tr-TR") || "").includes(search) ||
      (v.brand?.toLocaleLowerCase("tr-TR") || "").includes(search) ||
      (v.model?.toLocaleLowerCase("tr-TR") || "").includes(search) ||
      (v.company?.name?.toLocaleLowerCase("tr-TR") || "").includes(search) ||
      (v.companyCode?.toLocaleLowerCase("tr-TR") || "").includes(search) ||
      (v.branchCode?.toLocaleLowerCase("tr-TR") || "").includes(search)
    );
  }) : [];

  const SummaryCard = ({ title, type, icon: Icon }: { title: string, type: "inspection" | "traffic" | "insurance", icon: React.ElementType }) => {
    const stats = getStats(type);
    return (
      <div className="bg-white dark:bg-gray-800 p-6 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col items-center justify-center space-y-4">
        <div className="flex items-center gap-2 text-gray-600 dark:text-gray-300 font-medium">
          {title} <Icon className="w-4 h-4 text-blue-500" />
        </div>
        <div className="flex gap-4">
          <div className="flex flex-col items-center gap-1">
            <div className="w-9 h-9 rounded-full bg-red-500 text-white flex items-center justify-center text-sm font-bold shadow-sm">{stats.critical}</div>
            <span className="text-[10px] text-gray-500 font-medium">0-5 Gün</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-9 h-9 rounded-full bg-orange-500 text-white flex items-center justify-center text-sm font-bold shadow-sm">{stats.warning}</div>
            <span className="text-[10px] text-gray-500 font-medium">6-15 Gün</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-9 h-9 rounded-full bg-green-500 text-white flex items-center justify-center text-sm font-bold shadow-sm">{stats.safe}</div>
            <span className="text-[10px] text-gray-500 font-medium">16-30 Gün</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-9 h-9 rounded-full bg-blue-900 text-white flex items-center justify-center text-sm font-bold shadow-sm">{stats.longTerm}</div>
            <span className="text-[10px] text-gray-500 font-medium">&gt;30 Gün</span>
          </div>
          <div className="flex flex-col items-center gap-1">
            <div className="w-9 h-9 rounded-full bg-gray-500 text-white flex items-center justify-center text-sm font-bold shadow-sm">{stats.expired}</div>
            <span className="text-[10px] text-gray-500 font-medium">Günü Geçen</span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="p-6 space-y-6 bg-gray-50/50 dark:bg-gray-900 min-h-screen">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Araç Takip Sistemi</h1>
          <p className="text-gray-500 dark:text-gray-400">Araçlarınızın muayene, sigorta ve kasko sürelerini takip edin.</p>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={handleDownloadTemplate}
            className="flex items-center gap-2 px-4 py-2 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800 rounded-lg hover:bg-emerald-100 dark:hover:bg-emerald-900/30 transition-colors shadow-sm font-medium"
          >
            <Download className="w-4 h-4" />
            Şablon İndir
          </button>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors shadow-sm"
          >
            <Upload className="w-4 h-4" />
            Excel İçe Aktar
          </button>
          <input 
            type="file" 
            ref={fileInputRef} 
            onChange={handleImport} 
            accept=".xlsx, .xls" 
            className="hidden" 
          />
          <button 
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors shadow-sm"
          >
            <Download className="w-4 h-4" />
            Excel Dışa Aktar
          </button>
          <button 
            onClick={() => {
              setEditingVehicle(null);
              setFormData({
                plate: "",
                brand: "",
                model: "",
                year: new Date().getFullYear(),
                ruhsatNo: "",
                inspectionDate: "",
                trafficInsuranceDate: "",
                trafficInsuranceAmount: 0,
                insuranceDate: "",
                insuranceAmount: 0,
                status: "Aktif",
                companyId: ""
              });
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors shadow-md"
          >
            <Plus className="w-4 h-4" />
            Yeni Araç Ekle
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <SummaryCard title="Muayene" type="inspection" icon={Car} />
        <SummaryCard title="Trafik" type="traffic" icon={AlertCircle} />
        <SummaryCard title="Kasko" type="insurance" icon={CheckCircle2} />
      </div>

      <div className="bg-white dark:bg-gray-800 rounded-xl shadow-sm border border-gray-100 dark:border-gray-700 overflow-hidden">
        <div className="p-4 border-b border-gray-100 dark:border-gray-700 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex flex-col md:flex-row gap-4 flex-1">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input 
                type="text" 
                placeholder="Plaka, marka veya model ara..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all text-gray-900 dark:text-white"
              />
            </div>
            
            <div className="w-full md:w-64">
              <select
                value={selectedCompanyId}
                onChange={(e) => setSelectedCompanyId(e.target.value)}
                className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 transition-all text-gray-900 dark:text-white"
              >
                <option value="all">Tüm Firmalar</option>
                {companies.map(company => (
                  <option key={company.id} value={company.id}>{company.name}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50/50 dark:bg-gray-900/50 text-gray-500 dark:text-gray-400 text-sm font-medium">
                <th className="px-6 py-4">Sıra No</th>
                <th className="px-6 py-4">Firma / Şube Kodu</th>
                <th className="px-6 py-4">Plaka / Araç</th>
                <th className="px-6 py-4">Muayene Tarihi</th>
                <th className="px-6 py-4">Trafik Sigorta</th>
                <th className="px-6 py-4">Kasko</th>
                <th className="px-6 py-4">Durum</th>
                <th className="px-6 py-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-700">
              {loading ? (
                <tr>
                  <td colSpan={9} className="px-6 py-10 text-center text-gray-500">Yükleniyor...</td>
                </tr>
              ) : filteredVehicles.length === 0 ? (
                <tr>
                  <td colSpan={9} className="px-6 py-10 text-center text-gray-500">Araç bulunamadı.</td>
                </tr>
              ) : (
                filteredVehicles.map((vehicle, index) => {
                  const overallDays = getVehicleOverallStatus(vehicle);
                  const statusColorClass = overallDays !== null ? (
                    overallDays < 0 ? "border-l-gray-500" :
                    overallDays <= 5 ? "border-l-red-500" :
                    overallDays <= 15 ? "border-l-orange-500" :
                    overallDays <= 30 ? "border-l-green-500" :
                    "border-l-blue-900"
                  ) : "border-l-transparent";

                  return (
                    <tr key={vehicle.id} className={cn(
                      "hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors border-l-4",
                      statusColorClass
                    )}>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {index + 1}
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-gray-900 dark:text-white">{vehicle.companyCode || "-"}</span>
                          <span className="text-xs text-gray-500">{vehicle.branchCode || "-"}</span>
                          <span className="text-[10px] text-gray-400 mt-0.5 truncate max-w-[120px]">{vehicle.company?.name}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center">
                            <Car className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                          </div>
                          <div>
                            <div className="font-bold text-gray-900 dark:text-white">{vehicle.plate}</div>
                            <div className="text-xs text-gray-500">{vehicle.brand} {vehicle.model} ({vehicle.year})</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {vehicle.inspectionDate ? new Date(vehicle.inspectionDate).toLocaleDateString("tr-TR") : "-"}
                          </div>
                          {vehicle.inspectionDate && (
                            <div className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full inline-block border",
                              getStatusColor(getDaysRemaining(vehicle.inspectionDate))
                            )}>
                              {getDaysRemaining(vehicle.inspectionDate)! < 0 ? "Süresi Geçmiş" : `${getDaysRemaining(vehicle.inspectionDate)} gün kaldı`}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {vehicle.trafficInsuranceDate ? new Date(vehicle.trafficInsuranceDate).toLocaleDateString("tr-TR") : "-"}
                          </div>
                          {vehicle.trafficInsuranceDate && (
                            <div className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full inline-block border",
                              getStatusColor(getDaysRemaining(vehicle.trafficInsuranceDate))
                            )}>
                              {getDaysRemaining(vehicle.trafficInsuranceDate)! < 0 ? "Süresi Geçmiş" : `${getDaysRemaining(vehicle.trafficInsuranceDate)} gün kaldı`}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="space-y-1">
                          <div className="text-sm text-gray-900 dark:text-white">
                            {vehicle.insuranceDate ? new Date(vehicle.insuranceDate).toLocaleDateString("tr-TR") : "-"}
                          </div>
                          {vehicle.insuranceDate && (
                            <div className={cn(
                              "text-[10px] font-bold px-2 py-0.5 rounded-full inline-block border",
                              getStatusColor(getDaysRemaining(vehicle.insuranceDate))
                            )}>
                              {getDaysRemaining(vehicle.insuranceDate)! < 0 ? "Süresi Geçmiş" : `${getDaysRemaining(vehicle.insuranceDate)} gün kaldı`}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          "px-2 py-1 rounded-full text-xs font-medium",
                          vehicle.status === "Aktif" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" : "bg-gray-100 text-gray-700 dark:bg-gray-700 dark:text-gray-400"
                        )}>
                          {vehicle.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <button 
                            onClick={() => {
                              setEditingVehicle(vehicle);
                              setFormData({
                                ...vehicle,
                                inspectionDate: vehicle.inspectionDate ? new Date(vehicle.inspectionDate).toISOString().split('T')[0] : "",
                                trafficInsuranceDate: vehicle.trafficInsuranceDate ? new Date(vehicle.trafficInsuranceDate).toISOString().split('T')[0] : "",
                                insuranceDate: vehicle.insuranceDate ? new Date(vehicle.insuranceDate).toISOString().split('T')[0] : "",
                                companyId: vehicle.companyId || "",
                                companyCode: vehicle.companyCode || "",
                                branchCode: vehicle.branchCode || ""
                              } as any);
                              setIsModalOpen(true);
                            }}
                            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg text-gray-500 transition-colors"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => handleDelete(vehicle.id)}
                            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg text-red-500 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <Car className="w-5 h-5" />
                {editingVehicle ? "Araç Düzenle" : "Yeni Araç Ekle"}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="text-white/80 hover:text-white transition-colors">
                <X className="w-6 h-6" />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-1 md:col-span-2">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Firma *</label>
                  <select 
                    required 
                    value={formData.companyId || ""}
                    onChange={(e) => setFormData({ ...formData, companyId: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                  >
                    <option value="">Firma Seçin</option>
                    {companies.map(company => (
                      <option key={company.id} value={company.id}>{company.name}</option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Firma Kodu</label>
                  <input 
                    type="text" 
                    value={formData.companyCode || ""}
                    onChange={(e) => setFormData({ ...formData, companyCode: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                    placeholder="Örn: FRM001"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Şube Kodu</label>
                  <input 
                    type="text" 
                    value={formData.branchCode || ""}
                    onChange={(e) => setFormData({ ...formData, branchCode: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                    placeholder="Örn: SB01"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Plaka *</label>
                  <input 
                    type="text" 
                    required 
                    value={formData.plate}
                    onChange={(e) => setFormData({ ...formData, plate: e.target.value.toUpperCase() })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Ruhsat No</label>
                  <input 
                    type="text" 
                    value={formData.ruhsatNo || ""}
                    onChange={(e) => setFormData({ ...formData, ruhsatNo: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Muayene Tarihi</label>
                  <input 
                    type="date" 
                    value={formData.inspectionDate || ""}
                    onChange={(e) => setFormData({ ...formData, inspectionDate: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Trafik Sigorta Tarihi</label>
                  <input 
                    type="date" 
                    value={formData.trafficInsuranceDate || ""}
                    onChange={(e) => setFormData({ ...formData, trafficInsuranceDate: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Kasko Tarihi</label>
                  <input 
                    type="date" 
                    value={formData.insuranceDate || ""}
                    onChange={(e) => setFormData({ ...formData, insuranceDate: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Marka *</label>
                  <input 
                    type="text" 
                    required
                    value={formData.brand || ""}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Model *</label>
                  <input 
                    type="text" 
                    required
                    value={formData.model || ""}
                    onChange={(e) => setFormData({ ...formData, model: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Yıl *</label>
                  <input 
                    type="number" 
                    required
                    value={formData.year || ""}
                    onChange={(e) => {
                      const val = e.target.value;
                      setFormData({ ...formData, year: val === "" ? undefined : parseInt(val) });
                    }}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wider">Durum</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-4 py-2 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-gray-900 dark:text-white"
                  >
                    <option value="Aktif">Aktif</option>
                    <option value="Pasif">Pasif</option>
                  </select>
                </div>
              </div>
              <div className="mt-8 flex items-center justify-end gap-3">
                <button 
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-6 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  İptal
                </button>
                <button 
                  type="submit"
                  disabled={isSaving}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
                >
                  {isSaving && <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
                  {editingVehicle ? "Güncelle" : "Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}