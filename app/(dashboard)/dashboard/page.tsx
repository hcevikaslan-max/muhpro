"use client";

import { 
  Users, 
  FileCheck, 
  Clock, 
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  ShieldCheck,
  TrendingUp,
  ArrowRight,
  Zap,
  Calendar,
  MessageSquare,
  CreditCard,
  Target,
  Activity
} from "lucide-react";
import { useSession } from "next-auth/react";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import Link from "next/link";

export default function DashboardPage() {
  const { data: session } = useSession();
  const [usage, setUsage] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/usage")
      .then(res => res.json())
      .then(data => {
        setUsage(data);
        setLoading(false);
      })
      .catch(err => console.error("Failed to fetch usage:", err));
  }, []);

  const stats = [
    {
      label: "Toplam Rehber",
      value: "1,284",
      change: "+12.5%",
      trend: "up",
      icon: Users,
      color: "text-indigo-600",
      bg: "bg-indigo-50 dark:bg-indigo-950/30",
      description: "Son 30 günde yeni eklenenler"
    },
    {
      label: "Aktif Mutabakatlar",
      value: "42",
      change: "+4.3%",
      trend: "up",
      icon: FileCheck,
      color: "text-violet-600",
      bg: "bg-violet-50 dark:bg-violet-950/30",
      description: "Devam eden süreçler"
    },
    {
      label: "Bekleyen Onaylar",
      value: "12",
      change: "-2.1%",
      trend: "down",
      icon: Clock,
      color: "text-amber-600",
      bg: "bg-amber-50 dark:bg-amber-950/30",
      description: "Sizin onayınızı bekleyenler"
    },
    {
      label: "Eksik Bilgiler",
      value: "5",
      change: "0%",
      trend: "neutral",
      icon: AlertCircle,
      color: "text-rose-600",
      bg: "bg-rose-50 dark:bg-rose-950/30",
      description: "Tamamlanması gerekenler"
    },
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin" />
          <p className="text-slate-500 font-medium animate-pulse">Veriler yükleniyor...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-10 pb-10">
      {/* Header Section */}
      <div className="relative overflow-hidden rounded-3xl bg-[#0f172a] p-8 md:p-12 shadow-2xl">
        <div className="absolute top-0 right-0 w-1/2 h-full bg-gradient-to-l from-indigo-600/20 to-transparent pointer-events-none" />
        <div className="absolute -top-24 -right-24 w-64 h-64 bg-violet-600/20 rounded-full blur-3xl pointer-events-none" />
        
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-4">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-wider">
              <Activity size={14} />
              Sistem Durumu: Aktif
            </div>
            <h1 className="text-3xl md:text-4xl font-black text-white tracking-tight">
              Hoş geldin, <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-violet-400">{session?.user?.name || "Kullanıcı"}</span>
            </h1>
            <p className="text-slate-400 max-w-md text-lg">
              İşletmenizin mutabakat ve takip süreçlerini tek bir merkezden yönetin. İşte bugünkü özetiniz.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-4">
            {usage && (
              <div className="flex items-center gap-6 px-6 py-4 bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl">
                <div className="flex flex-col">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Plan</span>
                  <span className="text-lg font-black text-white">{usage.planName || "Standart"}</span>
                </div>
                <div className="h-10 w-px bg-white/10" />
                <div className="flex flex-col text-right">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Kalan Süre</span>
                  <span className="text-lg font-black text-indigo-400">
                    {usage.endDate ? `${Math.ceil((new Date(usage.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))} Gün` : "-"}
                  </span>
                </div>
              </div>
            )}
            <button className="group flex items-center justify-center gap-3 bg-gradient-to-r from-indigo-600 to-violet-600 hover:from-indigo-500 hover:to-violet-500 text-white px-6 py-4 rounded-2xl font-bold transition-all shadow-xl shadow-indigo-600/20 transform hover:-translate-y-1">
              <Plus size={20} className="group-hover:rotate-90 transition-transform duration-300" />
              Yeni Mutabakat Başlat
            </button>
          </div>
        </div>
      </div>

      {/* Usage Progress Cards */}
      {usage && usage.usage && usage.limits && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="group p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none hover:border-indigo-500/30 transition-all">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 rounded-2xl group-hover:scale-110 transition-transform">
                  <Users size={24} />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white">Personel Kotası</h3>
                  <p className="text-xs text-slate-500">Kayıtlı aktif personel sayısı</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-slate-900 dark:text-white">
                  {usage.usage.personnel}
                </span>
                <span className="text-sm font-bold text-slate-400"> / {usage.limits.personnel}</span>
              </div>
            </div>
            <div className="relative w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div 
                className={cn(
                  "absolute inset-y-0 left-0 rounded-full transition-all duration-1000 ease-out bg-gradient-to-r",
                  (usage.usage.personnel / usage.limits.personnel) > 0.9 ? "from-rose-500 to-orange-500" : "from-indigo-600 to-violet-600"
                )}
                style={{ width: `${Math.min(100, (usage.usage.personnel / usage.limits.personnel) * 100)}%` }}
              />
            </div>
          </div>

          <div className="group p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none hover:border-violet-500/30 transition-all">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-4">
                <div className="p-3 bg-violet-50 dark:bg-violet-900/20 text-violet-600 rounded-2xl group-hover:scale-110 transition-transform">
                  <TrendingUp size={24} />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 dark:text-white">Mutabakat Kotası</h3>
                  <p className="text-xs text-slate-500">Aylık toplam işlem hacmi</p>
                </div>
              </div>
              <div className="text-right">
                <span className="text-2xl font-black text-slate-900 dark:text-white">
                  {usage.usage.reconciliation}
                </span>
                <span className="text-sm font-bold text-slate-400"> / {usage.limits.reconciliation}</span>
              </div>
            </div>
            <div className="relative w-full h-3 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
              <div 
                className={cn(
                  "absolute inset-y-0 left-0 rounded-full transition-all duration-1000 ease-out bg-gradient-to-r",
                  (usage.usage.reconciliation / usage.limits.reconciliation) > 0.9 ? "from-rose-500 to-orange-500" : "from-violet-600 to-fuchsia-600"
                )}
                style={{ width: `${Math.min(100, (usage.usage.reconciliation / usage.limits.reconciliation) * 100)}%` }}
              />
            </div>
          </div>
        </div>
      )}

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="relative group p-6 rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none hover:shadow-2xl transition-all overflow-hidden">
            <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-slate-100/50 to-transparent dark:from-white/5 rounded-bl-full pointer-events-none" />
            
            <div className="flex items-center justify-between mb-6 relative z-10">
              <div className={`p-4 rounded-2xl ${stat.bg} ${stat.color} group-hover:scale-110 transition-transform duration-300`}>
                <stat.icon size={28} />
              </div>
              <div className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-black ${
                stat.trend === 'up' ? 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/20' : 
                stat.trend === 'down' ? 'bg-rose-50 text-rose-600 dark:bg-rose-900/20' : 
                'bg-slate-50 text-slate-400 dark:bg-slate-800'
              }`}>
                {stat.trend === 'up' ? <ArrowUpRight size={14} /> : stat.trend === 'down' ? <ArrowDownRight size={14} /> : null}
                {stat.change}
              </div>
            </div>
            
            <div className="relative z-10">
              <p className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-widest">{stat.label}</p>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white mt-1">{stat.value}</h3>
              <p className="text-[10px] text-slate-400 mt-2 font-medium">{stat.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Recent Activity */}
        <div className="lg:col-span-2 p-8 rounded-[2.5rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Son İşlemler</h3>
              <p className="text-sm text-slate-500 font-medium">En son güncellenen mutabakatlar</p>
            </div>
            <Link href="/reconciliations" className="text-xs font-bold text-indigo-600 hover:text-indigo-500 flex items-center gap-1 transition-colors">
              Tümünü Gör <ArrowRight size={14} />
            </Link>
          </div>

          <div className="space-y-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center justify-between p-5 rounded-3xl bg-slate-50 dark:bg-slate-800/30 border border-transparent hover:border-indigo-500/20 hover:bg-white dark:hover:bg-slate-800 transition-all duration-300 group">
                <div className="flex items-center gap-5">
                  <div className="w-12 h-12 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex items-center justify-center font-black text-indigo-600 shadow-sm group-hover:scale-110 transition-transform">
                    {i === 1 ? 'A' : i === 2 ? 'B' : i === 3 ? 'C' : 'D'}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 dark:text-white text-base group-hover:text-indigo-600 transition-colors">
                      {i === 1 ? 'Aras Lojistik A.Ş.' : i === 2 ? 'Borusan Otomotiv' : i === 3 ? 'Cereyan Enerji' : 'Doğuş Grubu'}
                    </h4>
                    <div className="flex items-center gap-2 mt-1">
                      <span className="text-xs text-slate-400 font-medium">Cari Mutabakat</span>
                      <span className="w-1 h-1 rounded-full bg-slate-300" />
                      <span className="text-xs text-slate-400 font-medium">24.01.2026</span>
                    </div>
                  </div>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <span className="text-sm font-black text-slate-900 dark:text-white">₺ {12000 + (i * 1250)}.00</span>
                  <span className={cn(
                    "px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider",
                    i % 2 === 0 
                      ? "bg-amber-100 text-amber-600 dark:bg-amber-900/20" 
                      : "bg-emerald-100 text-emerald-600 dark:bg-emerald-900/20"
                  )}>
                    {i % 2 === 0 ? 'Bekliyor' : 'Tamamlandı'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Actions & Tips */}
        <div className="space-y-6">
          <div className="p-8 rounded-[2.5rem] bg-gradient-to-br from-indigo-600 to-violet-700 text-white shadow-xl shadow-indigo-600/30">
            <div className="p-4 bg-white/10 rounded-2xl w-fit mb-6">
              <Zap size={28} className="text-indigo-200" />
            </div>
            <h3 className="text-xl font-black mb-2 tracking-tight">Hızlı İşlemler</h3>
            <p className="text-indigo-100 text-sm mb-8 font-medium">En çok kullanılan araçlara hızlıca erişin.</p>
            
            <div className="space-y-3">
              <button className="w-full flex items-center justify-between p-4 rounded-2xl bg-white/10 hover:bg-white/20 transition-all font-bold text-sm text-left group">
                <div className="flex items-center gap-3">
                  <Users size={18} />
                  Yeni Cari Kaydı
                </div>
                <ArrowRight size={16} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
              </button>
              <button className="w-full flex items-center justify-between p-4 rounded-2xl bg-white/10 hover:bg-white/20 transition-all font-bold text-sm text-left group">
                <div className="flex items-center gap-3">
                  <FileCheck size={18} />
                  Toplu Mutabakat
                </div>
                <ArrowRight size={16} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
              </button>
              <button className="w-full flex items-center justify-between p-4 rounded-2xl bg-white/10 hover:bg-white/20 transition-all font-bold text-sm text-left group">
                <div className="flex items-center gap-3">
                  <Calendar size={18} />
                  Vade Takibi Başlat
                </div>
                <ArrowRight size={16} className="opacity-0 group-hover:opacity-100 -translate-x-2 group-hover:translate-x-0 transition-all" />
              </button>
            </div>
          </div>

          <div className="p-8 rounded-[2.5rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-xl shadow-slate-200/50 dark:shadow-none relative overflow-hidden group">
            <div className="absolute -bottom-12 -right-12 w-32 h-32 bg-indigo-50 dark:bg-indigo-900/20 rounded-full group-hover:scale-150 transition-transform duration-700 pointer-events-none" />
            <h3 className="text-lg font-black text-slate-900 dark:text-white mb-4 tracking-tight relative z-10">Günün İpucu</h3>
            <p className="text-sm text-slate-500 font-medium leading-relaxed relative z-10">
              "Mutabakatlarınızı WhatsApp üzerinden göndererek geri dönüş oranınızı %40 oranında artırabileceğinizi biliyor muydunuz?"
            </p>
            <button className="mt-6 text-xs font-bold text-indigo-600 hover:text-indigo-500 relative z-10">
              Nasıl Yapılır?
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
