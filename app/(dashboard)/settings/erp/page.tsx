"use client";

import { useState, useEffect } from "react";
import { Key, Copy, RefreshCw, Loader2, Check } from "lucide-react";
import toast from "react-hot-toast";

export default function ErpSettingsPage() {
  const [apiKey, setApiKey] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    fetchApiKey();
  }, []);

  const fetchApiKey = async () => {
    try {
      const res = await fetch("/api/settings/erp/apikey");
      if (res.ok) {
        const data = await res.json();
        setApiKey(data.apiKey);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  const generateApiKey = async () => {
    if (!confirm("Yeni bir API anahtarı oluşturmak istediğinize emin misiniz? Eski anahtarınız geçersiz olacaktır.")) return;
    
    setGenerating(true);
    try {
      const res = await fetch("/api/settings/erp/apikey", { method: "POST" });
      if (res.ok) {
        const data = await res.json();
        setApiKey(data.apiKey);
        toast.success("Yeni API anahtarı oluşturuldu");
      } else {
        toast.error("Hata oluştu");
      }
    } catch (e) {
      toast.error("Hata oluştu");
    } finally {
      setGenerating(false);
    }
  };

  const copyToClipboard = () => {
    if (!apiKey) return;
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    toast.success("Kopyalandı");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-8 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">ERP Entegrasyonu</h1>
        <p className="text-slate-500 dark:text-slate-400">Muhasebe yazılımlarınız ve harici sistemler için API erişimi.</p>
      </div>

      {/* API Key Section */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex items-start justify-between mb-6">
            <div>
                <h3 className="font-bold text-lg text-slate-900 dark:text-white flex items-center gap-2">
                    <Key className="text-amber-500" size={20} />
                    API Erişimi
                </h3>
                <p className="text-sm text-slate-500 mt-1">
                    Bu anahtarı kullanarak 3. parti yazılımlardan (Logo, Mikro, vb.) sistemimize veri gönderebilirsiniz.
                </p>
            </div>
            <button 
                onClick={generateApiKey}
                disabled={generating}
                className="text-sm font-bold text-blue-600 hover:text-blue-700 flex items-center gap-2 px-3 py-1.5 bg-blue-50 rounded-lg transition-colors"
            >
                {generating ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}
                {apiKey ? "Anahtarı Yenile" : "Anahtar Oluştur"}
            </button>
        </div>

        {loading ? (
            <div className="h-12 bg-slate-100 animate-pulse rounded-lg" />
        ) : apiKey ? (
            <div className="relative group">
                <div className="bg-slate-900 text-slate-300 font-mono text-sm p-4 rounded-xl break-all pr-12">
                    {apiKey}
                </div>
                <button 
                    onClick={copyToClipboard}
                    className="absolute right-2 top-2 p-2 text-slate-400 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-lg transition-colors"
                    title="Kopyala"
                >
                    {copied ? <Check size={16} className="text-green-500" /> : <Copy size={16} />}
                </button>
            </div>
        ) : (
            <div className="bg-slate-50 dark:bg-slate-800/50 p-8 text-center rounded-xl border border-dashed border-slate-300 dark:border-slate-700">
                <p className="text-slate-500 font-medium mb-4">Henüz bir API anahtarı oluşturulmamış.</p>
                <button 
                    onClick={generateApiKey}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-6 py-2 rounded-lg font-bold transition-colors shadow-lg"
                >
                    API Anahtarı Oluştur
                </button>
            </div>
        )}

        <div className="mt-8 border-t border-slate-200 dark:border-slate-800 pt-8">
            <h4 className="font-bold text-slate-900 dark:text-white mb-4">Hızlı Kullanım Kılavuzu</h4>
            
            <div className="space-y-6">
                <div>
                    <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-300">Endpoint</span>
                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded font-mono">POST</span>
                    </div>
                    <code className="block w-full bg-slate-950 text-slate-300 p-3 rounded-lg font-mono text-sm">
                        /api/v1/sync
                    </code>
                </div>

                <div>
                    <span className="block text-sm font-semibold text-slate-700 dark:text-slate-300 mb-2">Örnek cURL İsteği</span>
                    <pre className="bg-slate-950 text-slate-300 p-4 rounded-xl text-xs font-mono overflow-x-auto">
{`curl -X POST ${typeof window !== 'undefined' ? window.location.origin : 'https://mtbk.app'}/api/v1/sync \\
  -H "Authorization: Bearer ${apiKey || 'sk_live_...'}" \\
  -H "Content-Type: application/json" \\
  -d '{
    "items": [
      {
        "taxNumber": "1234567890",
        "name": "Tedarikçi A.Ş.",
        "period": "2024-01",
        "amount": 10000.50,
        "type": "BA"
      }
    ]
  }'`}
                    </pre>
                </div>
            </div>
        </div>
      </div>

      {/* Ready Integrations */}
      <div>
        <h3 className="font-bold text-lg text-slate-900 dark:text-white mb-4">Hazır Entegrasyonlar</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {["Logo", "Mikro", "Netsis", "Zirve", "Luca", "Paraşüt"].map((erp) => (
            <div key={erp} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col items-center gap-4 hover:border-blue-500 transition-colors cursor-pointer group">
                <div className="w-16 h-16 bg-slate-100 dark:bg-slate-800 rounded-full flex items-center justify-center text-xl font-bold text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                {erp[0]}
                </div>
                <h3 className="font-bold text-slate-700 dark:text-slate-300">{erp}</h3>
                <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-1 rounded">Yakında</span>
            </div>
            ))}
        </div>
      </div>
    </div>
  );
}
