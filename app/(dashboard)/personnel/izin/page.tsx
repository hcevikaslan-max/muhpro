"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  Calendar, 
  Plus, 
  Search, 
  FileText, 
  Filter,
  Download,
  MoreVertical,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  X,
  Loader2,
  Save,
  Trash2,
  Edit2,
  FileDown
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "react-hot-toast";
import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";

interface Template {
  id: string;
  name: string;
  content: string;
  description: string | null;
}

interface Personnel {
  id: string;
  name: string;
  tcNo: string | null;
  company?: {
    name: string;
    companyCode: string | null;
  };
}

interface AnnualLeave {
  id: string;
  personnelId: string;
  personnelName: string;
  tcNo: string | null;
  personnelAddress: string;
  personnelPhone: string;
  branchAddress: string;
  startDate: string;
  endDate: string;
  days: number;
  type: string;
  status: "Pending" | "Approved" | "Rejected";
  description?: string;
}

export default function AnnualLeavePage() {
  const { data: session } = useSession();
  const activeCompanyId = session?.user?.activeCompanyId;
  
  const [view, setView] = useState<"list" | "create">("list");
  const [searchTerm, setSearchTerm] = useState("");
  const [leaves, setLeaves] = useState<AnnualLeave[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [personnelList, setPersonnelList] = useState<Personnel[]>([]);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [editingLeave, setEditingLeave] = useState<AnnualLeave | null>(null);
  
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [selectedLeaveForTemplate, setSelectedLeaveForTemplate] = useState<AnnualLeave | null>(null);

  const [formData, setFormData] = useState({
    personnelId: "",
    startDate: "",
    endDate: "",
    days: "",
    type: "Yıllık İzin",
    description: "",
    status: "Pending" as "Pending" | "Approved" | "Rejected"
  });

  useEffect(() => {
    fetchLeaves();
    fetchTemplates();
    fetchPersonnel();
    fetchCompanyInfo();
  }, [activeCompanyId]);

  const fetchLeaves = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/personnel/leaves");
      if (res.ok) {
        const data = await res.json();
        setLeaves(data);
      }
    } catch (err) {
      console.error("Failed to fetch leaves:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await fetch("/api/personnel/leaves/templates");
      if (res.ok) {
        const data = await res.json();
        setTemplates(data);
      }
    } catch (err) {
      console.error("Failed to fetch templates:", err);
    }
  };

  const fetchPersonnel = async () => {
    try {
      const res = await fetch("/api/personnel");
      if (res.ok) {
        const data = await res.json();
        setPersonnelList(data);
      }
    } catch (err) {
      console.error("Failed to fetch personnel:", err);
    }
  };

  const fetchCompanyInfo = async () => {
    try {
      const res = await fetch("/api/companies/active");
      if (res.ok) {
        const data = await res.json();
        setCompanyInfo(data);
      }
    } catch (err) {
      console.error("Failed to fetch company info:", err);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.personnelId || !formData.startDate || !formData.endDate || !formData.days) {
      toast.error("Lütfen gerekli alanları doldurun.");
      return;
    }

    setIsSaving(true);
    try {
      const url = editingLeave ? `/api/personnel/leaves/${editingLeave.id}` : "/api/personnel/leaves";
      const method = editingLeave ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        toast.success(editingLeave ? "İzin kaydı güncellendi." : "İzin kaydı oluşturuldu.");
        fetchLeaves();
        setView("list");
        resetForm();
      } else {
        const data = await res.json();
        toast.error(data.error || "Bir hata oluştu.");
      }
    } catch (err) {
      toast.error("Bağlantı hatası.");
    } finally {
      setIsSaving(false);
    }
  };

  const resetForm = () => {
    setFormData({
      personnelId: "",
      startDate: "",
      endDate: "",
      days: "",
      type: "Yıllık İzin",
      description: "",
      status: "Pending"
    });
    setEditingLeave(null);
  };

  const handleEdit = (leave: AnnualLeave) => {
    setEditingLeave(leave);
    setFormData({
      personnelId: leave.personnelId,
      startDate: leave.startDate,
      endDate: leave.endDate,
      days: leave.days.toString(),
      type: leave.type,
      description: leave.description || "",
      status: leave.status
    });
    setView("create");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu izin kaydını silmek istediğinize emin misiniz?")) return;

    setIsDeleting(id);
    try {
      const res = await fetch(`/api/personnel/leaves/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        toast.success("İzin kaydı silindi.");
        fetchLeaves();
      } else {
        const data = await res.json();
        toast.error(data.error || "Silme işlemi başarısız.");
      }
    } catch (err) {
      toast.error("Bağlantı hatası.");
    } finally {
      setIsDeleting(null);
    }
  };

  const handleStatusUpdate = async (id: string, newStatus: "Approved" | "Rejected" | "Pending") => {
    try {
      const res = await fetch(`/api/personnel/leaves/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.ok) {
        toast.success(`Durum güncellendi: ${getStatusLabel(newStatus)}`);
        fetchLeaves();
      } else {
        const data = await res.json();
        toast.error(data.error || "Güncelleme başarısız.");
      }
    } catch (err) {
      toast.error("Bağlantı hatası.");
    }
  };

  const handleDownloadClick = (leave: AnnualLeave) => {
    setSelectedLeaveForTemplate(leave);
    setShowTemplateSelector(true);
  };

  const handleTemplateSelect = (template: Template) => {
    if (selectedLeaveForTemplate) {
      generateWordWithTemplate(template, selectedLeaveForTemplate);
    }
    setShowTemplateSelector(false);
    setSelectedLeaveForTemplate(null);
  };

  const generateWordWithTemplate = async (template: Template, leave: AnnualLeave) => {
    try {
      // Check if it's a docx (base64) or HTML
      const isDocx = template.content.startsWith("data:application/vnd.openxmlformats-officedocument.wordprocessingml.document;base64,");
      
      if (isDocx) {
        const base64Content = template.content.split(",")[1];
        const binaryString = window.atob(base64Content);
        const len = binaryString.length;
        const bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }

        const zip = new PizZip(bytes);
        const doc = new Docxtemplater(zip, {
          paragraphLoop: true,
          linebreaks: true,
          delimiters: {
            start: "[",
            end: "]",
          },
        });

        const data = {
          personnel_name: leave.personnelName,
          personnel_tc: leave.tcNo || "",
          personnel_address: leave.personnelAddress,
          personnel_phone: leave.personnelPhone,
          branch_address: leave.branchAddress,
          company_name: companyInfo?.name || "",
          company_tax_no: companyInfo?.taxNumber || "",
          company_address: companyInfo?.address || "",
          leave_start_date: new Date(leave.startDate).toLocaleDateString("tr-TR"),
          leave_end_date: new Date(leave.endDate).toLocaleDateString("tr-TR"),
          leave_days: leave.days,
          leave_type: leave.type,
          leave_description: leave.description || "",
          today_date: new Date().toLocaleDateString("tr-TR"),
          
          // Turkish keys for consistency with settings guide
          IZIN_BASLANGIC: new Date(leave.startDate).toLocaleDateString("tr-TR"),
          IZIN_BITIS: new Date(leave.endDate).toLocaleDateString("tr-TR"),
          IZIN_DONUS: new Date(leave.endDate).toLocaleDateString("tr-TR"),
          IZIN_GUN: leave.days.toString(),
          YIL: new Date(leave.startDate).getFullYear().toString(),
          YOL_IZNI: "0",
          PERSONEL_ADI: leave.personnelName,
          PERSONEL_TC: leave.tcNo || "",
          FIRMA_ADI: companyInfo?.name || "",
        };

        // Support uppercase versions
        const templateData: any = { ...data };
        Object.keys(data).forEach(key => {
          templateData[key.toUpperCase()] = (data as any)[key];
        });

        doc.render(templateData);
        const out = doc.getZip().generate({
          type: "blob",
          mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
        });

        const fileName = `${template.name}_${leave.personnelName}.docx`;
        const url = window.URL.createObjectURL(out);
        const link = document.createElement("a");
        link.href = url;
        link.download = fileName;
        link.click();
        window.URL.revokeObjectURL(url);
        
        toast.success("Belge başarıyla oluşturuldu.");
      } else {
        // Handle HTML template
        let html = template.content;
        const data = {
          "[PERSONEL ADI]": leave.personnelName,
          "[PERSONEL TC]": leave.tcNo || "",
          "[PERSONEL_ADRESI]": leave.personnelAddress,
          "[PERSONEL_TELEFON]": leave.personnelPhone,
          "[SUBE_ADRESI]": leave.branchAddress,
          "[PERSONNEL_ADDRESS]": leave.personnelAddress,
          "[PERSONNEL_PHONE]": leave.personnelPhone,
          "[BRANCH_ADDRESS]": leave.branchAddress,
          "[FİRMA ADI]": companyInfo?.name || "",
          "[IZIN_BASLANGIC]": new Date(leave.startDate).toLocaleDateString("tr-TR"),
          "[IZIN_BITIS]": new Date(leave.endDate).toLocaleDateString("tr-TR"),
          "[IZIN_DONUS]": new Date(leave.endDate).toLocaleDateString("tr-TR"), // Usually same as end date for basic forms
          "[IZIN_GUN]": leave.days.toString(),
          "[BUGUNUN_TARIHI]": new Date().toLocaleDateString("tr-TR"),
          "[YIL]": new Date(leave.startDate).getFullYear().toString(),
          "[YOL_IZNI]": "0", // Default to 0
        };

        Object.entries(data).forEach(([key, value]) => {
          html = html.replaceAll(key, value);
        });

        const printWindow = window.open("", "_blank");
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head>
                <title>${template.name}</title>
                <style>
                  @media print {
                    body { padding: 0; }
                    .no-print { display: none; }
                  }
                  body { font-family: Arial, sans-serif; padding: 40px; }
                  .header { margin-bottom: 30px; }
                  .logo { max-height: 60px; }
                </style>
              </head>
              <body>
                <div class="no-print" style="margin-bottom: 20px; text-align: right;">
                  <button onclick="window.print()" style="padding: 10px 20px; background: #2563eb; color: white; border: none; border-radius: 6px; cursor: pointer;">Yazdır</button>
                </div>
                ${companyInfo?.stampUrl ? `<div class="header"><img src="${companyInfo.stampUrl}" class="logo" alt="Logo" /></div>` : ''}
                ${html}
              </body>
            </html>
          `);
          printWindow.document.close();
        }
      }
    } catch (error) {
      console.error("Template generation error:", error);
      toast.error("Belge oluşturulurken bir hata oluştu.");
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "Approved": return "bg-green-100 text-green-600 dark:bg-green-900/30";
      case "Pending": return "bg-amber-100 text-amber-600 dark:bg-amber-900/30";
      case "Rejected": return "bg-red-100 text-red-600 dark:bg-red-900/30";
      default: return "bg-slate-100 text-slate-600";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "Approved": return "Onaylandı";
      case "Pending": return "Beklemede";
      case "Rejected": return "Reddedildi";
      default: return status;
    }
  };

  const filteredLeaves = leaves.filter(leave => 
    leave.personnelName.toLowerCase().includes(searchTerm.toLowerCase()) ||
    leave.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-8 p-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Yıllık İzin Yönetimi</h1>
          <p className="text-slate-500 dark:text-slate-400">Personel izin taleplerini ve takvimini yönetin.</p>
        </div>
        <div className="flex items-center gap-3">
          {view === "list" ? (
            <button 
              onClick={() => setView("create")}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all shadow-lg shadow-blue-500/20"
            >
              <Plus size={20} />
              Yeni İzin Talebi
            </button>
          ) : (
            <button 
              onClick={() => setView("list")}
              className="flex items-center gap-2 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 rounded-xl font-medium transition-all"
            >
              <X size={20} />
              Vazgeç
            </button>
          )}
        </div>
      </div>

      {view === "list" ? (
        <>
          {/* Stats Cards */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <div className="flex items-center gap-3 mb-4 text-blue-600">
                <Calendar size={20} />
                <h3 className="font-bold text-xs uppercase tracking-wider">Toplam İzin (Bu Yıl)</h3>
              </div>
              <div className="text-2xl font-bold text-slate-900 dark:text-white">
                {leaves.filter(l => new Date(l.startDate).getFullYear() === new Date().getFullYear()).reduce((acc, curr) => acc + curr.days, 0)} Gün
              </div>
            </div>
            {/* Add more stats if needed */}
          </div>

          {/* Search & Filter */}
          <div className="flex flex-col md:flex-row md:items-center gap-4 bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input 
                type="text"
                placeholder="Personel ismi veya izin türü ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>
            <button className="flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-400 transition-all">
              <Filter size={18} />
              Filtrele
            </button>
          </div>

          {/* Table */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-4">Personel</th>
                    <th className="px-6 py-4">Başlangıç</th>
                    <th className="px-6 py-4">Bitiş</th>
                    <th className="px-6 py-4">Gün</th>
                    <th className="px-6 py-4">Tür</th>
                    <th className="px-6 py-4">Durum</th>
                    <th className="px-6 py-4 text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {loading ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-500">Yükleniyor...</td>
                    </tr>
                  ) : filteredLeaves.length === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-12 text-center text-slate-500">Kayıt bulunamadı.</td>
                    </tr>
                  ) : (
                    filteredLeaves.map((leave) => (
                      <tr key={leave.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                        <td className="px-6 py-4">
                          <div className="font-medium text-slate-900 dark:text-white">{leave.personnelName}</div>
                          <div className="text-xs text-slate-500">{leave.tcNo || "TC No Belirtilmemiş"}</div>
                        </td>
                        <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                          {new Date(leave.startDate).toLocaleDateString("tr-TR")}
                        </td>
                        <td className="px-6 py-4 text-slate-600 dark:text-slate-400">
                          {new Date(leave.endDate).toLocaleDateString("tr-TR")}
                        </td>
                        <td className="px-6 py-4 font-bold text-slate-900 dark:text-white">{leave.days}</td>
                        <td className="px-6 py-4">
                          <span className="px-3 py-1 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-full text-xs font-medium">
                            {leave.type}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className={cn("px-3 py-1 rounded-full text-xs font-medium", getStatusColor(leave.status))}>
                            {getStatusLabel(leave.status)}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex items-center justify-end gap-2">
                            {leave.status === "Pending" && (
                              <>
                                <button 
                                  onClick={() => handleStatusUpdate(leave.id, "Approved")}
                                  className="p-2 text-green-600 hover:bg-green-50 dark:hover:bg-green-900/20 rounded-lg transition-all"
                                  title="Onayla"
                                >
                                  <CheckCircle2 size={18} />
                                </button>
                                <button 
                                  onClick={() => handleStatusUpdate(leave.id, "Rejected")}
                                  className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                                  title="Reddet"
                                >
                                  <XCircle size={18} />
                                </button>
                              </>
                            )}
                            <button 
                              onClick={() => handleDownloadClick(leave)}
                              className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all"
                              title="Belge Oluştur"
                            >
                              <FileDown size={18} />
                            </button>
                            <button 
                              onClick={() => handleEdit(leave)}
                              className="p-2 text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-900/20 rounded-lg transition-all"
                              title="Düzenle"
                            >
                              <Edit2 size={18} />
                            </button>
                            <button 
                              onClick={() => handleDelete(leave.id)}
                              disabled={isDeleting === leave.id}
                              className="p-2 text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all disabled:opacity-50"
                              title="Sil"
                            >
                              {isDeleting === leave.id ? <Loader2 size={18} className="animate-spin" /> : <Trash2 size={18} />}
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
        </>
      ) : (
        /* Create/Edit Form */
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden max-w-2xl mx-auto w-full">
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingLeave ? "İzin Talebini Düzenle" : "Yeni İzin Talebi"}
              </h2>
              <p className="text-sm text-slate-500">
                {editingLeave ? "Mevcut izin kaydını güncelleyin." : "Personel için yeni bir izin kaydı oluşturun."}
              </p>
            </div>
            <button 
              onClick={() => {
                setView("list");
                resetForm();
              }}
              className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg"
            >
              <X size={20} />
            </button>
          </div>
          
          <form onSubmit={handleSave} className="p-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2 md:col-span-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Personel *</label>
                <select 
                  required
                  value={formData.personnelId}
                  onChange={(e) => setFormData({...formData, personnelId: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="">Personel Seçin...</option>
                  {personnelList.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.tcNo || "TC No Yok"}) {p.company?.name ? `- ${p.company.name}` : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Başlangıç Tarihi *</label>
                <input 
                  required
                  type="date"
                  value={formData.startDate}
                  onChange={e => setFormData({...formData, startDate: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Bitiş Tarihi *</label>
                <input 
                  required
                  type="date"
                  value={formData.endDate}
                  onChange={e => setFormData({...formData, endDate: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Toplam Gün *</label>
                <input 
                  required
                  type="number"
                  placeholder="0"
                  value={formData.days}
                  onChange={e => setFormData({...formData, days: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">İzin Türü</label>
                <select 
                  value={formData.type}
                  onChange={e => setFormData({...formData, type: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="Yıllık İzin">Yıllık İzin</option>
                  <option value="Mazeret İzni">Mazeret İzni</option>
                  <option value="Hastalık İzni">Hastalık İzni</option>
                  <option value="Ücretsiz İzin">Ücretsiz İzin</option>
                </select>
              </div>

              {editingLeave && (
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Durum</label>
                  <select 
                    value={formData.status}
                    onChange={e => setFormData({...formData, status: e.target.value as any})}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="Pending">Beklemede</option>
                    <option value="Approved">Onaylandı</option>
                    <option value="Rejected">Reddedildi</option>
                  </select>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <label className="text-xs font-bold text-slate-500 uppercase">Açıklama</label>
              <textarea 
                rows={3}
                value={formData.description}
                onChange={e => setFormData({...formData, description: e.target.value})}
                className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                placeholder="İzin detayları..."
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100 dark:border-slate-800">
              <button 
                type="button"
                onClick={() => {
                  setView("list");
                  resetForm();
                }}
                className="px-6 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-300 rounded-xl font-medium transition-all"
              >
                İptal
              </button>
              <button 
                type="submit"
                disabled={isSaving}
                className="flex items-center gap-2 px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSaving ? (
                  <>
                    <Loader2 size={20} className="animate-spin" />
                    <span>Kaydediliyor...</span>
                  </>
                ) : (
                  <>
                    <Save size={20} />
                    <span>{editingLeave ? "Güncelle" : "Kaydet"}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Template Selector Modal */}
      {showTemplateSelector && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">Şablon Seçin</h3>
                <p className="text-xs text-slate-500">Kullanılacak belge formatını seçin.</p>
              </div>
              <button 
                onClick={() => setShowTemplateSelector(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-4 space-y-2">
              {templates.length === 0 ? (
                <div className="text-center py-8 text-slate-500 text-sm">
                  Şablon bulunamadı.
                </div>
              ) : (
                templates.map(template => (
                  <button
                    key={template.id}
                    onClick={() => handleTemplateSelect(template)}
                    className="w-full flex items-start gap-3 p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 rounded-xl border border-transparent hover:border-blue-200 dark:hover:border-blue-900 transition-all text-left"
                  >
                    <div className="w-10 h-10 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center flex-shrink-0">
                      <FileText className="text-blue-600 dark:text-blue-400" size={20} />
                    </div>
                    <div>
                      <div className="font-bold text-slate-900 dark:text-white text-sm">{template.name}</div>
                      <div className="text-xs text-slate-500 mt-0.5">{template.description || "Açıklama yok"}</div>
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
