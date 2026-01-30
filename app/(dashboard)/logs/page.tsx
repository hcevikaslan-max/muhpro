"use client";

import { useState, useEffect } from "react";
import { 
  ClipboardList, 
  Search, 
  Filter, 
  Calendar, 
  User as UserIcon, 
  Building2,
  ChevronDown,
  Clock,
  Eye,
  Plus,
  Edit2,
  Trash2
} from "lucide-react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { tr } from "date-fns/locale";

interface AuditLog {
  id: string;
  userId: string;
  companyId: string | null;
  module: string;
  action: string;
  recordId: string | null;
  oldValue: any;
  newValue: any;
  description: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: string;
  user: {
    name: string | null;
    email: string | null;
  };
  company: {
    name: string;
  } | null;
}

export default function LogsPage() {
  const { data: session } = useSession();
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [filters, setFilters] = useState({
    module: "",
    action: "",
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
      if (filters.module) query.append("module", filters.module);
      if (filters.action) query.append("action", filters.action);

      const res = await fetch(`/api/logs?${query.toString()}`);
      if (res.ok) {
        const data = await res.json();
        setLogs(data);
      }
    } catch (error) {
      console.error("Logs loading error:", error);
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case "CREATE": return "text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20";
      case "UPDATE": return "text-amber-600 bg-amber-50 dark:bg-amber-900/20";
      case "DELETE": return "text-red-600 bg-red-50 dark:bg-red-900/20";
      case "LOGIN": return "text-blue-600 bg-blue-50 dark:bg-blue-900/20";
      case "LOGOUT": return "text-slate-600 bg-slate-50 dark:bg-slate-900/20";
      default: return "text-slate-600 bg-slate-50 dark:bg-slate-900/20";
    }
  };

  const translateModule = (module: string) => {
    const modules: Record<string, string> = {
      "PERSONNEL": "Personel",
      "RECONCILIATION": "Mutabakat",
      "CONTACT": "Rehber",
      "VEHICLE": "Araç",
      "USER": "Kullanıcı",
      "COMPANY": "Şirket",
      "BRANCH": "Şube",
      "MAINTENANCE": "Bakım",
      "FUEL": "Akaryakıt",
      "PURCHASING": "Faturalar",
    };
    return modules[module] || module;
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
              <ClipboardList size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">İşlem Kayıtları</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Sistem üzerindeki tüm değişikliklerin geçmişi</p>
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
                value={filters.module}
                onChange={(e) => setFilters(prev => ({ ...prev, module: e.target.value }))}
              >
                <option value="">Tüm Modüller</option>
                <option value="PERSONNEL">Personel</option>
                <option value="VEHICLE">Araç</option>
                <option value="CONTACT">Rehber</option>
                <option value="RECONCILIATION">Mutabakat</option>
                <option value="FINANCE">Finans</option>
                <option value="PURCHASING">Faturalar</option>
                <option value="USER">Kullanıcı</option>
              </select>
            </div>
          </div>

          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select
                className="w-full pl-10 pr-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-600/50 appearance-none"
                value={filters.action}
                onChange={(e) => setFilters(prev => ({ ...prev, action: e.target.value }))}
              >
                <option value="">Tüm İşlemler</option>
                <option value="CREATE">Ekleme</option>
                <option value="UPDATE">Güncelleme</option>
                <option value="DELETE">Silme</option>
                <option value="LOGIN">Giriş</option>
                <option value="LOGOUT">Çıkış</option>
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
            <ClipboardList size={48} className="mb-4 opacity-20" />
            <p>Hiç kayıt bulunamadı.</p>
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
                      getActionColor(log.action)
                    )}>
                      {log.action === "CREATE" && <Plus size={20} />}
                      {log.action === "UPDATE" && <Edit2 size={20} />}
                      {log.action === "DELETE" && <Trash2 size={20} />}
                      {(log.action === "LOGIN" || log.action === "LOGOUT") && <Clock size={20} />}
                    </div>
                    
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <span className={cn(
                          "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                          getActionColor(log.action)
                        )}>
                          {log.action}
                        </span>
                        <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                          {translateModule(log.module)}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-slate-900 dark:text-white truncate">
                        {log.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 md:gap-8 border-t md:border-t-0 pt-4 md:pt-0">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <UserIcon size={14} />
                      <span>{log.user.name || log.user.email}</span>
                    </div>
                    
                    {log.company && (
                      <div className="flex items-center gap-2 text-xs text-slate-500">
                        <Building2 size={14} />
                        <span>{log.company.name}</span>
                      </div>
                    )}

                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      <Clock size={14} />
                      <span>{format(new Date(log.createdAt), "d MMMM yyyy HH:mm", { locale: tr })}</span>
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
                    <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                      {log.oldValue && (
                        <div className="space-y-2">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Eski Değer</h4>
                          <pre className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] overflow-auto max-h-40 custom-scrollbar">
                            {JSON.stringify(log.oldValue, null, 2)}
                          </pre>
                        </div>
                      )}
                      {log.newValue && (
                        <div className="space-y-2">
                          <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Yeni Değer</h4>
                          <pre className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg text-[10px] overflow-auto max-h-40 custom-scrollbar">
                            {JSON.stringify(log.newValue, null, 2)}
                          </pre>
                        </div>
                      )}
                    </div>
                    {(!log.oldValue && !log.newValue) && (
                      <p className="mt-4 text-xs text-slate-500 italic">Bu işlem için detaylı veri kaydı bulunmuyor.</p>
                    )}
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
