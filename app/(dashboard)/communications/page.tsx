"use client";

import { useState, useEffect } from "react";
import { 
  Mail, 
  MessageSquare, 
  Search, 
  Filter, 
  Calendar, 
  Clock, 
  Eye, 
  CheckCircle2, 
  XCircle,
  ExternalLink,
  ChevronDown,
  Info
} from "lucide-react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

interface CommunicationLog {
  id: string;
  companyId: string;
  type: string;
  sender: string;
  receiver: string;
  subject: string | null;
  content: string;
  status: string;
  metadata: any;
  createdAt: string;
}

export default function CommunicationsPage() {
  const { data: session } = useSession();
  const [logs, setLogs] = useState<CommunicationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<CommunicationLog | null>(null);
  const [filters, setFilters] = useState({
    type: "",
    status: "",
  });

  useEffect(() => {
    if (session) {
      fetchLogs();
    }
  }, [session, session?.user?.activeCompanyId, filters]);

  const fetchLogs = async () => {
    try {
      setLoading(true);
      const query = new URLSearchParams();
      if (filters.type) query.append("type", filters.type);
      if (filters.status) query.append("status", filters.status);

      const res = await fetch(`/api/communications?${query.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (error) {
      console.error("Communication logs loading error:", error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "SENT": return <CheckCircle2 size={16} className="text-emerald-500" />;
      case "FAILED": return <XCircle size={16} className="text-red-500" />;
      case "DELIVERED": return <CheckCircle2 size={16} className="text-blue-500" />;
      default: return <Clock size={16} className="text-slate-400" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "SENT": return "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20";
      case "FAILED": return "text-red-600 bg-red-50 dark:bg-red-900/20";
      case "DELIVERED": return "text-blue-600 bg-blue-50 dark:bg-blue-900/20";
      default: return "text-slate-600 bg-slate-50 dark:bg-slate-900/20";
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
              <Mail size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">İletişim Kayıtları</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Giden e-posta ve WhatsApp mesajlarının geçmişi</p>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select
                className="w-full pl-10 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/50 appearance-none"
                value={filters.type}
                onChange={(e) => setFilters(prev => ({ ...prev, type: e.target.value }))}
              >
                <option value="">Tüm Türler</option>
                <option value="EMAIL">E-posta</option>
                <option value="WHATSAPP">WhatsApp</option>
              </select>
            </div>
          </div>

          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select
                className="w-full pl-10 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/50 appearance-none"
                value={filters.status}
                onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              >
                <option value="">Tüm Durumlar</option>
                <option value="SENT">Gönderildi</option>
                <option value="FAILED">Hata</option>
                <option value="DELIVERED">İletildi</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-auto p-6 custom-scrollbar">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        ) : logs.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-64 text-slate-500">
            <Info size={48} className="mb-4 opacity-20" />
            <p>Hiç iletişim kaydı bulunamadı.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {logs.map((log) => (
              <div 
                key={log.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden hover:shadow-md transition-shadow"
              >
                <div className="p-4 flex flex-col md:flex-row md:items-center gap-4">
                  <div className="flex items-center gap-4 flex-1">
                    <div className={cn(
                      "w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0",
                      log.type === "EMAIL" ? "bg-blue-50 text-blue-600 dark:bg-blue-900/20" : "bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20"
                    )}>
                      {log.type === "EMAIL" ? <Mail size={20} /> : <MessageSquare size={20} />}
                    </div>
                    
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                          getStatusColor(log.status)
                        )}>
                          {log.status === "SENT" ? "Gönderildi" : log.status === "FAILED" ? "Hata" : log.status}
                        </span>
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          {log.type === "EMAIL" ? "E-posta" : "WhatsApp"}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {log.subject || log.receiver}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 md:gap-8 border-t md:border-t-0 pt-4 md:pt-0">
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Alıcı</span>
                      <span className="text-xs text-slate-600 dark:text-slate-300">{log.receiver}</span>
                    </div>
                    
                    <div className="flex flex-col">
                      <span className="text-[10px] text-slate-400 uppercase font-bold tracking-tighter">Tarih</span>
                      <span className="text-xs text-slate-600 dark:text-slate-300">
                        {format(new Date(log.createdAt), "d MMM yyyy HH:mm", { locale: tr })}
                      </span>
                    </div>

                    <button
                      onClick={() => setSelectedLog(selectedLog?.id === log.id ? null : log)}
                      className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-900/20 rounded-lg transition-colors"
                    >
                      <Eye size={18} />
                    </button>
                  </div>
                </div>

                {selectedLog?.id === log.id && (
                  <div className="px-4 pb-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
                    <div className="mt-4 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                          <p className="text-xs text-slate-400 mb-1">Gönderen</p>
                          <p className="text-sm font-medium">{log.sender}</p>
                        </div>
                        <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                          <p className="text-xs text-slate-400 mb-1">Durum Detayı</p>
                          <div className="flex items-center gap-2">
                            {getStatusIcon(log.status)}
                            <p className="text-sm font-medium">{log.status}</p>
                          </div>
                        </div>
                      </div>

                      <div className="p-4 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800">
                        <p className="text-xs text-slate-400 mb-2 font-bold uppercase tracking-wider">İçerik</p>
                        {log.type === "EMAIL" ? (
                          <div 
                            className="text-sm prose dark:prose-invert max-w-none overflow-auto max-h-[400px] custom-scrollbar"
                            dangerouslySetInnerHTML={{ __html: log.content }}
                          />
                        ) : (
                          <p className="text-sm whitespace-pre-wrap">{log.content}</p>
                        )}
                      </div>

                      {log.metadata && Object.keys(log.metadata).length > 0 && (
                        <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-lg">
                          <p className="text-[10px] text-slate-400 mb-2 font-bold uppercase tracking-wider">Teknik Detaylar</p>
                          <pre className="text-[10px] overflow-auto">
                            {JSON.stringify(log.metadata, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
