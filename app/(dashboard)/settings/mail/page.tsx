"use client";

import { useState, useEffect } from "react";
import { 
  Mail, 
  Settings, 
  Save, 
  Layout, 
  Info,
  Loader2,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff
} from "lucide-react";
import { toast } from "react-hot-toast";

const TEMPLATE_TYPES = [
  { id: "RECONCILIATION_SEND", name: "Mutabakat Gönderimi", desc: "İlk mutabakat e-postası için şablon." },
  { id: "RECONCILIATION_REMINDER", name: "Mutabakat Hatırlatma", desc: "Cevaplanmayan mutabakatlar için hatırlatma e-postası." },
];

const PLACEHOLDERS = [
  { tag: "{{COMPANY_NAME}}", desc: "Sizin Şirket Adınız" },
  { tag: "{{RECEIVER_NAME}}", desc: "Karşı Şirket Adı" },
  { tag: "{{PERIOD}}", desc: "Mutabakat Dönemi (Örn: Ocak 2024)" },
  { tag: "{{AMOUNT}}", desc: "Mutabakat Tutarı" },
  { tag: "{{BALANCE}}", desc: "Bakiye Bilgisi (Tutar ile aynı)" },
  { tag: "{{LINK}}", desc: "Mutabakat Onay Linki" },
];

