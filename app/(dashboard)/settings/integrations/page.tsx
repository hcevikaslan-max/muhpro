"use client";

import { useState, useEffect } from "react";
import { Save, RefreshCw, Copy, Check, Database, AlertTriangle } from "lucide-react";
import { toast } from "react-hot-toast";

const ERP_PRESETS: any = {
    LOGO: {
        contacts: `SELECT TOP 100 CODE as TaxNumber, DEFINITION_ as Name, EMAILADDR as Email, TELNRS1 as Phone, TAXOFFICE as TaxOffice, ADDR1 as Address FROM LG_001_CLCARD WHERE ACTIVE = 0`,
        balances: `SELECT C.CODE as TaxNumber, SUM(T.DEBIT - T.CREDIT) as Balance FROM LG_001_01_CLTOTFIL T JOIN LG_001_CLCARD C ON C.LOGICALREF = T.CARDREF GROUP BY C.CODE`,
        aging: `SELECT C.CODE as TaxNumber, SUM(T.AMOUNT) as OverdueAmount FROM LG_001_01_PAYTRANS T JOIN LG_001_CLCARD C ON C.LOGICALREF = T.CARDREF WHERE T.PROCDATE < GETDATE() AND T.CANCELLED = 0 GROUP BY C.CODE`
    },
    MIKRO: {
        contacts: `SELECT vergi_no as TaxNumber, cari_isim as Name, cari_email as Email FROM CARI_HESAPLAR`,
        balances: `SELECT vergi_no as TaxNumber, (borc_toplami - alacak_toplami) as Balance FROM CARI_HESAP_HAREKETLERI GROUP BY vergi_no`,
        aging: ``
    },
    NETSIS: {
        contacts: `SELECT C.VERGI_NUMARASI as TaxNumber, C.CARI_ISIM as Name, C.EMAIL as Email FROM TBLCASABIT C`,
        balances: `SELECT C.VERGI_NUMARASI as TaxNumber, SUM(H.BORC - H.ALACAK) as Balance FROM TBLCAHAR H JOIN TBLCASABIT C ON C.CARI_KOD = H.CARI_KOD GROUP BY C.VERGI_NUMARASI`,
        aging: ``
    }
};

