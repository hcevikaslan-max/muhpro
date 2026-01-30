"use client";

import { useState, useEffect } from "react";
import { 
  FileText, 
  Upload, 
  Check, 
  AlertCircle, 
  Loader2, 
  Info,
  ChevronRight,
  ShieldCheck,
  Trash2,
  Download,
  X,
  Lock
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "react-hot-toast";

const TEMPLATE_GROUPS = [
  {
    title: "Maaş Haczi Şablonları",
    type: "SALARY_ATTACHMENT",
    templates: [
      "Haciz Yazısı Cevabı",
      "Haciz Yazısı İtiraz",
      "Haciz Yazısı Sıraya Alma"
    ]
  },
  {
    title: "Sözleşme ve Başvuru Şablonları",
    type: "CONTRACT",
    templates: [
      "Personel İş Sözleşmesi",
      "KEP Başvuru Formu"
    ]
  },
  {
    title: "Yıllık İzin Şablonları",
    type: "ANNUAL_LEAVE",
    templates: [
      "Yıllık İzin Talep Dilekçesi",
      "Yıllık Ücretli İzin Çizelgesi"
    ]
  }
];

const PARAMETERS = {
  "Personel Bilgileri": [
    { tag: "[PERSONNEL_NAME]", desc: "Personel Ad Soyad" },
    { tag: "[PERSONNEL_TC]", desc: "T.C. Kimlik Numarası" },
    { tag: "[PHONE]", desc: "Telefon Numarası" },
    { tag: "[ADDRESS]", desc: "İkamet Adresi" },
    { tag: "[IBAN]", desc: "IBAN Numarası" },
    { tag: "[STARTDATE]", desc: "İşe Giriş Tarihi" },
    { tag: "[CONTRACT_DATE]", desc: "Sözleşme Tarihi" },
    { tag: "[SALARY]", desc: "Maaş Tutarı" },
    { tag: "[POSITION]", desc: "Görevi / Unvanı" },
    { tag: "[DEPARTMENT]", desc: "Departman" },
    { tag: "[FATHER_NAME]", desc: "Baba Adı" },
    { tag: "[BIRTH_PLACE]", desc: "Doğum Yeri" },
    { tag: "[BIRTH_DATE]", desc: "Doğum Tarihi" },
    { tag: "[EDUCATION]", desc: "Tahsili / Öğrenim Durumu" },
    { tag: "[GENDER]", desc: "Cinsiyet" },
    { tag: "[MARITAL_STATUS]", desc: "Medeni Durum" },
  ],
  "Firma Bilgileri": [
    { tag: "[COMPANY_NAME]", desc: "Şirket Tam Adı" },
    { tag: "[COMPANY_TAX_NO]", desc: "Vergi Numarası" },
    { tag: "[COMPANY_ADDRESS]", desc: "Şirket Adresi" },
    { tag: "[BRANCH_NAME]", desc: "Şube Adı" },
    { tag: "[BRANCH_ADDRESS]", desc: "Şube Adresi" },
    { tag: "[BRANCH_PHONE]", desc: "Şube Telefonu" },
  ],
  "İzin Bilgileri": [
    { tag: "[IZIN_BASLANGIC]", desc: "İzin Başlangıç Tarihi" },
    { tag: "[IZIN_BITIS]", desc: "İzin Bitiş Tarihi" },
    { tag: "[IZIN_DONUS]", desc: "İşe Dönüş Tarihi" },
    { tag: "[IZIN_GUN]", desc: "İzin Gün Sayısı" },
    { tag: "[YOL_IZNI]", desc: "Yol İzni (Varsa)" },
    { tag: "[YIL]", desc: "İzin Yılı" },
  ],
  "Diğer": [
    { tag: "[TODAY]", desc: "Günün Tarihi" },
    { tag: "[EXECUTION_NO]", desc: "İcra Dosya No (Maaş Haczi için)" },
    { tag: "[CREDITOR_NAME]", desc: "Alacaklı Adı (Maaş Haczi için)" },
  ]
};

export default function CompanyDocumentTemplatesPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showParams, setShowParams] = useState(false);

  const fetchTemplates = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/document-templates");
      if (res.ok) {
        const data = await res.json();
        setTemplates(data);
      }
    } catch (err) {
      console.error("Failed to fetch templates:", err);
      setError("Şablonlar yüklenirken bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleFileUpload = async (name: string, type: string, file: File) => {
    if (!file) return;

    // Check if it's a docx, doc or pdf file
    if (!file.name.endsWith(".docx") && !file.name.endsWith(".doc") && !file.name.endsWith(".pdf")) {
      alert("Lütfen sadece .docx, .doc veya .pdf formatında dosyalar yükleyin.");
      return;
    }

    setUploading(name);
    setError(null);

    const reader = new FileReader();
    reader.onload = async (e) => {
      const base64 = e.target?.result as string;
      
      try {
        const res = await fetch("/api/document-templates", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            name,
            type,
            content: base64,
            description: `${name} için belge şablonu`
          }),
        });

        if (res.ok) {
          fetchTemplates();
          toast.success("Şablon başarıyla yüklendi.");
        } else {
          const data = await res.json();
          setError(data.error || "Yükleme sırasında bir hata oluştu.");
        }
      } catch (err) {
        setError("Sunucu ile bağlantı kurulamadı.");
      } finally {
        setUploading(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleDelete = async (id: string) => {
    const template = templates.find((t) => t.id === id);
    if (!template || !template.companyId) {
      toast.error("Sistem şablonları silinemez.");
      return;
    }

    if (!confirm("Bu şablonu silmek istediğinize emin misiniz? Sistem şablonu (varsa) kullanılmaya devam edilecektir.")) return;
    
    try {
      const res = await fetch(`/api/document-templates?id=${id}`, {
        method: "DELETE"
      });

      if (res.ok) {
        toast.success("Şablon başarıyla silindi.");
        fetchTemplates();
      } else {
        const data = await res.json();
        toast.error(data.error || "Silme işlemi başarısız.");
      }
    } catch (err) {
      toast.error("Hata oluştu.");
    }
  };

  const base64ToBlob = (base64: string, mimeType: string) => {
    if (!base64) return new Blob([], { type: mimeType });

    // 1. Remove all whitespace
    let clean = base64.replace(/\s/g, "");
    
    // 2. Handle URL-safe chars
    clean = clean.replace(/-/g, "+").replace(/_/g, "/");
    
    // 3. Keep only standard Base64 chars (A-Z, a-z, 0-9, +, /)
    // We remove '=' to ensure we don't have invalid padding in the middle, and re-pad correctly at the end.
    clean = clean.replace(/[^A-Za-z0-9+/]/g, "");
    
    // 4. Add correct padding
    while (clean.length % 4) {
      clean += "=";
    }

    try {
      const binaryString = window.atob(clean);
      const len = binaryString.length;
      const bytes = new Uint8Array(len);
      for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
      }
      return new Blob([bytes], { type: mimeType });
    } catch (e) {
      console.error("Base64 decoding failed:", e);
      return new Blob([], { type: mimeType });
    }
  };

  const handleDownload = async (template: any) => {
    try {
      let blob;
      let extension = "docx";

      if (template.content.startsWith("data:")) {
        try {
          const res = await fetch(template.content);
          blob = await res.blob();
          if (blob.type === "application/pdf") {
            extension = "pdf";
          }
        } catch (fetchError) {
          // If fetch fails (e.g. malformed data URI), try manual decoding
          const parts = template.content.split(",");
          const mimeMatch = parts[0].match(/:(.*?);/);
          const mime = mimeMatch ? mimeMatch[1] : "application/octet-stream";
          const b64 = parts[1];
          blob = base64ToBlob(b64, mime);
          if (mime === "application/pdf") extension = "pdf";
        }
      } else {
        // Fallback for legacy raw base64 (assume DOCX)
        const base64Content = template.content.includes(",") ? template.content.split(",")[1] : template.content;
        blob = base64ToBlob(base64Content, "application/vnd.openxmlformats-officedocument.wordprocessingml.document");
      }

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${template.name}.${extension}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Dosya indirilirken hata oluştu.");
    }
  };

  const getTemplateStatus = (name: string) => {
    // Prefer company-specific template if available
    const companyTemplate = templates.find(t => t.name === name && t.companyId);
    if (companyTemplate) return companyTemplate;
    return templates.find(t => t.name === name && !t.companyId);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <FileText className="text-blue-600" />
            Firma Belge Şablonları
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Firmanıza özel belge şablonlarını (Maaş haczi, sözleşmeler vb.) buradan tanımlayın ve özelleştirin.</p>
        </div>
        <button 
          onClick={() => setShowParams(!showParams)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-50 text-blue-600 rounded-xl hover:bg-blue-100 transition-all font-medium"
        >
          <Info size={18} />
          {showParams ? "Rehberi Gizle" : "Parametre Rehberi"}
        </button>
      </div>

      {showParams && (
        <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-100 dark:border-blue-800 rounded-2xl p-6 animate-in fade-in slide-in-from-top-4 duration-200">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-blue-900 dark:text-blue-400 flex items-center gap-2">
              <Info size={20} />
              Şablon Parametre Rehberi
            </h3>
            <button onClick={() => setShowParams(false)} className="text-blue-400 hover:text-blue-600">
              <X size={20} />
            </button>
          </div>
          <p className="text-sm text-blue-700 dark:text-blue-300 mb-6">
            Word şablonlarınızda aşağıdaki değerleri <strong>[PARAMETRE]</strong> formatında kullanarak sistemden otomatik veri çekebilirsiniz.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {Object.entries(PARAMETERS).map(([category, params]) => (
              <div key={category} className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-blue-900/50 dark:text-blue-400/50">{category}</h4>
                <div className="space-y-2">
                  {params.map((p) => (
                    <div key={p.tag} className="flex items-center justify-between text-sm bg-white/50 dark:bg-slate-800/50 p-2 rounded-lg border border-blue-100/50 dark:border-blue-800/50">
                      <code className="font-mono font-bold text-blue-600 dark:text-blue-400">{p.tag}</code>
                      <span className="text-slate-600 dark:text-slate-400">{p.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {TEMPLATE_GROUPS.map((group) => (
        <div key={group.title} className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2 px-2 pt-4">
            <ChevronRight size={20} className="text-blue-600" />
            {group.title}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {group.templates.map((name) => {
              const template = getTemplateStatus(name);
              const isUploading = uploading === name;
              const isGlobal = template && !template.companyId;

              return (
                <div key={name} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm hover:shadow-md transition-all">
                  <div className="flex items-center gap-3 mb-4">
                    <div className={cn(
                      "p-3 rounded-xl",
                      template ? (isGlobal ? "bg-amber-50 text-amber-600" : "bg-emerald-50 text-emerald-600") : "bg-blue-50 text-blue-600"
                    )}>
                      {isGlobal ? <Lock size={24} /> : <FileText size={24} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-slate-900 dark:text-white leading-tight truncate">{name}</h3>
                      {isGlobal && <span className="text-xs text-amber-600 font-medium">Sistem Şablonu</span>}
                    </div>
                    {template && (
                      <div className="flex gap-1">
                        <button 
                          onClick={() => handleDownload(template)}
                          className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-all"
                          title="İndir"
                        >
                          <Download size={18} />
                        </button>
                        {!isGlobal && (
                          <button 
                            onClick={() => handleDelete(template.id)}
                            className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                            title="Sil"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-500">Durum:</span>
                      {template ? (
                        <span className={cn("flex items-center gap-1 font-medium", isGlobal ? "text-amber-600" : "text-emerald-600")}>
                          <Check size={16} /> {isGlobal ? "Sistem Tanımlı" : "Özelleştirilmiş"}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">Yüklenmedi</span>
                      )}
                    </div>

                    {template && (
                      <div className="text-xs text-slate-400 bg-slate-50 dark:bg-slate-800/50 p-2 rounded-lg border border-slate-100 dark:border-slate-800">
                        Son güncelleme: {new Date(template.updatedAt).toLocaleDateString("tr-TR")}
                      </div>
                    )}

                    <label className={cn(
                      "flex items-center justify-center gap-2 w-full py-3 rounded-xl border-2 border-dashed cursor-pointer transition-all",
                      isUploading ? "bg-slate-50 border-slate-300 cursor-not-allowed" : "border-blue-200 hover:border-blue-400 hover:bg-blue-50/50 text-blue-600"
                    )}>
                      {isUploading ? (
                        <Loader2 className="animate-spin" size={18} />
                      ) : (
                        <Upload size={18} />
                      )}
                      <span className="font-semibold text-sm">
                        {template ? (isGlobal ? "Özelleştir" : "Şablonu Güncelle") : "Dosya Yükle"}
                      </span>
                      <input 
                        type="file" 
                        className="hidden"
                        accept=".docx,.doc,.pdf"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleFileUpload(name, group.type, file);
                        }}
                        disabled={isUploading}
                      />
                    </label>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      ))}

      {error && (
        <div className="flex items-center gap-3 p-4 bg-red-50 text-red-600 rounded-2xl border border-red-100">
          <AlertCircle size={20} />
          <p className="text-sm font-medium">{error}</p>
        </div>
      )}
    </div>
  );
}