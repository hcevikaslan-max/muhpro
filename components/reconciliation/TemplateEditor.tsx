
"use client";

import { useState, useEffect } from "react";
import { 
  Save, 
  RotateCcw, 
  Plus, 
  Trash2, 
  Check,
  AlertCircle,
  Loader2,
  FileText,
  Eye
} from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@/lib/utils";

interface TemplateContent {
  shortName: string;
  intro: string;
  notes: string[];
}

interface TemplateEditorProps {
  isSystem?: boolean;
}

const TEMPLATE_TYPES = [
  { id: "BA", label: "BA ŞABLONLARI" },
  { id: "BS", label: "BS ŞABLONLARI" },
  { id: "CARI", label: "CARİ ŞABLONLAR" },
  { id: "BAKIYESIZ", label: "BAKİYESİZ" },
];

const PLACEHOLDERS = [
  { tag: "%DONEM%", desc: "Dönem (Ocak 2024)" },
  { tag: "%TUTAR%", desc: "Bakiye Tutarı" },
  { tag: "%PARABIRIMI%", desc: "Para Birimi (TL, USD)" },
  { tag: "%BORCALACAK%", desc: "Borç/Alacak Durumu" },
];

export default function TemplateEditor({ isSystem = false }: TemplateEditorProps) {
  const [selectedType, setSelectedType] = useState("BAKIYESIZ");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [content, setContent] = useState<TemplateContent>({
    shortName: "",
    intro: "",
    notes: []
  });

  useEffect(() => {
    fetchTemplate(selectedType);
  }, [selectedType]);

  const fetchTemplate = async (type: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/reconciliation-templates?type=${type}&isSystem=${isSystem}`);
      if (res.ok) {
        const data = await res.json();
        setContent(data);
      } else {
        toast.error("Şablon yüklenemedi.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/reconciliation-templates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: selectedType,
          content: content,
          isSystem: isSystem
        }),
      });

      if (res.ok) {
        toast.success("Şablon başarıyla kaydedildi.");
      } else {
        toast.error("Kaydetme başarısız.");
      }
    } catch (error) {
      console.error(error);
      toast.error("Bir hata oluştu.");
    } finally {
      setSaving(false);
    }
  };

  const addNote = () => {
    setContent(prev => ({
      ...prev,
      notes: [...prev.notes, ""]
    }));
  };

  const removeNote = (index: number) => {
    setContent(prev => ({
      ...prev,
      notes: prev.notes.filter((_, i) => i !== index)
    }));
  };

  const updateNote = (index: number, value: string) => {
    const newNotes = [...content.notes];
    newNotes[index] = value;
    setContent(prev => ({
      ...prev,
      notes: newNotes
    }));
  };

  const insertPlaceholder = (tag: string, field: 'intro' | number) => {
    if (field === 'intro') {
      setContent(prev => ({ ...prev, intro: prev.intro + tag }));
    } else {
      updateNote(field, content.notes[field] + tag);
    }
  };

  // Preview replacement helper
  const getPreviewText = (text: string) => {
    return text
      .replace(/%DONEM%/g, "Ocak 2024")
      .replace(/%TUTAR%/g, "150.000,00")
      .replace(/%PARABIRIMI%/g, "TL")
      .replace(/%BORCALACAK%/g, "Borçlu");
  };

  return (
    <div className="flex h-[calc(100vh-100px)] gap-6">
      {/* Sidebar */}
      <div className="w-64 flex-shrink-0 flex flex-col gap-2">
        {TEMPLATE_TYPES.map((type) => (
          <button
            key={type.id}
            onClick={() => setSelectedType(type.id)}
            className={cn(
              "p-4 text-left rounded-xl transition-all font-medium flex items-center justify-between",
              selectedType === type.id
                ? "bg-blue-600 text-white shadow-lg shadow-blue-200 dark:shadow-blue-900/20"
                : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50"
            )}
          >
            {type.label}
            {selectedType === type.id && <Check size={18} />}
          </button>
        ))}
        
        <div className="mt-auto p-4 bg-blue-50 dark:bg-blue-900/10 rounded-xl">
          <h4 className="text-xs font-bold text-blue-800 dark:text-blue-300 mb-2 uppercase tracking-wider">Değişkenler</h4>
          <div className="flex flex-wrap gap-2">
            {PLACEHOLDERS.map(p => (
              <div key={p.tag} className="group relative">
                <code 
                  className="px-2 py-1 bg-white dark:bg-slate-800 border border-blue-200 dark:border-blue-800 rounded text-xs text-blue-600 dark:text-blue-400 cursor-copy hover:bg-blue-100 transition-colors"
                  onClick={() => {
                    navigator.clipboard.writeText(p.tag);
                    toast.success("Kopyalandı");
                  }}
                  title={p.desc}
                >
                  {p.tag}
                </code>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex gap-6 min-h-0">
        {/* Editor Form */}
        <div className="flex-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
            <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <FileText size={18} className="text-blue-600" />
              Şablon Düzenle: {TEMPLATE_TYPES.find(t => t.id === selectedType)?.label}
            </h3>
            {loading && <Loader2 size={18} className="animate-spin text-slate-400" />}
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                Şablon Kısa Adı
              </label>
              <input
                type="text"
                value={content.shortName}
                onChange={(e) => setContent({ ...content, shortName: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                placeholder="Örn: STANDART BAKİYESİZ"
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Giriş Metni
                </label>
                <span className="text-xs text-slate-400">{content.intro.length}/500</span>
              </div>
              <textarea
                value={content.intro}
                onChange={(e) => setContent({ ...content, intro: e.target.value })}
                className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none transition-all min-h-[120px] resize-y"
                placeholder="Giriş metnini buraya yazın..."
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-4">
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">
                  Not Satırları
                </label>
                <button
                  onClick={addNote}
                  className="text-xs flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-600 rounded hover:bg-blue-100 transition-colors"
                >
                  <Plus size={14} />
                  Satır Ekle
                </button>
              </div>
              
              <div className="space-y-3">
                {content.notes.map((note, index) => (
                  <div key={index} className="flex gap-2 group">
                    <textarea
                      value={note}
                      onChange={(e) => updateNote(index, e.target.value)}
                      className="flex-1 px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none transition-all resize-none h-[60px]"
                      placeholder={`Not satırı ${index + 1}...`}
                    />
                    <button
                      onClick={() => removeNote(index)}
                      className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                ))}
                
                {content.notes.length === 0 && (
                  <div className="text-center py-8 border-2 border-dashed border-slate-100 dark:border-slate-800 rounded-xl text-slate-400 text-sm">
                    Henüz not satırı eklenmemiş.
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex justify-end gap-3">
             {isSystem && (
                 <div className="flex items-center gap-2 mr-auto text-amber-600 text-xs font-medium px-3 py-1 bg-amber-50 rounded-full border border-amber-100">
                    <AlertCircle size={14} />
                    Sistem Varsayılanı Düzenleniyor
                 </div>
             )}
            <button
              onClick={() => fetchTemplate(selectedType)}
              className="px-4 py-2 text-slate-600 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800 rounded-lg transition-colors flex items-center gap-2"
            >
              <RotateCcw size={18} />
              Sıfırla
            </button>
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 shadow-lg shadow-blue-600/20"
            >
              {saving ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />}
              {isSystem ? "Varsayılan Olarak Kaydet" : "Şablonu Kaydet"}
            </button>
          </div>
        </div>

        {/* Live Preview */}
        <div className="w-[500px] bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden shadow-xl">
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex items-center justify-between">
            <h3 className="font-bold text-slate-800 dark:text-white flex items-center gap-2">
              <Eye size={18} className="text-emerald-500" />
              Canlı Önizleme
            </h3>
            <span className="text-xs px-2 py-1 bg-slate-200 dark:bg-slate-700 rounded text-slate-600 dark:text-slate-300">A4</span>
          </div>
          
          <div className="flex-1 overflow-y-auto p-8 bg-slate-100 dark:bg-slate-950">
            <div className="bg-white text-slate-900 shadow-sm p-8 min-h-[600px] text-sm leading-relaxed relative mx-auto max-w-full">
              {/* Header */}
              <div className="flex justify-between items-start mb-12 border-b-2 border-slate-900 pb-4">
                <div className="border-2 border-slate-900 p-4 text-center min-w-[200px]">
                  <h1 className="text-xl font-bold uppercase tracking-wider">Mutabakat Mektubu</h1>
                  <p className="text-xs mt-1 font-mono">Referans Kodu: TMPL-001</p>
                </div>
                <div className="w-20 h-20 bg-slate-900 text-white flex items-center justify-center text-[10px] text-center p-1">
                  QR CODE
                </div>
              </div>

              {/* Body */}
              <div className="mb-8">
                <div className="flex justify-between mb-8">
                    <p className="font-bold">Sayın, ÖRNEK FİRMA A.Ş.</p>
                    <p className="font-bold">TARİH: 28 Ocak 2026</p>
                </div>
                
                <p className="mb-8 text-justify">
                  {content.intro ? getPreviewText(content.intro) : <span className="text-slate-300 italic">Giriş metni buraya gelecek...</span>}
                </p>

                <h2 className="text-xl text-blue-800 border-b border-blue-200 pb-2 mb-4 font-serif">Mutabakat Notları</h2>
                
                <ol className="list-decimal list-inside space-y-2 pl-2">
                  {content.notes.length > 0 ? (
                    content.notes.map((note, i) => (
                        <li key={i} className="pl-2">
                            {getPreviewText(note)}
                        </li>
                    ))
                  ) : (
                    <li className="text-slate-300 italic list-none">Notlar buraya listelenecek...</li>
                  )}
                </ol>
              </div>

              {/* Footer */}
              <div className="mt-24 pt-8 border-t-2 border-slate-900">
                <div className="grid grid-cols-2 gap-8">
                    <div>
                        <p className="font-bold mb-4">GÖNDEREN YETKİLİ</p>
                        <div className="h-20 border-b border-slate-300 mb-2"></div>
                        <p className="text-xs">İmza / Kaşe</p>
                    </div>
                    <div className="text-xs space-y-1">
                        <p><span className="font-bold">Ticaret Sicil No:</span> 123456-0</p>
                        <p><span className="font-bold">Adres:</span> Örnek Mah. Örnek Sok. No:1 İstanbul</p>
                        <p><span className="font-bold">Vergi No:</span> 1234567890</p>
                    </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