export default function IntegrationsPage() {
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [settings, setSettings] = useState<any>({
        erpType: "OTHER",
        contactQuery: "",
        balanceQuery: "",
        agingQuery: "",
        isActive: true,
        syncInterval: 60,
        apiKey: ""
    });

    useEffect(() => {
        fetchSettings();
    }, []);

    const fetchSettings = async () => {
        try {
            const res = await fetch("/api/settings/integrations");
            const data = await res.json();
            if (res.ok) {
                setSettings(data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        setSaving(true);
        try {
            const res = await fetch("/api/settings/integrations", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(settings)
            });
            
            if (res.ok) {
                const data = await res.json();
                setSettings(data);
                toast.success("Ayarlar kaydedildi");
            } else {
                toast.error("Kaydedilemedi");
            }
        } catch (error) {
            toast.error("Hata oluştu");
        } finally {
            setSaving(false);
        }
    };

    const handlePresetChange = (erp: string) => {
        setSettings({
            ...settings,
            erpType: erp,
            contactQuery: ERP_PRESETS[erp]?.contacts || "",
            balanceQuery: ERP_PRESETS[erp]?.balances || "",
            agingQuery: ERP_PRESETS[erp]?.aging || ""
        });
    };

    const copyToClipboard = () => {
        navigator.clipboard.writeText(settings.apiKey);
        toast.success("API Anahtarı kopyalandı");
    };

    if (loading) return <div className="p-8">Yükleniyor...</div>;

    return (
        <div className="p-8 max-w-5xl mx-auto space-y-8">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-black text-slate-900 dark:text-white">ERP Entegrasyonu</h1>
                    <p className="text-slate-500 mt-2">Yerel muhasebe yazılımınızdan otomatik veri aktarımı</p>
                </div>
                <button
                    onClick={handleSave}
                    disabled={saving}
                    className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl font-bold shadow-lg shadow-blue-500/20 transition-all"
                >
                    {saving ? <RefreshCw className="animate-spin" size={20} /> : <Save size={20} />}
                    Kaydet
                </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Configuration Panel */}
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
                            <Database className="text-blue-500" />
                            Bağlantı Ayarları
                        </h2>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">ERP Yazılımı</label>
                                <select 
                                    value={settings.erpType}
                                    onChange={(e) => handlePresetChange(e.target.value)}
                                    className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                                >
                                    <option value="OTHER">Diğer (Özel SQL)</option>
                                    <option value="LOGO">Logo (Tiger/Go)</option>
                                    <option value="MIKRO">Mikro</option>
                                    <option value="NETSIS">Netsis</option>
                                    <option value="NEBIM">Nebim</option>
                                    <option value="ETA">Eta</option>
                                    <option value="ORKA">Orka</option>
                                    <option value="RESTOPOS">Restopos</option>
                                    <option value="ERP12">ERP12</option>
                                </select>
                            </div>

                            <div className="p-4 bg-yellow-50 dark:bg-yellow-900/20 rounded-lg border border-yellow-100 dark:border-yellow-900/50 text-sm text-yellow-800 dark:text-yellow-200 flex gap-3">
                                <AlertTriangle className="shrink-0" size={20} />
                                <p>
                                    Aşağıdaki SQL sorguları, yerel sunucunuzdaki veritabanı şemasına göre düzenlenmelidir. 
                                    Varsayılan sorgular sadece örnektir.
                                </p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Cari Kartlar Sorgusu (Müşteri/Tedarikçi)</label>
                                <p className="text-xs text-slate-400 mb-2">Gerekli Alanlar: TaxNumber (Vergi No), Name (Ad), Email, Phone</p>
                                <textarea
                                    value={settings.contactQuery || ""}
                                    onChange={(e) => setSettings({...settings, contactQuery: e.target.value})}
                                    className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs h-32"
                                    placeholder="SELECT ... FROM ..."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Bakiye Listesi Sorgusu</label>
                                <p className="text-xs text-slate-400 mb-2">Gerekli Alanlar: TaxNumber, Balance (Bakiye - Borç/Alacak farkı)</p>
                                <textarea
                                    value={settings.balanceQuery || ""}
                                    onChange={(e) => setSettings({...settings, balanceQuery: e.target.value})}
                                    className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs h-32"
                                    placeholder="SELECT ... FROM ..."
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Vadesi Geçenler Sorgusu (Opsiyonel)</label>
                                <textarea
                                    value={settings.agingQuery || ""}
                                    onChange={(e) => setSettings({...settings, agingQuery: e.target.value})}
                                    className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 font-mono text-xs h-32"
                                    placeholder="SELECT ... FROM ..."
                                />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Status & Setup Panel */}
                <div className="space-y-6">
                    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
                        <h2 className="text-xl font-bold mb-4">Kurulum</h2>
                        
                        <div className="space-y-4">
                            <div>
                                <label className="block text-sm font-medium mb-1">API Anahtarı</label>
                                <div className="flex gap-2">
                                    <input 
                                        type="text" 
                                        value={settings.apiKey || "Kaydedince oluşur..."} 
                                        readOnly 
                                        className="w-full p-2 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-mono"
                                    />
                                    <button 
                                        onClick={copyToClipboard}
                                        className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
                                    >
                                        <Copy size={16} />
                                    </button>
                                </div>
                                <p className="text-xs text-slate-400 mt-1">Bu anahtarı connector uygulamasının .env dosyasına ekleyin.</p>
                            </div>

                            <div>
                                <label className="block text-sm font-medium mb-1">Senkronizasyon Sıklığı (Dakika)</label>
                                <input 
                                    type="number" 
                                    value={settings.syncInterval}
                                    onChange={(e) => setSettings({...settings, syncInterval: parseInt(e.target.value)})}
                                    className="w-full p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950"
                                />
                            </div>

                            <div className="flex items-center gap-2">
                                <input 
                                    type="checkbox" 
                                    checked={settings.isActive}
                                    onChange={(e) => setSettings({...settings, isActive: e.target.checked})}
                                    className="w-5 h-5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                                />
                                <span className="text-sm font-medium">Otomatik Senkronizasyon Aktif</span>
                            </div>

                            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                                <a 
                                    href="/scripts/sql-connector-example.js" 
                                    download
                                    className="flex items-center justify-center gap-2 w-full py-3 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 hover:bg-blue-100 dark:hover:bg-blue-900/30 rounded-lg text-sm font-bold transition-colors"
                                >
                                    <Database size={16} />
                                    Connector Scriptini İndir (.js)
                                </a>
                                <a 
                                    href="/scripts/setup-connector.bat" 
                                    download
                                    className="flex items-center justify-center gap-2 w-full py-3 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg text-sm font-bold transition-colors"
                                >
                                    <RefreshCw size={16} />
                                    Kurulum Dosyasını İndir (.bat)
                                </a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
