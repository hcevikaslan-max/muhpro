"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search, Filter, ExternalLink, Copy, CheckCircle, XCircle, Clock, Eye, Mail, FileText, Send, Download, Upload, Cpu, Loader2, MessageCircle, AlertCircle, Smartphone, Bell, BarChart3 } from "lucide-react";
import NewReconciliationModal from "@/components/NewReconciliationModal";
import ReconciliationWizard from "@/components/ReconciliationWizard";
import ReconciliationStats from "@/components/ReconciliationStats";
import ReconciliationDetailModal from "@/components/ReconciliationDetailModal";
import { formatCurrency } from "@/lib/utils";
import { generateReconciliationPDF } from "@/lib/pdf-utils";
import { downloadReconciliationTemplate, exportReconciliationsToExcel, parseReconciliationExcel } from "@/lib/excel-utils";
import toast from "react-hot-toast";

export default function ReconciliationsPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState("ALL");
  const [viewMode, setViewMode] = useState<"LIST" | "ANALYTICS">("LIST");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isWizardOpen, setIsWizardOpen] = useState(false);
  const [selectedRec, setSelectedRec] = useState<any>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [reconciliations, setReconciliations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [sendingEmailId, setSendingEmailId] = useState<string | null>(null);
  const [bulkSending, setBulkSending] = useState(false);
  const [bulkSendingWhatsapp, setBulkSendingWhatsapp] = useState(false);
  const [remindingAll, setRemindingAll] = useState(false);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    fetchReconciliations();
  }, [activeTab]);

  const fetchReconciliations = async () => {
    setLoading(true);
    try {
      const typeParam = activeTab === "ALL" ? "" : `&type=${activeTab}`;
      const res = await fetch(`/api/reconciliations?${typeParam}`);
      if (res.ok) {
        const data = await res.json();
        setReconciliations(data);
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const copyLink = (token: string) => {
    const url = `${window.location.origin}/portal/reconciliation/${token}`;
    navigator.clipboard.writeText(url);
    toast.success("Mutabakat linki kopyalandı");
  };

  const handleSendEmail = async (id: string) => {
    setSendingEmailId(id);
    try {
      const res = await fetch(`/api/reconciliations/${id}/send-email`, {
        method: "POST",
      });
      if (res.ok) {
        toast.success("E-posta başarıyla gönderildi");
        fetchReconciliations(); // Refresh to show updated status
      } else {
        const err = await res.json();
        toast.error(err.error || "E-posta gönderilemedi");
      }
    } catch (error) {
      toast.error("Bir hata oluştu");
    } finally {
      setSendingEmailId(null);
    }
  };

  const handleBulkSendEmail = async () => {
    const pendingEmails = reconciliations.filter(r => !r.emailSentAt && r.status === "PENDING");
    if (pendingEmails.length === 0) {
      toast.error("Gönderilecek yeni mutabakat bulunamadı");
      return;
    }

    if (!confirm(`${pendingEmails.length} adet firmaya mutabakat e-postası gönderilecektir. Onaylıyor musunuz?`)) return;

    setBulkSending(true);
    let successCount = 0;
    
    try {
      for (const rec of pendingEmails) {
        const res = await fetch(`/api/reconciliations/${rec.id}/send-email`, {
          method: "POST",
        });
        if (res.ok) successCount++;
      }
      toast.success(`${successCount} adet e-posta başarıyla gönderildi`);
      fetchReconciliations();
    } catch (error) {
      toast.error("İşlem sırasında bir hata oluştu");
    } finally {
      setBulkSending(false);
    }
  };

  const handleBulkSendWhatsapp = async () => {
    const pendingWhatsapp = reconciliations.filter(r => !r.whatsappSentAt && r.status === "PENDING");
    if (pendingWhatsapp.length === 0) {
      toast.error("Gönderilecek yeni mutabakat bulunamadı");
      return;
    }

    if (!confirm(`${pendingWhatsapp.length} adet firmaya WhatsApp mutabakatı gönderilecektir. Onaylıyor musunuz?`)) return;

    setBulkSendingWhatsapp(true);
    let successCount = 0;
    
    try {
      for (const rec of pendingWhatsapp) {
        const phone = rec.receiver?.phone || rec.phone;
        if (!phone) continue;

        const cleanPhone = phone.replace(/\D/g, '');
        if (!cleanPhone) continue;

        const message = `SAYIN YETKİLİ,\n\n${rec.period} dönemi için mutabakat mektubunuz hazırlanmıştır. Onaylamak veya itiraz etmek için lütfen aşağıdaki bağlantıya tıklayınız:\n\n🔗 ${window.location.origin}/portal/reconciliation/${rec.token}\n\nİyi çalışmalar dileriz.`;
        const encodedMsg = encodeURIComponent(message);
        const url = `https://wa.me/${cleanPhone}?text=${encodedMsg}`;
        
        window.open(url, '_blank');
        
        // Mark as sent in DB
        await fetch(`/api/reconciliations/${rec.id}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ whatsappSentAt: new Date().toISOString() })
        });

        successCount++;
        
        // WhatsApp API restriction: opening many tabs too fast might be blocked
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
      toast.success(`${successCount} adet WhatsApp penceresi açıldı`);
      fetchReconciliations();
    } catch (error) {
      toast.error("İşlem sırasında bir hata oluştu");
    } finally {
      setBulkSendingWhatsapp(false);
    }
  };

  const handleRemindAll = async () => {
    if (!confirm("Bekleyen ve son 3 gündür hatırlatma yapılmamış firmalara hatırlatma e-postası gönderilecektir. Onaylıyor musunuz?")) return;
    
    setRemindingAll(true);
    try {
        const res = await fetch("/api/reconciliations/remind-all", { method: "POST" });
        const data = await res.json();
        if (res.ok) {
            toast.success(data.message);
            fetchReconciliations();
        } else {
            toast.error(data.error || "İşlem başarısız");
        }
    } catch (e) {
        toast.error("Hata oluştu");
    } finally {
        setRemindingAll(false);
    }
  };

  const handleDownloadPDF = async (rec: any) => {
    try {
        toast.loading("PDF hazırlanıyor...", { id: "pdf-gen" });
        await generateReconciliationPDF(rec);
        toast.dismiss("pdf-gen");
        toast.success("PDF indirildi");
    } catch (e) {
        toast.dismiss("pdf-gen");
        toast.error("PDF oluşturulurken hata oluştu");
        console.error(e);
    }
  };

  const handleExportToExcel = () => {
    try {
      exportReconciliationsToExcel(reconciliations);
      toast.success("Mutabakatlar Excel dosyasına aktarıldı");
    } catch (error) {
      toast.error("Excel export sırasında hata oluştu");
      console.error(error);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      // Parse file on client side
      const jsonData = await parseReconciliationExcel(file);

      const res = await fetch('/api/reconciliations/import', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ data: jsonData }),
      });

      if (res.ok) {
        const result = await res.json();
        if (result.count > 0) {
            toast.success(`${result.count} mutabakat başarıyla yüklendi`);
            fetchReconciliations();
        } else {
            toast.error("Hiçbir mutabakat yüklenemedi");
        }
        
        if (result.errors && result.errors.length > 0) {
            // Show first few errors
            result.errors.slice(0, 3).forEach((err: string) => toast.error(err));
            if (result.errors.length > 3) {
                toast.error(`Ve ${result.errors.length - 3} hata daha...`);
            }
        }
      } else {
        const error = await res.json();
        toast.error(error.error || 'Yükleme sırasında hata oluştu');
      }
    } catch (error) {
      toast.error('Dosya işlenirken hata oluştu');
      console.error(error);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleWhatsAppShare = (rec: any) => {
    const url = `${window.location.origin}/portal/reconciliation/${rec.token}`;
    const text = `*SAYIN ${rec.receiver.name.toUpperCase()},*\n\n${rec.sender.name} şirketi ile ${rec.period} dönemi mutabakatınız için lütfen aşağıdaki bağlantıya tıklayınız:\n\n🔗 ${url}\n\nİyi çalışmalar dileriz.`;
    const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank');
  };

  const getStatusBadge = (rec: any) => {
    const { status, emailViewedAt, emailSentAt, whatsappViewedAt, whatsappSentAt, portalViewedAt } = rec;
    
    if (status === "APPROVED") return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400 text-xs font-black uppercase tracking-wider border border-emerald-100 dark:border-emerald-900/30">
        <CheckCircle size={14} /> Onaylandı
      </span>
    );
    
    if (status === "REJECTED") return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-900/20 text-rose-600 dark:text-rose-400 text-xs font-black uppercase tracking-wider border border-rose-100 dark:border-rose-900/30">
        <XCircle size={14} /> Reddedildi
      </span>
    );
    
    if (portalViewedAt || whatsappViewedAt || emailViewedAt) {
      return (
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-xs font-black uppercase tracking-wider border border-blue-100 dark:border-blue-900/30 w-fit">
            <Eye size={14} /> Okundu
          </span>
          <div className="flex gap-2 pl-1">
            {emailViewedAt && <Mail size={12} className="text-blue-400" title="E-posta Okundu" />}
            {whatsappViewedAt && <MessageCircle size={12} className="text-emerald-500" title="WhatsApp Okundu" />}
            {portalViewedAt && <ExternalLink size={12} className="text-purple-500" title="Portal Görüntülendi" />}
          </div>
        </div>
      );
    }
    
    if (emailSentAt || whatsappSentAt) {
      return (
        <div className="flex flex-col gap-1.5">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 text-xs font-black uppercase tracking-wider border border-indigo-100 dark:border-indigo-900/30 w-fit">
            <Send size={14} /> Gönderildi
          </span>
          <div className="flex gap-2 pl-1">
            {emailSentAt && <Mail size={12} className="text-indigo-400" title="E-posta Gönderildi" />}
            {whatsappSentAt && <MessageCircle size={12} className="text-emerald-400" title="WhatsApp Gönderildi" />}
          </div>
        </div>
      );
    }

    return (
      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs font-black uppercase tracking-wider border border-slate-100 dark:border-slate-800/50">
        <Clock size={14} /> Bekliyor
      </span>
    );
  };

  return (
    <div className="flex flex-col h-[calc(100vh-100px)] gap-4 overflow-hidden">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-6">
          <div>
            <h1 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Mutabakat Yönetimi</h1>
            <p className="text-xs font-medium text-slate-500">Tüm mutabakatlarınızı tek yerden yönetin.</p>
          </div>
          
          <div className="hidden md:flex items-center gap-1 bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl">
            <button
              onClick={() => setViewMode("LIST")}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === "LIST" 
                ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm" 
                : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <FileText size={14} />
              Mutabakat Listesi
            </button>
            <button
              onClick={() => setViewMode("ANALYTICS")}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                viewMode === "ANALYTICS" 
                ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm" 
                : "text-slate-500 hover:text-slate-700"
              }`}
            >
              <BarChart3 size={14} />
              Analiz & Raporlar
            </button>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsWizardOpen(true)}
            className="flex items-center gap-2 bg-slate-900 hover:bg-black text-white px-4 py-2 rounded-xl font-bold transition-all text-sm"
          >
            <Cpu size={16} />
            <span>Akıllı Karşılaştırma</span>
          </button>
          <button 
            onClick={() => router.push('/reconciliations/new')}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl font-bold transition-all text-sm"
          >
            <Plus size={16} />
            <span>Yeni Mutabakat</span>
          </button>
        </div>
      </div>

      {/* Mobile View Switcher */}
      <div className="md:hidden flex items-center gap-1 bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl w-full">
        <button
          onClick={() => setViewMode("LIST")}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            viewMode === "LIST" 
            ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm" 
            : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <FileText size={14} />
          Liste
        </button>
        <button
          onClick={() => setViewMode("ANALYTICS")}
          className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
            viewMode === "ANALYTICS" 
            ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm" 
            : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <BarChart3 size={14} />
          Analiz
        </button>
      </div>

      <div className="flex flex-1 gap-6 overflow-hidden">
        {viewMode === "LIST" ? (
          <>
            {/* Main Content Area */}
            <div className="flex-1 flex flex-col gap-4 min-w-0">
              {/* Tabs & Actions */}
              <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm shrink-0">
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800/50 p-1 rounded-xl w-fit">
                  {["ALL", "BA", "BS", "CARI"].map((tab) => (
                      <button
                          key={tab}
                          onClick={() => setActiveTab(tab)}
                          className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${
                              activeTab === tab 
                              ? "bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm" 
                              : "text-slate-500 hover:text-slate-700"
                          }`}
                      >
                          {tab === "ALL" ? "Tümü" : tab}
                      </button>
                  ))}
                </div>
                
                <div className="flex flex-wrap items-center gap-2">
                  <button 
                    onClick={handleExportToExcel}
                    disabled={reconciliations.length === 0}
                    className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-bold"
                  >
                    <Download size={14} />
                    Excel
                  </button>
                  <label className="flex items-center gap-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-600 px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer">
                    <Upload size={14} />
                    Yükle
                    <input type="file" accept=".xlsx,.xls" onChange={handleFileUpload} className="hidden" disabled={uploading} />
                  </label>
                  <div className="w-px h-6 bg-slate-200 dark:bg-slate-800 mx-1" />
                  <button 
                    onClick={handleBulkSendEmail}
                    disabled={bulkSending || reconciliations.filter(r => !r.emailSentAt && r.status === "PENDING").length === 0}
                    className="flex items-center gap-1.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50"
                  >
                    {bulkSending ? <Loader2 className="animate-spin" size={14} /> : <Mail size={14} />}
                    Toplu Mail
                  </button>
                  <button 
                    onClick={handleBulkSendWhatsapp}
                    disabled={bulkSendingWhatsapp || reconciliations.filter(r => !r.whatsappSentAt && r.status === "PENDING").length === 0}
                    className="flex items-center gap-1.5 bg-emerald-50 dark:bg-emerald-900/20 text-emerald-600 px-3 py-1.5 rounded-lg text-xs font-bold disabled:opacity-50"
                  >
                    {bulkSendingWhatsapp ? <Loader2 className="animate-spin" size={14} /> : <MessageCircle size={14} />}
                    Toplu WhatsApp
                  </button>
                </div>
              </div>

              {/* List */}
              <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm flex flex-col min-h-0">
                {loading ? (
                    <div className="flex-1 flex items-center justify-center text-slate-500">
                      <div className="flex flex-col items-center gap-2">
                        <Loader2 className="animate-spin text-blue-500" size={32} />
                        <span className="text-sm font-medium">Yükleniyor...</span>
                      </div>
                    </div>
                ) : reconciliations.length === 0 ? (
                    <div className="flex-1 flex items-center justify-center text-slate-500 text-sm font-medium">
                        Bu kategoride mutabakat bulunamadı.
                    </div>
                ) : (
                    <div className="flex-1 overflow-auto">
                        <table className="w-full text-left text-[13px]">
                            <thead className="bg-slate-50/80 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 sticky top-0 z-10 backdrop-blur-sm">
                                <tr>
                                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-500 text-[10px]">Şirket Bilgileri</th>
                                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-500 text-[10px]">Tür & Dönem</th>
                                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-500 text-[10px]">Mutabakat Tutarı</th>
                                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-500 text-[10px]">Güncel Durum</th>
                                    <th className="px-6 py-4 font-bold uppercase tracking-wider text-slate-500 text-[10px] text-right">İşlemler</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                {reconciliations.map((rec) => (
                                    <tr key={rec.id} className="group hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-all duration-200">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-slate-100 to-slate-200 dark:from-slate-800 dark:to-slate-700 flex items-center justify-center text-slate-500 font-bold text-sm">
                                                    {rec.receiver.name.charAt(0)}
                                                </div>
                                                <div className="min-w-0">
                                                    <div className="font-bold text-slate-900 dark:text-white truncate max-w-[200px]">{rec.receiver.name}</div>
                                                    <div className="text-[11px] font-medium text-slate-400">{rec.receiver.taxNumber}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 text-[10px] font-bold">
                                                {rec.type}
                                            </div>
                                            <div className="text-[11px] font-medium text-slate-400 mt-0.5">{rec.period}</div>
                                        </td>
                                        <td className="px-6 py-4 font-mono font-bold text-slate-900 dark:text-white">
                                            {formatCurrency(rec.amount, rec.currency)}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1">
                                                {getStatusBadge(rec)}
                                                {rec.respondedAt && !rec.viewedByAdminAt && (
                                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-orange-50 dark:bg-orange-900/20 text-orange-600 dark:text-orange-400 text-[10px] font-black uppercase tracking-wider w-fit mt-1 border border-orange-100 dark:border-orange-900/30">
                                                        <AlertCircle size={10} /> Yeni Yanıt
                                                    </span>
                                                )}
                                                {rec.respondedAt && (
                                                    <div className="text-[10px] font-bold text-slate-400 mt-1">
                                                        {new Date(rec.respondedAt).toLocaleDateString("tr-TR")}
                                                    </div>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-all translate-x-2 group-hover:translate-x-0">
                                                <button 
                                                  onClick={() => { setSelectedRec(rec); setIsDetailModalOpen(true); }}
                                                  className="p-1.5 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                                                  title="Detaylar"
                                                >
                                                    <Eye size={16} />
                                                </button>
                                                <button 
                                                  onClick={() => handleDownloadPDF(rec)}
                                                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-all"
                                                  title="PDF İndir"
                                                >
                                                    <Download size={16} />
                                                </button>
                                                <button 
                                                  onClick={() => handleSendEmail(rec.id)}
                                                  disabled={sendingEmailId === rec.id}
                                                  className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-all"
                                                  title="E-posta Gönder"
                                                >
                                                    {sendingEmailId === rec.id ? <Loader2 size={16} className="animate-spin" /> : <Mail size={16} />}
                                                </button>
                                                <button 
                                                  onClick={() => handleWhatsAppShare(rec)}
                                                  className="p-1.5 text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-all"
                                                  title="WhatsApp Paylaş"
                                                >
                                                    <MessageCircle size={16} />
                                                </button>
                                                <button 
                                                  onClick={() => copyLink(rec.token)}
                                                  className="p-1.5 text-slate-400 hover:text-slate-600 hover:bg-slate-100 rounded-lg transition-all"
                                                  title="Linki Kopyala"
                                                >
                                                    <Copy size={16} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
              </div>
            </div>

            {/* Sidebar Analytics */}
            <div className="w-[320px] shrink-0 hidden lg:flex flex-col gap-4 overflow-auto">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
                <h3 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider mb-6 flex items-center gap-2">
                  <div className="w-1.5 h-4 bg-blue-600 rounded-full" />
                  Özet Analiz
                </h3>
                <ReconciliationStats reconciliations={reconciliations} variant="sidebar" />
              </div>
              
              <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-2xl p-6 text-white shadow-lg shadow-indigo-500/20 relative overflow-hidden group">
                <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
                <h4 className="text-lg font-black mb-2 relative z-10">Hatırlatma Yap</h4>
                <p className="text-indigo-100 text-xs font-medium mb-6 relative z-10 opacity-80 leading-relaxed">
                  Cevaplanmamış mutabakatlar için toplu hatırlatma e-postası gönderebilirsiniz.
                </p>
                <button 
                  onClick={handleRemindAll}
                  disabled={remindingAll}
                  className="w-full bg-white/20 hover:bg-white/30 backdrop-blur-md text-white py-2.5 rounded-xl font-bold text-sm transition-all flex items-center justify-center gap-2 border border-white/20 active:scale-95"
                >
                  {remindingAll ? <Loader2 className="animate-spin" size={16} /> : <Bell size={16} />}
                  Şimdi Hatırlat
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 overflow-auto bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
            <ReconciliationStats reconciliations={reconciliations} variant="full" />
          </div>
        )}
      </div>

      <NewReconciliationModal 
        isOpen={isModalOpen} 
        onClose={() => setIsModalOpen(false)} 
        onSuccess={fetchReconciliations}
      />

      <ReconciliationWizard
        isOpen={isWizardOpen}
        onClose={() => setIsWizardOpen(false)}
      />

      <ReconciliationDetailModal
        isOpen={isDetailModalOpen}
        onClose={() => {
          setIsDetailModalOpen(false);
          setSelectedRec(null);
        }}
        reconciliation={selectedRec}
        onUpdate={fetchReconciliations}
      />
    </div>
  );
}
