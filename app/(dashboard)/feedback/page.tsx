"use client";

import { useState, useEffect } from "react";
import { 
  MessageSquare, 
  Plus, 
  Search, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  MoreHorizontal,
  X,
  Send,
  Loader2
} from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

interface Feedback {
  id: string;
  title: string;
  description: string;
  type: string;
  status: "PENDING" | "REVIEWING" | "SOLVED" | "REJECTED";
  response: string | null;
  createdAt: string;
  updatedAt: string;
}

const FEEDBACK_TYPES = [
  { id: "BUG", label: "Hata Bildirimi", color: "text-red-600 bg-red-100" },
  { id: "REQUEST", label: "Özellik İsteği", color: "text-blue-600 bg-blue-100" },
  { id: "QUESTION", label: "Soru / Destek", color: "text-purple-600 bg-purple-100" },
  { id: "OTHER", label: "Diğer", color: "text-slate-600 bg-slate-100" },
];

const STATUS_MAP = {
  PENDING: { label: "Beklemede", icon: Clock, color: "text-amber-600 bg-amber-100" },
  REVIEWING: { label: "İnceleniyor", icon: Search, color: "text-blue-600 bg-blue-100" },
  SOLVED: { label: "Çözüldü", icon: CheckCircle, color: "text-emerald-600 bg-emerald-100" },
  REJECTED: { label: "Reddedildi", icon: X, color: "text-rose-600 bg-rose-100" },
};

export default function FeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    type: "REQUEST"
  });

  useEffect(() => {
    fetchFeedbacks();
  }, []);

  const fetchFeedbacks = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/feedback");
      if (res.ok) {
        const data = await res.json();
        setFeedbacks(data);
      }
    } catch (error) {
      toast.error("Geri bildirimler yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        toast.success("Geri bildiriminiz başarıyla gönderildi");
        setIsModalOpen(false);
        setFormData({ title: "", description: "", type: "REQUEST" });
        fetchFeedbacks();
      } else {
        const errorData = await res.json();
        toast.error(errorData.details || errorData.error || "Gönderim sırasında bir hata oluştu");
      }
    } catch (error) {
      toast.error("Sunucu hatası");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="text-blue-600" />
            Geri Bildirimlerim
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            Hata bildirimleri, özellik istekleri ve sorularınızı buradan takip edebilirsiniz.
          </p>
        </div>
        <button
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-lg shadow-blue-500/20 transition-all font-bold"
        >
          <Plus size={20} />
          Yeni Geri Bildirim
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-64">
          <Loader2 className="animate-spin text-blue-600" size={32} />
        </div>
      ) : feedbacks.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 p-12 text-center">
          <div className="w-16 h-16 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mx-auto mb-4 text-slate-400">
            <MessageSquare size={32} />
          </div>
          <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Henüz geri bildiriminiz yok</h3>
          <p className="text-slate-500 max-w-sm mx-auto mb-6">
            Uygulama hakkındaki düşüncelerinizi veya karşılaştığınız hataları bizimle paylaşın.
          </p>
          <button
            onClick={() => setIsModalOpen(true)}
            className="text-blue-600 font-bold hover:underline"
          >
            İlk geri bildiriminizi gönderin
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {feedbacks.map((f) => (
            <div key={f.id} className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm hover:shadow-md transition-all">
              <div className="flex flex-col md:flex-row justify-between gap-4">
                <div className="space-y-4 flex-1">
                  <div className="flex items-center gap-3">
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      FEEDBACK_TYPES.find(t => t.id === f.type)?.color || "bg-slate-100 text-slate-600"
                    )}>
                      {FEEDBACK_TYPES.find(t => t.id === f.type)?.label}
                    </span>
                    <span className={cn(
                      "flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      STATUS_MAP[f.status].color
                    )}>
                      {(() => {
                        const StatusIcon = STATUS_MAP[f.status].icon;
                        return <StatusIcon size={12} />;
                      })()}
                      {STATUS_MAP[f.status].label}
                    </span>
                    <span className="text-xs text-slate-400">
                      {format(new Date(f.createdAt), "d MMMM yyyy HH:mm", { locale: tr })}
                    </span>
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{f.title}</h3>
                    <p className="text-slate-600 dark:text-slate-400 text-sm whitespace-pre-wrap">{f.description}</p>
                  </div>

                  {f.response && (
                    <div className="mt-4 p-4 bg-blue-50 dark:bg-blue-900/20 rounded-xl border border-blue-100 dark:border-blue-900/50">
                      <div className="flex items-center gap-2 text-blue-700 dark:text-blue-400 font-bold text-xs mb-2">
                        <CheckCircle size={14} />
                        Süper Admin Cevabı
                      </div>
                      <p className="text-slate-700 dark:text-slate-300 text-sm">{f.response}</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* New Feedback Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-xl bg-white dark:bg-slate-900 rounded-3xl shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/50">
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Yeni Geri Bildirim</h3>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600">
                <X size={20} />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Tür</label>
                <div className="grid grid-cols-2 gap-2">
                  {FEEDBACK_TYPES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setFormData({ ...formData, type: t.id })}
                      className={cn(
                        "px-4 py-2.5 rounded-xl border-2 text-xs font-bold transition-all",
                        formData.type === t.id 
                          ? "border-blue-600 bg-blue-50 text-blue-600" 
                          : "border-slate-100 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-500"
                      )}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Başlık</label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Kısaca ne hakkında olduğunu yazın"
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="space-y-2">
                <label className="text-sm font-bold text-slate-700 dark:text-slate-300">Açıklama</label>
                <textarea
                  required
                  rows={5}
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Sorunu veya talebinizi detaylandırın..."
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 hover:bg-blue-700 text-white font-bold py-4 rounded-2xl transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50"
              >
                {submitting ? <Loader2 className="animate-spin" size={20} /> : <Send size={20} />}
                Geri Bildirimi Gönder
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
