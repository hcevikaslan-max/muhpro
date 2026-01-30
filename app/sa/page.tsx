"use client";

import { useState, useEffect } from "react";
import { 
  Building2, 
  Users, 
  CreditCard, 
  TrendingUp, 
  Shield, 
  Plus,
  Package,
  Activity,
  ArrowUpRight
} from "lucide-react";
import { toast } from "react-hot-toast";

export default function SuperAdminDashboard() {
  const [stats, setStats] = useState({
    totalCompanies: 0,
    totalPersonnel: 0,
    activeSubscriptions: 0,
    monthlyRevenue: 0,
    popularPlans: [] as any[]
  });
  const [loading, setLoading] = useState(true);

  const fetchStats = async () => {
    try {
      const res = await fetch("/api/sa/stats");
      if (res.ok) {
        const data = await res.json();
        setStats(data);
      }
    } catch (error) {
      toast.error("İstatistikler yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTestCompany = async () => {
    const loadingToast = toast.loading("Test firması oluşturuluyor...");
    try {
      const res = await fetch("/api/sa/create-test-company", { method: "POST" });
      const data = await res.json();
      
      if (res.ok) {
        toast.success(data.message, { id: loadingToast });
        // Refresh page to apply active company changes
        window.location.reload();
      } else {
        toast.error(data.error || "Bir hata oluştu", { id: loadingToast });
      }
    } catch (error) {
      toast.error("Sunucu hatası", { id: loadingToast });
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  const statCards = [
    { label: "Toplam Firma", value: stats.totalCompanies, icon: Building2, color: "text-blue-600", bg: "bg-blue-100" },
    { label: "Toplam Personel", value: stats.totalPersonnel, icon: Users, color: "text-emerald-600", bg: "bg-emerald-100" },
    { label: "Aktif Abonelik", value: stats.activeSubscriptions, icon: CreditCard, color: "text-purple-600", bg: "bg-purple-100" },
    { label: "Aylık Ciro", value: `₺${stats.monthlyRevenue}`, icon: TrendingUp, color: "text-orange-600", bg: "bg-orange-100" },
  ];

  return (
    <div className="flex flex-col gap-8">
      <div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="text-blue-600" />
              Süper Admin Paneli
            </h1>
            <p className="text-slate-500 dark:text-slate-400">Sistem genelindeki tüm firma, üyelik ve abonelik paketlerini yönetin.</p>
          </div>
          <button
            onClick={handleCreateTestCompany}
            className="flex items-center gap-2 px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-medium transition-all shadow-sm shadow-amber-500/20"
          >
            <Activity size={18} />
            Test Firması Oluştur / Geçiş Yap
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {statCards.map((stat, index) => (
          <div key={index} className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center gap-4">
            <div className={`p-3 rounded-xl ${stat.bg}`}>
              <stat.icon size={24} className={stat.color} />
            </div>
            <div>
              <p className="text-sm font-medium text-slate-500">{stat.label}</p>
              <p className="text-2xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Package size={20} className="text-blue-600" />
              Popüler Paketler
            </h2>
            <button className="text-sm text-blue-600 hover:underline">Tümünü Gör</button>
          </div>
          <div className="space-y-4">
            {stats.popularPlans.length > 0 ? (
              stats.popularPlans.map((plan: any) => (
                <div key={plan.id} className="flex items-center justify-between p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg text-blue-600">
                      <Package size={18} />
                    </div>
                    <div>
                      <p className="font-medium">{plan.name}</p>
                      <p className="text-xs text-slate-500">
                        {plan.personnelLimit === 999999 ? "Limitsiz" : `${plan.personnelLimit} Personel`} & 
                        {plan.reconciliationLimit === 999999 ? " Limitsiz" : ` ${plan.reconciliationLimit} Mutabakat`}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">₺{plan.price}/{plan.interval === "MONTHLY" ? "ay" : "yıl"}</p>
                    <p className="text-[10px] text-emerald-600 font-medium">{plan.activeCount} Aktif Firma</p>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 text-slate-500 text-sm">
                Henüz veri bulunmuyor.
              </div>
            )}
          </div>
        </div>

        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-lg font-bold flex items-center gap-2">
              <Activity size={20} className="text-blue-600" />
              Sistem Aktivitesi
            </h2>
            <button className="text-sm text-blue-600 hover:underline">Loglar</button>
          </div>
          <div className="space-y-4 text-center py-8">
            <Activity size={48} className="mx-auto text-slate-200 dark:text-slate-800 mb-2" />
            <p className="text-slate-500">Canlı aktivite akışı yakında eklenecek.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
