"use client";

import { useState, useEffect } from "react";
import { 
  FileInput, 
  Save, 
  CheckCircle2, 
  AlertCircle,
  Bell,
  Mail,
  ShieldCheck,
  Layout
} from "lucide-react";
import { toast } from "react-hot-toast";

export default function IncomingDataSettingsPage() {
  const [loading, setLoading] = useState(false);
  const [settings, setSettings] = useState({
    allowCustomerUploads: true,
    notifyOnNewData: true,
    autoSendSync: false,
    requireApproval: true,
    emailNotifications: true,
    whatsappNotifications: true,
    readReceipts: true,
    autoProcessReconciliations: false,
    showFinancialSummary: true,
  });

  useEffect(() => {
    async function fetchSettings() {
      try {
        const response = await fetch("/api/settings/integrations");
        if (response.ok) {
          const data = await response.json();
          setSettings(prev => ({
            ...prev,
            allowCustomerUploads: data.allowCustomerUploads ?? true,
            notifyOnNewData: data.notifyOnNewData ?? true,
            autoSendSync: data.autoSendSync ?? false,
            whatsappNotifications: data.whatsappNotifications ?? false,
            readReceipts: data.readReceipts ?? false,
          }));
        }
      } catch (error) {
        console.error("Ayarlar yüklenemedi", error);
      }
    }
    fetchSettings();
  }, []);

  const handleSave = async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/settings/integrations", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          allowCustomerUploads: settings.allowCustomerUploads,
          notifyOnNewData: settings.notifyOnNewData,
          autoSendSync: settings.autoSendSync,
          whatsappNotifications: settings.whatsappNotifications,
          readReceipts: settings.readReceipts,
        })
      });

      if (response.ok) {
        toast.success("Ayarlar başarıyla kaydedildi.");
      } else {
        const data = await response.json();
        console.error("Save settings error:", data);
        const errorMessage = data.error || data.message || `Ayarlar kaydedilirken bir hata oluştu. (Kod: ${response.status})`;
        toast.error(errorMessage);
      }
    } catch (error) {
      console.error("Save settings fetch error:", error);
      toast.error(error instanceof Error ? error.message : "Bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 p-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <FileInput className="text-blue-600" />
          Gelen Bilgiler Ayarları
        </h1>
        <p className="text-slate-500 dark:text-slate-400">Müşteri panelinden gelen bilgi ve belgelerin nasıl işleneceğini yönetin.</p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
            <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Layout size={20} className="text-blue-500" />
              Panel Görünümü ve İzinler
            </h2>
          </div>
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">Müşteri Belge Yükleme</h3>
                <p className="text-sm text-slate-500">Müşterilerin panel üzerinden belge yüklemesine izin ver.</p>
              </div>
              <button 
                onClick={() => setSettings({...settings, allowCustomerUploads: !settings.allowCustomerUploads})}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.allowCustomerUploads ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.allowCustomerUploads ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-6">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">Finansal Özet Gösterimi</h3>
                <p className="text-sm text-slate-500">Müşteri panelinde cari bakiye özetini göster.</p>
              </div>
              <button 
                onClick={() => setSettings({...settings, showFinancialSummary: !settings.showFinancialSummary})}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.showFinancialSummary ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.showFinancialSummary ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-6">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">Onay Mekanizması</h3>
                <p className="text-sm text-slate-500">Gelen tüm bilgilerin admin onayından geçmesini zorunlu tut.</p>
              </div>
              <button 
                onClick={() => setSettings({...settings, requireApproval: !settings.requireApproval})}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.requireApproval ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.requireApproval ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
          <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
            <h2 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Bell size={20} className="text-amber-500" />
              Bildirim Ayarları
            </h2>
          </div>
          <div className="p-6 space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">Otomatik Gönderim (Sync)</h3>
                <p className="text-sm text-slate-500">Entegrasyonla gelen mutabakatları otomatik olarak e-posta/whatsapp ile gönder.</p>
              </div>
              <button 
                onClick={() => setSettings({ ...settings, autoSendSync: !settings.autoSendSync })}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${settings.autoSendSync ? 'bg-blue-600' : 'bg-slate-200'}`}
              >
                <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${settings.autoSendSync ? 'translate-x-6' : 'translate-x-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">Yanıt Bildirimleri</h3>
                <p className="text-sm text-slate-500">Yeni bir bilgi geldiğinde uygulama içi bildirim gönder.</p>
              </div>
              <button 
                onClick={() => setSettings({...settings, notifyOnNewData: !settings.notifyOnNewData})}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.notifyOnNewData ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.notifyOnNewData ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-6">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">E-posta Bildirimleri</h3>
                <p className="text-sm text-slate-500">Önemli veri girişlerinde e-posta ile bilgilendir.</p>
              </div>
              <button 
                onClick={() => setSettings({...settings, emailNotifications: !settings.emailNotifications})}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.emailNotifications ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.emailNotifications ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-6">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">WhatsApp Bildirimleri</h3>
                <p className="text-sm text-slate-500">Müşterilere WhatsApp üzerinden otomatik bildirim gönder.</p>
              </div>
              <button 
                onClick={() => setSettings({...settings, whatsappNotifications: !settings.whatsappNotifications})}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.whatsappNotifications ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.whatsappNotifications ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-800 pt-6">
              <div>
                <h3 className="font-semibold text-slate-900 dark:text-white">Okundu Bilgisi</h3>
                <p className="text-sm text-slate-500">Gönderilen bildirimlerin karşı tarafça okunduğunu takip et.</p>
              </div>
              <button 
                onClick={() => setSettings({...settings, readReceipts: !settings.readReceipts})}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.readReceipts ? 'bg-blue-600' : 'bg-slate-300'}`}
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.readReceipts ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleSave}
            disabled={loading}
            className="flex items-center gap-2 px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50"
          >
            {loading ? "Kaydediliyor..." : <><Save size={20} /> Ayarları Kaydet</>}
          </button>
        </div>
      </div>
    </div>
  );
}