export default function MailSettingsPage() {
  const [activeTab, setActiveTab] = useState<"settings" | "templates">("settings");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Settings state
  const [settings, setSettings] = useState({
    smtpHost: "",
    smtpPort: "587",
    smtpUser: "",
    smtpPass: "",
    fromEmail: "",
    fromName: "",
  });

  // Templates state
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedTemplateType, setSelectedTemplateType] = useState(TEMPLATE_TYPES[0].id);
  const [currentTemplate, setCurrentTemplate] = useState({
    name: "",
    subject: "",
    body: "",
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      const [settingsRes, templatesRes] = await Promise.all([
        fetch("/api/mail/settings"),
        fetch("/api/mail/templates")
      ]);

      if (settingsRes.ok) {
        const settingsData = await settingsRes.json();
        if (settingsData.id) setSettings(settingsData);
      }

      if (templatesRes.ok) {
        const templatesData = await templatesRes.json();
        setTemplates(templatesData);
        const initialTemplate = templatesData.find((t: any) => t.type === selectedTemplateType);
        if (initialTemplate) {
          setCurrentTemplate(initialTemplate);
        } else {
          setCurrentTemplate({
            name: TEMPLATE_TYPES.find(t => t.id === selectedTemplateType)?.name || "",
            subject: "",
            body: "",
          });
        }
      }
    } catch (error) {
      toast.error("Veriler yüklenirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const template = templates.find(t => t.type === selectedTemplateType);
    if (template) {
      setCurrentTemplate(template);
    } else {
      setCurrentTemplate({
        name: TEMPLATE_TYPES.find(t => t.id === selectedTemplateType)?.name || "",
        subject: "",
        body: "",
      });
    }
  }, [selectedTemplateType, templates]);

  const handleSaveSettings = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/mail/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        toast.success("Ayarlar kaydedildi.");
      } else {
        toast.error("Kaydetme hatası.");
      }
    } catch (error) {
      toast.error("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveTemplate = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/mail/templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...currentTemplate,
          type: selectedTemplateType,
        }),
      });
      if (res.ok) {
        const savedTemplate = await res.json();
        setTemplates(prev => {
          const filtered = prev.filter(t => t.type !== selectedTemplateType);
          return [...filtered, savedTemplate];
        });
        toast.success("Şablon kaydedildi.");
      } else {
        toast.error("Kaydetme hatası.");
      }
    } catch (error) {
      toast.error("Bağlantı hatası.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <Mail className="text-blue-600" />
            E-Posta Ayarları
          </h1>
          <p className="text-slate-500 dark:text-slate-400">Mutabakat e-postalarınız için SMTP ayarlarını ve şablonlarını yönetin.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit">
        <button
          onClick={() => setActiveTab("settings")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${
            activeTab === "settings" ? "bg-white dark:bg-slate-700 text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Settings size={18} />
          SMTP Ayarları
        </button>
        <button
          onClick={() => setActiveTab("templates")}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-bold text-sm transition-all ${
            activeTab === "templates" ? "bg-white dark:bg-slate-700 text-blue-600 shadow-sm" : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <Layout size={18} />
          Mail Şablonları
        </button>
      </div>

      {activeTab === "settings" ? (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">SMTP Sunucu (Host)</label>
              <input
                type="text"
                value={settings.smtpHost}
                onChange={(e) => setSettings({ ...settings, smtpHost: e.target.value })}
                placeholder="mail.sirketiniz.com"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-600/50 outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">SMTP Port</label>
              <input
                type="number"
                value={settings.smtpPort}
                onChange={(e) => setSettings({ ...settings, smtpPort: e.target.value })}
                placeholder="587"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-600/50 outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Kullanıcı Adı (Email)</label>
              <input
                type="text"
                value={settings.smtpUser}
                onChange={(e) => setSettings({ ...settings, smtpUser: e.target.value })}
                placeholder="mutabakat@sirketiniz.com"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-600/50 outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Şifre</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={settings.smtpPass}
                  onChange={(e) => setSettings({ ...settings, smtpPass: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-600/50 outline-none pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors"
                  title={showPassword ? "Şifreyi Gizle" : "Şifreyi Göster"}
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Gönderen E-Posta</label>
              <input
                type="text"
                value={settings.fromEmail}
                onChange={(e) => setSettings({ ...settings, fromEmail: e.target.value })}
                placeholder="mutabakat@sirketiniz.com"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-600/50 outline-none"
              />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Gönderen Adı</label>
              <input
                type="text"
                value={settings.fromName}
                onChange={(e) => setSettings({ ...settings, fromName: e.target.value })}
                placeholder="Şirketiniz Mutabakat Birimi"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-600/50 outline-none"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={handleSaveSettings}
              disabled={saving}
              className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50"
            >
              {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
              Ayarları Kaydet
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Template List */}
          <div className="space-y-3">
            {TEMPLATE_TYPES.map(type => (
              <button
                key={type.id}
                onClick={() => setSelectedTemplateType(type.id)}
                className={`w-full text-left p-4 rounded-2xl border transition-all ${
                  selectedTemplateType === type.id 
                    ? "bg-blue-50 border-blue-200 dark:bg-blue-900/20 dark:border-blue-800" 
                    : "bg-white border-slate-200 dark:bg-slate-900 dark:border-slate-800 hover:bg-slate-50"
                }`}
              >
                <h3 className={`font-bold text-sm ${selectedTemplateType === type.id ? "text-blue-700 dark:text-blue-400" : "text-slate-900 dark:text-white"}`}>{type.name}</h3>
                <p className="text-xs text-slate-500 mt-1">{type.desc}</p>
              </button>
            ))}

            <div className="p-4 bg-amber-50 dark:bg-amber-900/10 border border-amber-100 dark:border-amber-800 rounded-2xl space-y-2">
              <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-xs">
                <Info size={14} />
                Değişkenler (Placeholders)
              </div>
              <div className="space-y-1.5">
                {PLACEHOLDERS.map(p => (
                  <div key={p.tag} className="flex flex-col">
                    <code className="text-[10px] font-mono text-blue-600 bg-white dark:bg-slate-800 w-fit px-1 rounded">{p.tag}</code>
                    <span className="text-[10px] text-slate-500">{p.desc}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Template Editor */}
          <div className="md:col-span-2 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-6 shadow-sm">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">E-Posta Konusu</label>
                <input
                  type="text"
                  value={currentTemplate.subject}
                  onChange={(e) => setCurrentTemplate({ ...currentTemplate, subject: e.target.value })}
                  placeholder="Mutabakat Talebi - {{COMPANY_NAME}}"
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-600/50 outline-none"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">E-Posta İçeriği (HTML Desteklenir)</label>
                <textarea
                  value={currentTemplate.body}
                  onChange={(e) => setCurrentTemplate({ ...currentTemplate, body: e.target.value })}
                  rows={12}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-blue-600/50 outline-none font-mono text-sm"
                  placeholder="Sayın {{RECEIVER_NAME}}, ..."
                />
              </div>

              <div className="flex justify-end">
                <button
                  onClick={handleSaveTemplate}
                  disabled={saving}
                  className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50"
                >
                  {saving ? <Loader2 className="animate-spin" size={18} /> : <Save size={18} />}
                  Şablonu Kaydet
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
