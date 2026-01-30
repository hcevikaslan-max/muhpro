"use client";

import { useState, useEffect } from "react";
import { 
  Settings, 
  Save, 
  RefreshCw, 
  AlertCircle,
  CheckCircle2,
  Edit2,
  X,
  Trash2,
  Plus
} from "lucide-react";
import { toast } from "react-hot-toast";

interface SystemParameter {
  id: string;
  key: string;
  value: any;
  description: string;
  category: string;
  updatedAt: string;
}

export default function SystemParametersPage() {
  const [parameters, setParameters] = useState<SystemParameter[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ value: string; description: string }>({ value: "", description: "" });
  const [saving, setSaving] = useState(false);
  
  const [isAdding, setIsAdding] = useState(false);
  const [newParam, setNewParam] = useState({ key: "", value: "", description: "", category: "Calculations" });

  useEffect(() => {
    fetchParameters();
  }, []);

  const fetchParameters = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/sa/system-parameters");
      if (res.ok) {
        const data = await res.json();
        setParameters(data);
      } else {
        toast.error("Parametreler yüklenemedi.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (key: string) => {
    if (!confirm("Bu parametreyi silmek istediğinize emin misiniz?")) return;
    
    try {
        const res = await fetch(`/api/sa/system-parameters?key=${encodeURIComponent(key)}`, {
            method: "DELETE"
        });
        if (res.ok) {
            toast.success("Parametre silindi.");
            fetchParameters();
        } else {
            toast.error("Silme işlemi başarısız.");
        }
    } catch (e) {
        console.error(e);
        toast.error("Hata oluştu.");
    }
  };

  const handleCreate = async () => {
    if (!newParam.key || !newParam.value) {
        toast.error("Anahtar ve Değer alanları zorunludur.");
        return;
    }

    setSaving(true);
    try {
        let valueToSave: any;
        try {
            valueToSave = JSON.parse(newParam.value);
        } catch (e) {
             if (newParam.value.trim().startsWith("{") || newParam.value.trim().startsWith("[")) {
                 toast.error("Geçersiz JSON formatı.");
                 setSaving(false);
                 return;
             }
             valueToSave = newParam.value;
        }

        const res = await fetch("/api/sa/system-parameters", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                key: newParam.key,
                value: JSON.stringify(valueToSave),
                description: newParam.description,
                category: newParam.category
            }),
        });

        if (res.ok) {
            toast.success("Parametre oluşturuldu.");
            setIsAdding(false);
            setNewParam({ key: "", value: "", description: "", category: "Calculations" });
            fetchParameters();
        } else {
            toast.error("Oluşturma başarısız.");
        }
    } catch (e) {
        console.error(e);
        toast.error("Hata oluştu.");
    } finally {
        setSaving(false);
    }
  };

  const handleEdit = (param: SystemParameter) => {
    setEditingId(param.id);
    let valueStr = "";
    
    if (typeof param.value === 'string') {
        try {
            const parsed = JSON.parse(param.value);
            valueStr = JSON.stringify(parsed, null, 2);
        } catch {
            valueStr = param.value;
        }
    } else {
        valueStr = JSON.stringify(param.value, null, 2);
    }

    setEditForm({
      value: valueStr,
      description: param.description || ""
    });
  };

  const handleSave = async (param: SystemParameter) => {
    setSaving(true);
    try {
      let valueToSave: any;
      try {
        valueToSave = JSON.parse(editForm.value);
      } catch (e) {
        if (editForm.value.trim().startsWith("{") || editForm.value.trim().startsWith("[")) {
             toast.error("Geçersiz JSON formatı.");
             setSaving(false);
             return;
        }
        valueToSave = editForm.value;
      }

      const res = await fetch("/api/sa/system-parameters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: param.key,
          value: JSON.stringify(valueToSave),
          description: editForm.description,
          category: param.category
        }),
      });

      if (res.ok) {
        toast.success("Parametre güncellendi.");
        setEditingId(null);
        fetchParameters();
      } else {
        toast.error("Güncelleme başarısız.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex flex-col gap-8 p-8 max-w-6xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Sistem Parametreleri</h1>
          <p className="text-slate-500 dark:text-slate-400">Hesaplama sabitlerini ve sistem ayarlarını yönetin.</p>
        </div>
        <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsAdding(!isAdding)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={20} />
              Yeni Parametre
            </button>
            <button 
              onClick={fetchParameters}
              className="p-2 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 rounded-lg transition-colors"
            >
              <RefreshCw size={20} className={loading ? "animate-spin" : ""} />
            </button>
        </div>
      </div>

      {isAdding && (
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-blue-200 dark:border-blue-800 shadow-sm p-6 mb-6">
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Yeni Parametre Ekle</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Anahtar (Key)</label>
                    <input 
                        type="text" 
                        value={newParam.key}
                        onChange={(e) => setNewParam({...newParam, key: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                        placeholder="Örn: GELIR_VERGISI_DILIMLERI_2027"
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Kategori</label>
                    <input 
                        type="text" 
                        value={newParam.category}
                        onChange={(e) => setNewParam({...newParam, category: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                        placeholder="Örn: Calculations"
                    />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Değer (Value)</label>
                    <textarea 
                        value={newParam.value}
                        onChange={(e) => setNewParam({...newParam, value: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-sm h-32"
                        placeholder='JSON veya metin değeri...'
                    />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Açıklama</label>
                    <input 
                        type="text" 
                        value={newParam.description}
                        onChange={(e) => setNewParam({...newParam, description: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                        placeholder="Parametre açıklaması..."
                    />
                </div>
            </div>
            <div className="flex justify-end gap-2 mt-4">
                <button 
                    onClick={() => setIsAdding(false)}
                    className="px-4 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 rounded-lg"
                >
                    İptal
                </button>
                <button 
                    onClick={handleCreate}
                    disabled={saving}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                >
                    {saving ? "Kaydediliyor..." : "Oluştur"}
                </button>
            </div>
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Anahtar (Key)</th>
                <th className="px-6 py-4">Değer</th>
                <th className="px-6 py-4">Açıklama</th>
                <th className="px-6 py-4">Kategori</th>
                <th className="px-6 py-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-slate-500">Yükleniyor...</td>
                </tr>
              ) : (
                parameters.map((param) => (
                  <tr key={param.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 font-mono text-sm font-bold text-blue-600">
                      {param.key}
                    </td>
                    <td className="px-6 py-4">
                      {editingId === param.id ? (
                        <div className="space-y-2 min-w-[300px]">
                          <textarea
                            value={editForm.value}
                            onChange={(e) => setEditForm({ ...editForm, value: e.target.value })}
                            className="w-full h-32 px-3 py-2 text-sm font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20 resize-y"
                            placeholder="JSON veya metin değeri..."
                          />
                          <p className="text-xs text-slate-400">JSON formatında veri girebilirsiniz.</p>
                        </div>
                      ) : (
                        <div className="max-w-[300px] max-h-[100px] overflow-y-auto text-sm font-mono text-slate-600 dark:text-slate-300 whitespace-pre-wrap scrollbar-thin">
                          {typeof param.value === 'object' 
                            ? JSON.stringify(param.value, null, 2) 
                            : String(param.value).startsWith("{") || String(param.value).startsWith("[") 
                                ? JSON.stringify(JSON.parse(String(param.value)), null, 2)
                                : String(param.value)
                          }
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {editingId === param.id ? (
                        <input
                          type="text"
                          value={editForm.description}
                          onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                          className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                      ) : (
                        <span className="text-sm text-slate-600 dark:text-slate-400">{param.description}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 text-xs font-bold rounded-full bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400">
                        {param.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {editingId === param.id ? (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleSave(param)}
                            disabled={saving}
                            className="p-2 text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-lg transition-colors"
                            title="Kaydet"
                          >
                            <Save size={18} />
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            disabled={saving}
                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                            title="İptal"
                          >
                            <X size={18} />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => handleEdit(param)}
                            className="p-2 text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                            title="Düzenle"
                          >
                            <Edit2 size={18} />
                          </button>
                          <button
                            onClick={() => handleDelete(param.key)}
                            className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                            title="Sil"
                          >
                            <Trash2 size={18} />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
