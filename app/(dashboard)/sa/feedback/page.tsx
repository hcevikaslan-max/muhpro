"use client";

import { useState, useEffect } from "react";
import { 
  MessageSquare, 
  Search, 
  Clock, 
  CheckCircle, 
  AlertCircle, 
  X,
  Send,
  Loader2,
  Filter,
  ArrowRight,
  Building2,
  User as UserIcon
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
  user: {
    name: string | null;
    email: string | null;
  };
  company?: {
    name: string;
  } | null;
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

export default function SuperAdminFeedbackPage() {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);
  const [response, setResponse] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState<string>("ALL");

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

  const handleUpdate = async (status: string) => {
    if (!selectedFeedback) return;
    setSubmitting(true);
    try {
      const res = await fetch(`/api/feedback/${selectedFeedback.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, response })
      });

      if (res.ok) {
        toast.success("Güncelleme başarılı");
        setSelectedFeedback(null);
        setResponse("");
        fetchFeedbacks();
      } else {
        toast.error("Hata oluştu");
      }
    } catch (error) {
      toast.error("Sunucu hatası");
    } finally {
      setSubmitting(false);
    }
  };

  const filteredFeedbacks = feedbacks.filter(f => {
    if (filter === "ALL") return true;
    return f.status === filter;
  });

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquare className="text-blue-600" />
            Müşteri Geri Bildirimleri
          </h1>
          <p className="text-slate-500 dark:text-slate-400">
            Müşterilerden gelen tüm hata bildirimleri, talepler ve sorular.
          </p>
        </div>
        
        <div className="flex items-center gap-2 bg-white dark:bg-slate-900 p-1 rounded-2xl border border-slate-200 dark:border-slate-800">
          {["ALL", "PENDING", "REVIEWING", "SOLVED", "REJECTED"].map((s) => (
            <button
              key={s}
              onClick={() => setFilter(s)}
              className={cn(
                "px-4 py-2 rounded-xl text-xs font-bold transition-all",
                filter === s 
                  ? "bg-blue-600 text-white shadow-lg shadow-blue-500/20" 
                  : "text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800"
              )}
            >
              {s === "ALL" ? "Tümü" : STATUS_MAP[s as keyof typeof STATUS_MAP].label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Feedback List */}
        <div className="lg:col-span-1 space-y-4 max-h-[calc(100vh-250px)] overflow-y-auto pr-2">
          {loading ? (
            <div className="flex items-center justify-center h-64">
              <Loader2 className="animate-spin text-blue-600" size={32} />
            </div>
          ) : filteredFeedbacks.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl p-12 text-center border-2 border-dashed border-slate-200 dark:border-slate-800">
              <p className="text-slate-500">Geri bildirim bulunamadı.</p>
            </div>
          ) : (
            filteredFeedbacks.map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  setSelectedFeedback(f);
                  setResponse(f.response || "");
                }}
                className={cn(
                  "w-full text-left bg-white dark:bg-slate-900 rounded-2xl border p-4 shadow-sm hover:shadow-md transition-all space-y-3",
                  selectedFeedback?.id === f.id ? "border-blue-600 ring-2 ring-blue-600/10" : "border-slate-200 dark:border-slate-800"
                )}
              >
                <div className="flex justify-between items-start">
                  <span className={cn(
                    "px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    FEEDBACK_TYPES.find(t => t.id === f.type)?.color
                  )}>
                    {FEEDBACK_TYPES.find(t => t.id === f.type)?.label}
                  </span>
                  <span className={cn(
                    "flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider",
                    STATUS_MAP[f.status].color
                  )}>
                    {(() => {
                      const StatusIcon = STATUS_MAP[f.status].icon;
                      return <StatusIcon size={10} />;
                    })()}
                    {STATUS_MAP[f.status].label}
                  </span>
                </div>
                <div>
                  <h4 className="font-bold text-slate-900 dark:text-white line-clamp-1">{f.title}</h4>
                  <p className="text-slate-500 text-xs line-clamp-2">{f.description}</p>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <div className="flex flex-col gap-0.5">
                    <div className="flex items-center gap-1">
                      <UserIcon size={10} />
                      {f.user.name || "İsimsiz"}
                    </div>
                    {f.company && (
                      <div className="flex items-center gap-1 text-slate-400/80">
                        <Building2 size={10} />
                        {f.company.name}
                      </div>
                    )}
                  </div>
                  <span>{format(new Date(f.createdAt), "d MMM", { locale: tr })}</span>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Feedback Detail & Action */}
        <div className="lg:col-span-2">
          {selectedFeedback ? (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-xl h-full flex flex-col">
              <div className="p-6 border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 dark:bg-blue-900/30 rounded-xl flex items-center justify-center text-blue-600">
                    <MessageSquare size={20} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 dark:text-white">Geri Bildirim Detayı</h3>
                    <p className="text-xs text-slate-500">{selectedFeedback.id}</p>
                  </div>
                </div>
                <button onClick={() => setSelectedFeedback(null)} className="p-2 text-slate-400 hover:text-slate-600">
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 space-y-8 flex-1 overflow-y-auto">
                {/* User Info */}
                <div className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
                  <div className="w-12 h-12 bg-white dark:bg-slate-900 rounded-full flex items-center justify-center text-slate-400 border border-slate-200 dark:border-slate-700">
                    <UserIcon size={24} />
                  </div>
                  <div>
                    <div className="font-bold text-slate-900 dark:text-white">{selectedFeedback.user.name}</div>
                    <div className="text-sm text-slate-500">{selectedFeedback.user.email}</div>
                    {selectedFeedback.company && (
                      <div className="flex items-center gap-1.5 mt-1 text-xs text-blue-600 font-medium">
                        <Building2 size={12} />
                        {selectedFeedback.company.name}
                      </div>
                    )}
                  </div>
                  <div className="ml-auto text-right">
                    <div className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Tarih</div>
                    <div className="text-sm text-slate-700 dark:text-slate-300">
                      {format(new Date(selectedFeedback.createdAt), "d MMMM yyyy HH:mm", { locale: tr })}
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div>
                    <span className={cn(
                      "px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider mb-2 inline-block",
                      FEEDBACK_TYPES.find(t => t.id === selectedFeedback.type)?.color
                    )}>
                      {FEEDBACK_TYPES.find(t => t.id === selectedFeedback.type)?.label}
                    </span>
                    <h2 className="text-xl font-bold text-slate-900 dark:text-white">{selectedFeedback.title}</h2>
                  </div>
                  <p className="text-slate-600 dark:text-slate-400 whitespace-pre-wrap leading-relaxed">
                    {selectedFeedback.description}
                  </p>
                </div>

                <div className="pt-6 border-t border-slate-100 dark:border-slate-800 space-y-4">
                  <h4 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                    <Send size={18} className="text-blue-600" />
                    Cevap Yazın
                  </h4>
                  <textarea
                    rows={6}
                    value={response}
                    onChange={(e) => setResponse(e.target.value)}
                    placeholder="Müşteriye verilecek cevabı buraya yazın..."
                    className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-2xl outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                  
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    <button
                      onClick={() => handleUpdate("REVIEWING")}
                      disabled={submitting}
                      className="px-4 py-3 rounded-xl border-2 border-blue-100 text-blue-600 font-bold text-xs hover:bg-blue-50 transition-all flex items-center justify-center gap-2"
                    >
                      <Search size={14} />
                      İnceleniyor
                    </button>
                    <button
                      onClick={() => handleUpdate("SOLVED")}
                      disabled={submitting}
                      className="px-4 py-3 rounded-xl border-2 border-emerald-100 text-emerald-600 font-bold text-xs hover:bg-emerald-50 transition-all flex items-center justify-center gap-2"
                    >
                      <CheckCircle size={14} />
                      Çözüldü
                    </button>
                    <button
                      onClick={() => handleUpdate("REJECTED")}
                      disabled={submitting}
                      className="px-4 py-3 rounded-xl border-2 border-rose-100 text-rose-600 font-bold text-xs hover:bg-rose-50 transition-all flex items-center justify-center gap-2"
                    >
                      <X size={14} />
                      Reddet
                    </button>
                    <button
                      onClick={() => handleUpdate(selectedFeedback.status)}
                      disabled={submitting || !response}
                      className="px-4 py-3 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 transition-all flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20"
                    >
                      {submitting ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
                      Sadece Cevapla
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800 h-full flex flex-col items-center justify-center p-12 text-center text-slate-400">
              <div className="w-20 h-20 bg-slate-50 dark:bg-slate-800 rounded-full flex items-center justify-center mb-6">
                <MessageSquare size={40} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Detayları görüntülemek için bir geri bildirim seçin</h3>
              <p className="max-w-xs mx-auto">Sol taraftaki listeden bir bildirim seçerek detaylarını görebilir ve cevaplayabilirsiniz.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
