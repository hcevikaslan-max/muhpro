"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  Scale, 
  Plus, 
  Search, 
  Filter,
  Download,
  MoreVertical,
  CheckCircle2,
  Clock,
  AlertCircle,
  FileText,
  ChevronLeft,
  Building2,
  User,
  Save,
  Loader2,
  Trash2,
  FileDown,
  X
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
  salary: number | null;
}

interface SalaryAttachment {
  id: string;
  personnelId: string;
  personnel: {
    name: string;
    tcNo: string | null;
    salary: number | null;
  };
  executionFileNo: string;
  executionOffice: string | null;
  creditorName: string;
  totalAmount: number;
  monthlyAmount: number;
  remainingAmount: number;
  status: string;
  executionQueue?: { office: string; fileNo: string; amount: string }[];
  payments: { id: string; amount: number; paymentDate: string; description: string | null }[];
  interests: { id: string; amount: number; interestDate: string; description: string | null }[];
  createdAt: string;
}

export default function SalaryAttachmentPage() {
  const { data: session } = useSession();
  const activeCompanyId = session?.user?.activeCompanyId;
  const [view, setView] = useState<"list" | "create">("list");
  const [searchTerm, setSearchTerm] = useState("");
  const [attachments, setAttachments] = useState<SalaryAttachment[]>([]);
  const [templates, setTemplates] = useState<Template[]>([]);
  const [personnelList, setPersonnelList] = useState<Personnel[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState<string | null>(null);
  const [executionOffices, setExecutionOffices] = useState<string[]>([]);
  
  const [selectedTemplate, setSelectedTemplate] = useState<Template | null>(null);
  const [selectedPersonnel, setSelectedPersonnel] = useState<Personnel | null>(null);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [showTemplateSelector, setShowTemplateSelector] = useState(false);
  const [selectedAttachmentForTemplate, setSelectedAttachmentForTemplate] = useState<SalaryAttachment | null>(null);

  const [showTransactionModal, setShowTransactionModal] = useState(false);
  const [selectedAttachmentForTransaction, setSelectedAttachmentForTransaction] = useState<SalaryAttachment | null>(null);
  const [transactionData, setTransactionData] = useState({
    type: "PAYMENT" as "PAYMENT" | "INTEREST",
    amount: "",
    date: new Date().toISOString().split('T')[0],
    description: ""
  });

  const [formData, setFormData] = useState({
    personnelId: "",
    executionFileNo: "",
    executionOffice: "",
    creditorName: "",
    totalAmount: "",
    notes: "",
    status: "ACTIVE",
    executionQueue: Array(10).fill({ office: "", fileNo: "", amount: "" })
  });

  useEffect(() => {
    fetchAttachments();
    fetchTemplates();
    fetchPersonnel();
    fetchCompanyInfo();
  }, [activeCompanyId]);

  const fetchAttachments = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/personnel/salary-attachments");
      if (res.ok) {
        const data = await res.json();
        setAttachments(data);
        
        // Extract unique execution offices
        const offices = Array.from(new Set(data.map((a: SalaryAttachment) => a.executionOffice).filter(Boolean))) as string[];
        setExecutionOffices(offices.sort());
      }
    } catch (err) {
      console.error("Failed to fetch attachments:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchTemplates = async () => {
    try {
      const res = await fetch("/api/personnel/salary-attachments/templates");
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

  const handlePersonnelChange = (id: string) => {
    const p = personnelList.find(x => x.id === id);
    setSelectedPersonnel(p || null);
    setFormData(prev => ({ ...prev, personnelId: id }));
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.personnelId || !formData.executionFileNo) {
      toast.error("Lütfen gerekli alanları doldurun.");
      return;
    }

    setIsSaving(true);
    try {
      // Filter out empty queue items
      const cleanedQueue = formData.executionQueue.filter(item => 
        item.office.trim() !== "" || 
        item.fileNo.trim() !== "" || 
        item.amount.trim() !== ""
      );

      const payload = {
        ...formData,
        executionQueue: cleanedQueue
      };

      const res = await fetch("/api/personnel/salary-attachments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success("Maaş haczi kaydı oluşturuldu.");
        fetchAttachments();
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
      executionFileNo: "",
      executionOffice: "",
      creditorName: "",
      totalAmount: "",
      notes: "",
      status: "ACTIVE",
      executionQueue: Array(10).fill({ office: "", fileNo: "", amount: "" })
    });
    setSelectedPersonnel(null);
    setSelectedTemplate(null);
    setSelectedAttachmentForTemplate(null);
  };

  const handleTransaction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedAttachmentForTransaction || !transactionData.amount || !transactionData.date) {
      toast.error("Lütfen gerekli alanları doldurun.");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch(`/api/personnel/salary-attachments/${selectedAttachmentForTransaction.id}/transactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(transactionData),
      });

      if (res.ok) {
        toast.success(transactionData.type === "PAYMENT" ? "Ödeme kaydedildi." : "Faiz tahakkuku eklendi.");
        fetchAttachments();
        setShowTransactionModal(false);
        setTransactionData({
          type: "PAYMENT",
          amount: "",
          date: new Date().toISOString().split('T')[0],
          description: ""
        });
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

  const handleDownloadClick = (attachment: SalaryAttachment) => {
    setSelectedAttachmentForTemplate(attachment);
    setShowTemplateSelector(true);
  };

  const handleTemplateSelect = (template: Template) => {
    // We need to pass the attachment to generateWord because selectedTemplate state update is async
    // and might not be available immediately inside generateWord if called right after
    generateWordWithTemplate(template, selectedAttachmentForTemplate || undefined);
    setShowTemplateSelector(false);
    setSelectedAttachmentForTemplate(null);
  };

  const generateWordWithTemplate = async (template: Template, attachment?: SalaryAttachment) => {
    try {
      // Prepare data for template
      // Filter valid queue items first to calculate rank correctly
      const rawQueue = attachment ? (attachment.executionQueue || []) : (formData.executionQueue || []);
      const validQueueItems = rawQueue.filter(item => item.office || item.fileNo || item.amount);
      const queueRank = validQueueItems.length + 1;

      const data = {
        personnel_name: attachment ? attachment.personnel.name : (selectedPersonnel?.name || ""),
        personnel_tc: attachment ? attachment.personnel.tcNo : (selectedPersonnel?.tcNo || ""),
        personnel_salary: (attachment ? attachment.personnel.salary : (selectedPersonnel?.salary || 0))?.toLocaleString("tr-TR") + " TL",
        company_name: companyInfo?.name || "",
        company_tax_no: companyInfo?.taxNumber || "",
        company_address: companyInfo?.address || "",
        execution_no: attachment ? attachment.executionFileNo : formData.executionFileNo,
        execution_office: attachment ? attachment.executionOffice : formData.executionOffice,
        creditor_name: attachment ? attachment.creditorName : formData.creditorName,
        total_amount: (attachment ? attachment.totalAmount : parseFloat(formData.totalAmount || "0")).toLocaleString("tr-TR") + " TL",
        remaining_amount: (attachment ? attachment.remainingAmount : parseFloat(formData.totalAmount || "0")).toLocaleString("tr-TR") + " TL",
        today_date: new Date().toLocaleDateString("tr-TR"),
        siralama: queueRank.toString(), // Add rank (queue length + 1)
        queue_rank: queueRank.toString(),
        // Add structured queue for loops in docx
        queue: validQueueItems.map((item, index) => ({
          no: index + 1,
          office: item.office || "",
          file_no: item.fileNo || "",
          amount: item.amount ? (item.amount + " TL") : ""
        }))
      };

      // Add flattened queue items to data for legacy support or simple placeholders
      for (let i = 0; i < 10; i++) {
        const item = rawQueue[i] || { office: "", fileNo: "", amount: "" };
        (data as any)[`queue_${i+1}_no`] = (i + 1).toString();
        (data as any)[`queue_${i+1}_office`] = item.office || "";
        (data as any)[`queue_${i+1}_file_no`] = item.fileNo || "";
        (data as any)[`queue_${i+1}_amount`] = item.amount ? (item.amount + " TL") : "";
      }

      // Check if content is HTML (starts with < or contains HTML tags)
      const isHtml = template.content.trim().startsWith("<") || template.content.includes("div style");
      
      if (isHtml) {
        let htmlContent = template.content;
        
        // Replace placeholders
        Object.entries(data).forEach(([key, value]) => {
          const placeholder = `[${key.toUpperCase().replace(/_/g, " ")}]`;
          // Also try with underscores
          const placeholder2 = `[${key.toUpperCase()}]`;
          
          htmlContent = htmlContent.split(placeholder).join(String(value));
          htmlContent = htmlContent.split(placeholder2).join(String(value));
        });

        // Special replacements for standard tags used in seed
        htmlContent = htmlContent
          .replace(/\[PERSONEL ADI\]/g, String(data.personnel_name))
          .replace(/\[PERSONEL TC\]/g, String(data.personnel_tc))
          .replace(/\[DOSYA NO\]/g, String(data.execution_no))
          .replace(/\[İCRA DAİRESİ\]/g, String(data.execution_office))
          .replace(/\[TARİH\]/g, String(data.today_date))
          .replace(/\[FİRMA ADI\]/g, String(data.company_name));

        // Generate Queue Table HTML if there are items
        let queueTableHtml = "";
        if (validQueueItems.length > 0) {
          queueTableHtml = `
            <div style="margin-top: 20px; margin-bottom: 20px; border: 1px solid #000; padding: 10px;">
              <h4 style="margin-top: 0; margin-bottom: 10px; font-size: 14px; text-decoration: underline;">ÖNDEKİ HACİZ DOSYALARI:</h4>
              <table style="width: 100%; border-collapse: collapse; font-size: 12px;">
                <thead>
                  <tr style="background-color: #f3f4f6;">
                    <th style="border: 1px solid #9ca3af; padding: 6px; text-align: center; width: 40px;">Sıra</th>
                    <th style="border: 1px solid #9ca3af; padding: 6px; text-align: left;">İcra Dairesi</th>
                    <th style="border: 1px solid #9ca3af; padding: 6px; text-align: left;">Dosya No</th>
                    <th style="border: 1px solid #9ca3af; padding: 6px; text-align: right;">Borç</th>
                  </tr>
                </thead>
                <tbody>
                  ${validQueueItems.map((item, index) => `
                    <tr>
                      <td style="border: 1px solid #9ca3af; padding: 6px; text-align: center;">${index + 1}</td>
                      <td style="border: 1px solid #9ca3af; padding: 6px;">${item.office || "-"}</td>
                      <td style="border: 1px solid #9ca3af; padding: 6px;">${item.fileNo || "-"}</td>
                      <td style="border: 1px solid #9ca3af; padding: 6px; text-align: right;">${item.amount ? item.amount + " TL" : "-"}</td>
                    </tr>
                  `).join("")}
                </tbody>
              </table>
            </div>
          `;

          // Inject the table into the HTML content
          // Priority 1: Replace [SIRADAKILER] or [QUEUE_TABLE] placeholder if exists
          if (htmlContent.includes("[SIRADAKILER]")) {
            htmlContent = htmlContent.replace("[SIRADAKILER]", queueTableHtml);
          } else if (htmlContent.includes("[QUEUE_TABLE]")) {
            htmlContent = htmlContent.replace("[QUEUE_TABLE]", queueTableHtml);
          } 
          // Priority 2: Insert after specific paragraph in default template
          else if (htmlContent.includes("kesintiye başlanacaktır.</p>")) {
            htmlContent = htmlContent.replace("kesintiye başlanacaktır.</p>", "kesintiye başlanacaktır.</p>" + queueTableHtml);
          }
          // Priority 3: Insert before signature area
          else if (htmlContent.includes('<div style="text-align: right;">')) {
            htmlContent = htmlContent.replace('<div style="text-align: right;">', queueTableHtml + '<div style="text-align: right;">');
          }
          // Priority 4: Append to end
          else {
            htmlContent += queueTableHtml;
          }
        }

        // Inject Logo
        const logoHtml = companyInfo?.logoUrl 
          ? `<div style="text-align: center; margin-bottom: 20px;"><img src="${companyInfo.logoUrl}" style="max-height: 80px;" /></div>`
          : "";
        
        const printWindow = window.open('', '_blank');
        if (printWindow) {
          printWindow.document.write(`
            <html>
              <head>
                <title>${template.name}</title>
                <style>
                  body { font-family: Arial, sans-serif; padding: 40px; max-width: 800px; margin: 0 auto; }
                  @media print {
                    body { padding: 0; }
                    button { display: none; }
                  }
                </style>
              </head>
              <body>
                ${logoHtml}
                ${htmlContent}
                <div style="margin-top: 20px; text-align: center;">
                  <button onclick="window.print()" style="padding: 10px 20px; background: #2563eb; color: white; border: none; border-radius: 5px; cursor: pointer;">Yazdır</button>
                </div>
              </body>
            </html>
          `);
          printWindow.document.close();
        }
        return;
      }

      // DOCX Handling
      // Decode base64 content from template using fetch for better stability with non-ASCII characters
      let bytes;
      if (template.content.startsWith("data:")) {
        const response = await fetch(template.content);
        const arrayBuffer = await response.arrayBuffer();
        bytes = new Uint8Array(arrayBuffer);
      } else {
        // Fallback for raw base64
        const base64Content = template.content.trim();
        const binaryString = window.atob(base64Content);
        const len = binaryString.length;
        bytes = new Uint8Array(len);
        for (let i = 0; i < len; i++) {
          bytes[i] = binaryString.charCodeAt(i);
        }
      }

      const zip = new PizZip(bytes);
      const doc = new Docxtemplater(zip, {
        paragraphLoop: true,
        linebreaks: true,
      });

      doc.render(data);
      const out = doc.getZip().generate({
        type: "blob",
        mimeType: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      });

      const fileName = `${template.name}_${data.personnel_name}.docx`;
      const url = window.URL.createObjectURL(out);
      const link = document.createElement("a");
      link.href = url;
      link.download = fileName;
      link.click();
      window.URL.revokeObjectURL(url);
      
      toast.success("Belge başarıyla oluşturuldu.");
    } catch (error) {
      console.error("Word generation error:", error);
      toast.error("Belge oluşturulurken bir hata oluştu.");
    }
  };

  const generateWord = async (attachment?: SalaryAttachment) => {
    const templateToUse = selectedTemplate || templates[0];
    if (!templateToUse) {
      toast.error("Lütfen önce bir şablon seçin.");
      return;
    }
    await generateWordWithTemplate(templateToUse, attachment);
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "ACTIVE": return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400";
      case "COMPLETED": return "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400";
      case "QUEUED": return "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400";
      case "CANCELLED": return "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400";
      default: return "bg-slate-100 text-slate-700";
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case "ACTIVE": return "Aktif Kesinti";
      case "COMPLETED": return "Tamamlandı";
      case "QUEUED": return "Sırada";
      case "CANCELLED": return "İptal Edildi";
      default: return status;
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu maaş haczi kaydını silmek istediğinize emin misiniz?")) return;

    setIsDeleting(id);
    try {
      const res = await fetch(`/api/personnel/salary-attachments/${id}`, {
        method: "DELETE"
      });

      if (res.ok) {
        toast.success("Kayıt silindi.");
        fetchAttachments();
      } else {
        toast.error("Silme işlemi başarısız oldu.");
      }
    } catch (err) {
      toast.error("Bağlantı hatası.");
    } finally {
      setIsDeleting(null);
    }
  };

  const filteredAttachments = attachments.filter(item => 
    item.personnel.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    item.executionFileNo.toLowerCase().includes(searchTerm.toLowerCase())
  );

  if (view === "create") {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <button 
            onClick={() => { setView("list"); resetForm(); }}
            className="flex items-center gap-2 text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
          >
            <ChevronLeft size={20} />
            Listeye Dön
          </button>
          <h1 className="text-xl font-bold">Yeni Maaş Haczi Kaydı</h1>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
              <h2 className="font-bold flex items-center gap-2 text-blue-600">
                <User size={20} />
                Personel ve Dosya Bilgileri
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Personel Seçimi *</label>
                  <select 
                    required
                    value={formData.personnelId}
                    onChange={(e) => handlePersonnelChange(e.target.value)}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="">Personel Seçin...</option>
                    {personnelList.map(p => (
                      <option key={p.id} value={p.id}>{p.name} ({p.tcNo || "TC No Yok"})</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">İcra Dairesi *</label>
                  <input 
                    required
                    type="text"
                    list="execution-offices"
                    placeholder="Örn: İstanbul 1. İcra Dairesi"
                    value={formData.executionOffice}
                    onChange={e => setFormData({...formData, executionOffice: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                  <datalist id="execution-offices">
                    {executionOffices.map(office => (
                      <option key={office} value={office} />
                    ))}
                  </datalist>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">İcra Dosya No *</label>
                  <input 
                    required
                    type="text"
                    placeholder="Örn: 2024/1234 E."
                    value={formData.executionFileNo}
                    onChange={e => setFormData({...formData, executionFileNo: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Alacaklı Adı *</label>
                  <input 
                    required
                    type="text"
                    placeholder="Alacaklı kişi veya kurum"
                    value={formData.creditorName}
                    onChange={e => setFormData({...formData, creditorName: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Toplam Borç *</label>
                  <input 
                    required
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={formData.totalAmount}
                    onChange={e => setFormData({...formData, totalAmount: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold text-slate-500 uppercase">Durum</label>
                  <select 
                    value={formData.status}
                    onChange={(e) => setFormData({...formData, status: e.target.value})}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                  >
                    <option value="ACTIVE">Aktif Kesinti</option>
                    <option value="QUEUED">Sırada</option>
                    <option value="COMPLETED">Tamamlandı</option>
                    <option value="CANCELLED">İptal</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Notlar</label>
                <textarea 
                  rows={3}
                  value={formData.notes}
                  onChange={e => setFormData({...formData, notes: e.target.value})}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                  placeholder="Ek bilgiler..."
                />
              </div>

              {/* Execution Queue Table */}
              <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <Scale size={18} className="text-blue-500" />
                    İcra Dairesi Listesi (Sıraya Alma İçin)
                  </h3>
                  <span className="text-[10px] text-slate-500 font-medium bg-slate-100 dark:bg-slate-800 px-2 py-1 rounded-md">
                    Maks. 10 Satır
                  </span>
                </div>
                
                <div className="overflow-hidden border border-slate-200 dark:border-slate-700 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/50 text-slate-500 font-bold uppercase">
                      <tr>
                        <th className="px-3 py-2 w-10">No</th>
                        <th className="px-3 py-2">İcra Dairesi</th>
                        <th className="px-3 py-2 w-32">Dosya No</th>
                        <th className="px-3 py-2 w-32">Borç (TL)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {formData.executionQueue.map((item, index) => (
                        <tr key={index} className="bg-white dark:bg-slate-900">
                          <td className="px-3 py-1 text-center font-bold text-slate-400">{index + 1}.</td>
                          <td className="px-1 py-1">
                            <input 
                              type="text"
                              placeholder=".......... İcra Dairesi"
                              value={item.office}
                              onChange={(e) => {
                                const newQueue = [...formData.executionQueue];
                                newQueue[index] = { ...newQueue[index], office: e.target.value };
                                setFormData({ ...formData, executionQueue: newQueue });
                              }}
                              className="w-full px-2 py-1.5 bg-transparent outline-none focus:bg-blue-50/50 dark:focus:bg-blue-900/10 rounded"
                            />
                          </td>
                          <td className="px-1 py-1">
                            <input 
                              type="text"
                              placeholder="202_/_____"
                              value={item.fileNo}
                              onChange={(e) => {
                                const newQueue = [...formData.executionQueue];
                                newQueue[index] = { ...newQueue[index], fileNo: e.target.value };
                                setFormData({ ...formData, executionQueue: newQueue });
                              }}
                              className="w-full px-2 py-1.5 bg-transparent outline-none focus:bg-blue-50/50 dark:focus:bg-blue-900/10 rounded font-mono"
                            />
                          </td>
                          <td className="px-1 py-1">
                            <input 
                              type="text"
                              placeholder="0.00"
                              value={item.amount}
                              onChange={(e) => {
                                const newQueue = [...formData.executionQueue];
                                newQueue[index] = { ...newQueue[index], amount: e.target.value };
                                setFormData({ ...formData, executionQueue: newQueue });
                              }}
                              className="w-full px-2 py-1.5 bg-transparent outline-none focus:bg-blue-50/50 dark:focus:bg-blue-900/10 rounded font-bold text-blue-600"
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="pt-4 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => { setView("list"); resetForm(); }}
                  className="px-6 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex items-center gap-2 px-8 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50"
                >
                  {isSaving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                  Kaydı Tamamla
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
              <h2 className="font-bold flex items-center gap-2 text-emerald-600">
                <FileText size={20} />
                Hızlı Belge Oluştur
              </h2>
              <p className="text-xs text-slate-500">Kayıt oluşturmadan veya oluşturduktan sonra şablon seçerek Word belgesi indirebilirsiniz.</p>
              
              <div className="space-y-3">
                {templates.length === 0 ? (
                  <div className="p-4 bg-amber-50 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-800 rounded-xl text-xs text-amber-700 dark:text-amber-400">
                    Henüz sistemde şablon tanımlanmamış.
                  </div>
                ) : (
                  templates.map(t => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setSelectedTemplate(t);
                        generateWord();
                      }}
                      className="w-full flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-900/30 border border-slate-100 dark:border-slate-800 rounded-xl transition-all group text-left"
                    >
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-white dark:bg-slate-700 rounded-lg text-blue-600">
                          <Download size={16} />
                        </div>
                        <span className="text-sm font-medium">{t.name}</span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </div>

            <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800/50 rounded-2xl p-6">
              <h3 className="text-blue-900 dark:text-blue-300 font-bold flex items-center gap-2 mb-2">
                <AlertCircle size={18} />
                Bilgi
              </h3>
              <p className="text-xs text-blue-800 dark:text-blue-400 leading-relaxed">
                Word belgeleri Süper Admin tarafından tanımlanan güncel şablonlar kullanılarak otomatik olarak doldurulur.
              </p>
            </div>
          </div>
        </form>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Scale className="text-blue-600" />
            Maaş Haczi Takibi
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Personel maaş hacizlerini ve icra dosyalarını yönetin.</p>
        </div>
        <button 
          onClick={() => setView("create")}
          className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-500/20"
        >
          <Plus size={20} />
          Yeni Haciz Kaydı
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-1">Toplam Dosya</p>
          <p className="text-2xl font-bold">{attachments.length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-bold text-blue-400 uppercase tracking-wider mb-1">Aktif Kesinti</p>
          <p className="text-2xl font-bold text-blue-600">{attachments.filter(a => a.status === "ACTIVE").length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-bold text-amber-400 uppercase tracking-wider mb-1">Sırada Bekleyen</p>
          <p className="text-2xl font-bold text-amber-600">{attachments.filter(a => a.status === "QUEUED").length}</p>
        </div>
        <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <p className="text-xs font-bold text-emerald-400 uppercase tracking-wider mb-1">Tamamlanan</p>
          <p className="text-2xl font-bold text-emerald-600">{attachments.filter(a => a.status === "COMPLETED").length}</p>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Personel veya dosya no ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all text-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <button className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
              <Filter size={20} />
            </button>
            <button className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors">
              <Download size={20} />
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">İcra Dairesi / Dosya No</th>
                <th className="px-6 py-4">Alacaklı</th>
                <th className="px-6 py-4">Toplam Borç</th>
                <th className="px-6 py-4">Kalan</th>
                <th className="px-6 py-4">Durum</th>
                <th className="px-6 py-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center">
                    <Loader2 className="animate-spin mx-auto text-blue-600 mb-2" size={32} />
                    <p className="text-slate-500">Yükleniyor...</p>
                  </td>
                </tr>
              ) : filteredAttachments.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-slate-500">
                    Kayıt bulunamadı.
                  </td>
                </tr>
              ) : (
                filteredAttachments.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors group text-sm">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-900 dark:text-white">{item.personnel.name}</span>
                        <div className="flex flex-col text-[10px] text-slate-500 mt-0.5">
                          <span className="font-medium">{item.executionOffice || "İcra Dairesi Belirtilmemiş"}</span>
                          <span className="font-mono">{item.executionFileNo}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400 font-medium">
                      {item.creditorName}
                    </td>
                    <td className="px-6 py-4 text-slate-900 dark:text-white font-bold">
                      {item.totalAmount.toLocaleString("tr-TR")} TL
                    </td>
                    <td className="px-6 py-4 text-slate-600 dark:text-slate-400 font-medium">
                      <div className="flex flex-col">
                        <span className={cn(
                          "font-bold",
                          item.remainingAmount > 0 ? "text-orange-600 dark:text-orange-400" : "text-emerald-600 dark:text-emerald-400"
                        )}>
                          {item.remainingAmount.toLocaleString("tr-TR")} TL
                        </span>
                        {item.payments.length > 0 && (
                          <span className="text-[10px] text-slate-400">Son ödeme: {new Date(item.payments[0].paymentDate).toLocaleDateString("tr-TR")}</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={cn(
                        "inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                        getStatusColor(item.status)
                      )}>
                        {getStatusLabel(item.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => {
                            setSelectedAttachmentForTransaction(item);
                            setShowTransactionModal(true);
                          }}
                          className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors" 
                          title="Ödeme / İşlem Ekle"
                        >
                          <Plus size={18} />
                        </button>
                        <button 
                          onClick={() => handleDownloadClick(item)}
                          className="p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition-colors" 
                          title="Word İndir"
                        >
                          <FileDown size={18} />
                        </button>
                        <button 
                          onClick={() => handleDelete(item.id)}
                          disabled={isDeleting === item.id}
                          className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors disabled:opacity-50" 
                          title="Sil"
                        >
                          {isDeleting === item.id ? <Loader2 className="animate-spin" size={18} /> : <Trash2 size={18} />}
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

      {/* Template Selector Modal */}
      {showTemplateSelector && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <FileText className="text-blue-500" />
                Şablon Seçin
              </h2>
              <button 
                onClick={() => setShowTemplateSelector(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
              >
                <X size={20} className="text-slate-500" />
              </button>
            </div>
            
            <div className="p-6 space-y-3">
              {templates.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-slate-500 text-sm italic">Henüz şablon eklenmemiş.</p>
                </div>
              ) : (
                templates.map(template => (
                  <button
                    key={template.id}
                    onClick={() => handleTemplateSelect(template)}
                    className="w-full p-4 flex flex-col text-left bg-slate-50 dark:bg-slate-800 hover:bg-blue-50 dark:hover:bg-blue-900/20 border border-slate-100 dark:border-slate-700 rounded-2xl transition-all group"
                  >
                    <span className="font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
                      {template.name}
                    </span>
                    {template.description && (
                      <span className="text-xs text-slate-500 mt-1 line-clamp-1">{template.description}</span>
                    )}
                  </button>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Transaction Modal (Payment / Interest) */}
      {showTransactionModal && selectedAttachmentForTransaction && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200 my-8">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-900 z-10">
              <div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <Scale className="text-blue-500" />
                  Ödeme ve İşlem Detayları
                </h2>
                <p className="text-xs text-slate-500 mt-1">
                  {selectedAttachmentForTransaction.personnel.name} - {selectedAttachmentForTransaction.executionFileNo}
                </p>
              </div>
              <button 
                onClick={() => setShowTransactionModal(false)}
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
              >
                <X size={20} className="text-slate-500" />
              </button>
            </div>
            
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-8">
              {/* Form Side */}
              <div className="space-y-6">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">Yeni İşlem Ekle</h3>
                <form onSubmit={handleTransaction} className="space-y-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">İşlem Tipi</label>
                    <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl">
                      <button
                        type="button"
                        onClick={() => setTransactionData({...transactionData, type: "PAYMENT"})}
                        className={cn(
                          "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                          transactionData.type === "PAYMENT" 
                            ? "bg-white dark:bg-slate-700 text-blue-600 shadow-sm" 
                            : "text-slate-500 hover:text-slate-700"
                        )}
                      >
                        ÖDEME
                      </button>
                      <button
                        type="button"
                        onClick={() => setTransactionData({...transactionData, type: "INTEREST"})}
                        className={cn(
                          "flex-1 py-2 text-xs font-bold rounded-lg transition-all",
                          transactionData.type === "INTEREST" 
                            ? "bg-white dark:bg-slate-700 text-orange-600 shadow-sm" 
                            : "text-slate-500 hover:text-slate-700"
                        )}
                      >
                        FAİZ TAHAKKUKU
                      </button>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">Tutar *</label>
                    <input 
                      required
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={transactionData.amount}
                      onChange={e => setTransactionData({...transactionData, amount: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">Tarih *</label>
                    <input 
                      required
                      type="date"
                      value={transactionData.date}
                      onChange={e => setTransactionData({...transactionData, date: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                    />
                  </div>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-slate-500 uppercase">Açıklama</label>
                    <textarea 
                      rows={2}
                      value={transactionData.description}
                      onChange={e => setTransactionData({...transactionData, description: e.target.value})}
                      className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/20"
                      placeholder="İşlem notu..."
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={isSaving}
                    className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSaving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
                    {transactionData.type === "PAYMENT" ? "Ödemeyi Kaydet" : "Faizi Kaydet"}
                  </button>
                </form>
              </div>

              {/* History Side */}
              <div className="space-y-6">
                <h3 className="text-sm font-bold text-slate-700 dark:text-slate-300 uppercase tracking-wider">İşlem Geçmişi</h3>
                <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                  {[...selectedAttachmentForTransaction.payments.map(p => ({...p, type: 'PAYMENT'})), 
                    ...selectedAttachmentForTransaction.interests.map(i => ({...i, type: 'INTEREST', paymentDate: i.interestDate}))]
                    .sort((a, b) => new Date(b.paymentDate).getTime() - new Date(a.paymentDate).getTime())
                    .map((item, idx) => (
                      <div key={idx} className="p-3 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 flex items-start justify-between gap-3">
                        <div className="flex gap-3">
                          <div className={cn(
                            "mt-1 p-1.5 rounded-lg",
                            item.type === 'PAYMENT' ? "bg-emerald-100 text-emerald-600" : "bg-orange-100 text-orange-600"
                          )}>
                            {item.type === 'PAYMENT' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-900 dark:text-white">
                              {item.type === 'PAYMENT' ? 'Ödeme' : 'Faiz Tahakkuku'}
                            </p>
                            <p className="text-[10px] text-slate-500 mt-0.5">
                              {new Date(item.paymentDate).toLocaleDateString("tr-TR")}
                            </p>
                            {item.description && (
                              <p className="text-[10px] text-slate-400 mt-1 italic">{item.description}</p>
                            )}
                          </div>
                        </div>
                        <p className={cn(
                          "text-xs font-bold",
                          item.type === 'PAYMENT' ? "text-emerald-600" : "text-orange-600"
                        )}>
                          {item.type === 'PAYMENT' ? '-' : '+'}{item.amount.toLocaleString("tr-TR")} TL
                        </p>
                      </div>
                    ))}
                  
                  {selectedAttachmentForTransaction.payments.length === 0 && selectedAttachmentForTransaction.interests.length === 0 && (
                    <div className="text-center py-8">
                      <p className="text-xs text-slate-500 italic">Henüz işlem geçmişi yok.</p>
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Toplam Borç:</span>
                    <span className="font-bold text-slate-900 dark:text-white">{selectedAttachmentForTransaction.totalAmount.toLocaleString("tr-TR")} TL</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-500">Kalan Borç:</span>
                    <span className="font-bold text-blue-600">{selectedAttachmentForTransaction.remainingAmount.toLocaleString("tr-TR")} TL</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
