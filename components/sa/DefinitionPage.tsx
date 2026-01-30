"use client";

import { useState, useEffect } from "react";
import { 
  Save, 
  RefreshCw, 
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

interface DefinitionPageProps {
  title: string;
  description: string;
  category: string;
  keyPrefix: string;
}

export default function DefinitionPage({ title, description, category, keyPrefix }: DefinitionPageProps) {
  const [parameters, setParameters] = useState<SystemParameter[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<{ value: string; description: string }>({ value: "", description: "" });
  const [saving, setSaving] = useState(false);
  
  const [isAdding, setIsAdding] = useState(false);
  const [newParam, setNewParam] = useState({ key: "", value: "", description: "" });

  useEffect(() => {
    fetchParameters();
  }, [category]);

  const fetchParameters = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/sa/system-parameters?category=${category}`);
      if (res.ok) {
        const data = await res.json();
        setParameters(data);
      } else {
        toast.error("Tanımlar yüklenemedi.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (key: string) => {
    if (!confirm("Bu tanımı silmek istediğinize emin misiniz?")) return;
    
    try {
        const res = await fetch(`/api/sa/system-parameters?key=${encodeURIComponent(key)}`, {
            method: "DELETE"
        });
        if (res.ok) {
            toast.success("Tanım silindi.");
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
        toast.error("Kod ve Değer alanları zorunludur.");
        return;
    }

    const fullKey = `${keyPrefix}_${newParam.key.toUpperCase()}`;

    setSaving(true);
    try {
        const res = await fetch("/api/sa/system-parameters", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                key: fullKey,
                value: newParam.value,
                description: newParam.description,
                category: category
            }),
        });

        if (res.ok) {
            toast.success("Tanım oluşturuldu.");
            setIsAdding(false);
            setNewParam({ key: "", value: "", description: "" });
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
    setEditForm({
      value: typeof param.value === 'string' ? param.value : JSON.stringify(param.value),
      description: param.description || ""
    });
  };

  const handleSave = async (param: SystemParameter) => {
    setSaving(true);
    try {
      const res = await fetch("/api/sa/system-parameters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          key: param.key,
          value: editForm.value,
          description: editForm.description,
          category: category
        }),
      });

      if (res.ok) {
        toast.success("Tanım güncellendi.");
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
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h1>
          <p className="text-slate-500 dark:text-slate-400">{description}</p>
        </div>
        <div className="flex items-center gap-2">
            <button 
              onClick={() => setIsAdding(!isAdding)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={20} />
              Yeni Tanım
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
            <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-4">Yeni Tanım Ekle</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Kod (Örn: 20, 18, vb.)</label>
                    <input 
                        type="text" 
                        value={newParam.key}
                        onChange={(e) => setNewParam({...newParam, key: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                        placeholder="Tanım kodu..."
                    />
                </div>
                <div>
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Değer (Oran vb.)</label>
                    <input 
                        type="text" 
                        value={newParam.value}
                        onChange={(e) => setNewParam({...newParam, value: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                        placeholder="Değer..."
                    />
                </div>
                <div className="md:col-span-2">
                    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">Açıklama</label>
                    <input 
                        type="text" 
                        value={newParam.description}
                        onChange={(e) => setNewParam({...newParam, description: e.target.value})}
                        className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                        placeholder="Açıklama..."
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
                <th className="px-6 py-4">Kod</th>
                <th className="px-6 py-4">Değer</th>
                <th className="px-6 py-4">Açıklama</th>
                <th className="px-6 py-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-slate-500">Yükleniyor...</td>
                </tr>
              ) : (
                parameters.map((param) => (
                  <tr key={param.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                    <td className="px-6 py-4 font-mono text-sm font-bold text-blue-600">
                      {param.key.replace(`${keyPrefix}_`, '')}
                    </td>
                    <td className="px-6 py-4">
                      {editingId === param.id ? (
                        <input
                          type="text"
                          value={editForm.value}
                          onChange={(e) => setEditForm({ ...editForm, value: e.target.value })}
                          className="w-full px-3 py-2 text-sm bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                        />
                      ) : (
                        <span className="text-sm font-mono text-slate-600 dark:text-slate-300">
                          {typeof param.value === 'object' ? JSON.stringify(param.value) : String(param.value)}
                        </span>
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
