"use client";

import { useState, useEffect } from "react";
import { 
  CreditCard, 
  Plus, 
  Search, 
  Building2, 
  Calendar, 
  AlertCircle,
  CheckCircle2,
  Clock,
  X,
  ChevronRight
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "react-hot-toast";

interface Subscription {
  id: string;
  companyId: string;
  planId: string;
  status: string;
  startDate: string;
  endDate: string;
  company: {
    name: string;
    taxNumber: string;
  };
  usage?: {
    personnel: number;
    reconciliation: number;
  };
  personnelLimit?: number;
  reconciliationLimit?: number;
  canUseWhatsApp?: boolean;
  canUseCustomMail?: boolean;
  canUseMaturityTracking?: boolean;
  canUseSmartComparison?: boolean;
  plan: {
    name: string;
    personnelLimit: number;
    reconciliationLimit: number;
    canUseWhatsApp: boolean;
    canUseCustomMail: boolean;
    canUseMaturityTracking: boolean;
    canUseSmartComparison: boolean;
  };
}

interface Plan {
  id: string;
  name: string;
}

interface Company {
  id: string;
  name: string;
  taxNumber: string;
}

export default function SubscriptionsPage() {
  const [subscriptions, setSubscriptions] = useState<Subscription[]>([]);
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [companySearch, setCompanySearch] = useState("");
  const [searchResults, setSearchResults] = useState<Company[]>([]);
  
  const [formData, setFormData] = useState({
    id: "",
    companyId: "",
    planId: "",
    endDate: "",
    companyLimit: "",
    personnelLimit: "",
    reconciliationLimit: "",
    canUseWhatsApp: false,
    canUseCustomMail: false,
    canUseMaturityTracking: false,
    canUseSmartComparison: false,
  });

  const fetchData = async () => {
    try {
      const [subRes, planRes] = await Promise.all([
        fetch("/api/sa/subscriptions"),
        fetch("/api/sa/plans")
      ]);
      setSubscriptions(await subRes.json());
      setPlans(await planRes.json());
    } catch (error) {
      toast.error("Veriler yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCompanySearch = async (val: string) => {
    setCompanySearch(val);
    if (val.length > 2) {
      const res = await fetch(`/api/sa/companies/search?q=${val}`);
      setSearchResults(await res.json());
    } else {
      setSearchResults([]);
    }
  };

  const handleEdit = (sub: Subscription) => {
    setFormData({
      id: sub.id,
      companyId: sub.companyId,
      planId: sub.planId,
      endDate: sub.endDate.split("T")[0],
      companyLimit: (sub as any).companyLimit?.toString() || "",
      personnelLimit: (sub as any).personnelLimit?.toString() || "",
      reconciliationLimit: (sub as any).reconciliationLimit?.toString() || "",
      canUseWhatsApp: sub.canUseWhatsApp ?? sub.plan.canUseWhatsApp,
      canUseCustomMail: sub.canUseCustomMail ?? sub.plan.canUseCustomMail,
      canUseMaturityTracking: sub.canUseMaturityTracking ?? sub.plan.canUseMaturityTracking,
      canUseSmartComparison: sub.canUseSmartComparison ?? sub.plan.canUseSmartComparison,
    });
    setCompanySearch(sub.company.name);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.companyId) {
      toast.error("Lütfen bir firma seçin");
      return;
    }
    if (!formData.planId) {
      toast.error("Lütfen bir paket seçin");
      return;
    }
    if (!formData.endDate) {
      toast.error("Lütfen bir bitiş tarihi seçin");
      return;
    }

    try {
      const res = await fetch("/api/sa/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      
      const data = await res.json();

      if (res.ok) {
        toast.success(formData.id ? "Abonelik güncellendi" : "Abonelik tanımlandı");
        setIsModalOpen(false);
        setFormData({
          id: "",
          companyId: "",
          planId: "",
          endDate: "",
          companyLimit: "",
          personnelLimit: "",
          reconciliationLimit: "",
          canUseWhatsApp: false,
          canUseCustomMail: false,
          canUseMaturityTracking: false,
          canUseSmartComparison: false,
        });
        setCompanySearch("");
        fetchData();
      } else {
        toast.error(data.error || "Abonelik kaydedilemedi");
      }
    } catch (error) {
      toast.error("Sistem hatası oluştu");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Firma Abonelikleri</h1>
          <p className="text-slate-500">Tüm firmaların abonelik durumlarını ve limitlerini yönetin.</p>
        </div>
        <button 
          onClick={() => {
            setFormData({
              id: "",
              companyId: "",
              planId: "",
              endDate: "",
              companyLimit: "",
              personnelLimit: "",
              reconciliationLimit: "",
              canUseWhatsApp: false,
              canUseCustomMail: false,
              canUseMaturityTracking: false,
              canUseSmartComparison: false,
            });
            setCompanySearch("");
            setIsModalOpen(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all"
        >
          <Plus size={20} />
          Yeni Abonelik Tanımla
        </button>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input 
              type="text"
              placeholder="Firma veya vergi no ile ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/50 dark:bg-slate-800/50 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">
                <th className="px-6 py-4">Firma</th>
                <th className="px-6 py-4">Paket</th>
                <th className="px-6 py-4">Personel Kullanımı</th>
                <th className="px-6 py-4">Mutabakat Kullanımı</th>
                <th className="px-6 py-4">Durum</th>
                <th className="px-6 py-4">Bitiş Tarihi</th>
                <th className="px-6 py-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-slate-500">Yükleniyor...</td></tr>
              ) : subscriptions.length === 0 ? (
                <tr><td colSpan={5} className="px-6 py-12 text-center text-slate-500">Kayıt bulunamadı.</td></tr>
              ) : (
                subscriptions
                  .filter(s => s.company.name.toLowerCase().includes(searchTerm.toLowerCase()) || s.company.taxNumber.includes(searchTerm))
                  .map((sub) => (
                  <tr key={sub.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="p-2 bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-500">
                          <Building2 size={18} />
                        </div>
                        <div>
                          <p className="font-medium text-slate-900 dark:text-white">{sub.company.name}</p>
                          <p className="text-xs text-slate-500">VKN: {sub.company.taxNumber}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-2 py-1 rounded-lg bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-xs font-medium">
                        {sub.plan.name}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <span className="text-slate-500">
                            {sub.usage?.personnel || 0} / {sub.personnelLimit || sub.plan.personnelLimit}
                          </span>
                        </div>
                        <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className={cn(
                              "h-full rounded-full",
                              ((sub.usage?.personnel || 0) / (sub.personnelLimit || sub.plan.personnelLimit)) > 0.9 ? "bg-red-500" : "bg-blue-500"
                            )}
                            style={{ width: `${Math.min(100, ((sub.usage?.personnel || 0) / (sub.personnelLimit || sub.plan.personnelLimit)) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[10px] mb-1">
                          <span className="text-slate-500">
                            {sub.usage?.reconciliation || 0} / {sub.reconciliationLimit || sub.plan.reconciliationLimit}
                          </span>
                        </div>
                        <div className="w-24 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div 
                            className={cn(
                              "h-full rounded-full",
                              ((sub.usage?.reconciliation || 0) / (sub.reconciliationLimit || sub.plan.reconciliationLimit)) > 0.9 ? "bg-red-500" : "bg-blue-500"
                            )}
                            style={{ width: `${Math.min(100, ((sub.usage?.reconciliation || 0) / (sub.reconciliationLimit || sub.plan.reconciliationLimit)) * 100)}%` }}
                          />
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {sub.status === "ACTIVE" ? (
                        <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 size={16} />
                          <span className="text-xs font-medium">Aktif</span>
                        </div>
                      ) : (
                        <div className="flex items-center gap-1.5 text-red-600 dark:text-red-400">
                          <AlertCircle size={16} />
                          <span className="text-xs font-medium">Pasif</span>
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-slate-500 text-sm">
                        <Calendar size={14} />
                        {new Date(sub.endDate).toLocaleDateString("tr-TR")}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => handleEdit(sub)}
                        className="text-blue-600 hover:text-blue-700 font-medium text-sm"
                      >
                        Düzenle
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-3xl w-full max-w-md shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden max-h-[90vh] flex flex-col">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-xl font-bold">{formData.id ? "Abonelik Düzenle" : "Abonelik Tanımla"}</h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"><X size={20} /></button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
              <div className="relative">
                <label className="block text-sm font-medium mb-1">Firma Seçin</label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                  <input 
                    type="text"
                    value={companySearch}
                    onChange={(e) => handleCompanySearch(e.target.value)}
                    placeholder="Firma adı veya vergi no..."
                    disabled={!!formData.id}
                    className="w-full pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none disabled:opacity-50"
                  />
                </div>
                {searchResults.length > 0 && (
                  <div className="absolute z-10 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl shadow-xl max-h-48 overflow-y-auto">
                    {searchResults.map(c => (
                      <button 
                        key={c.id}
                        type="button"
                        onClick={() => {
                          setFormData({...formData, companyId: c.id});
                          setCompanySearch(c.name);
                          setSearchResults([]);
                        }}
                        className="w-full px-4 py-2 text-left hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-between group"
                      >
                        <div>
                          <p className="text-sm font-medium">{c.name}</p>
                          <p className="text-[10px] text-slate-500">{c.taxNumber}</p>
                        </div>
                        <ChevronRight size={14} className="text-slate-300 group-hover:text-blue-500" />
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Paket Seçin</label>
                <select 
                  required
                  value={formData.planId}
                  onChange={e => {
                    const planId = e.target.value;
                    const selectedPlan = (plans as any).find((p: any) => p.id === planId);
                    setFormData({
                      ...formData, 
                      planId,
                      canUseWhatsApp: selectedPlan?.canUseWhatsApp ?? formData.canUseWhatsApp,
                      canUseCustomMail: selectedPlan?.canUseCustomMail ?? formData.canUseCustomMail,
                      canUseMaturityTracking: selectedPlan?.canUseMaturityTracking ?? formData.canUseMaturityTracking,
                      canUseSmartComparison: selectedPlan?.canUseSmartComparison ?? formData.canUseSmartComparison,
                    });
                  }}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                >
                  <option value="">Paket seçin...</option>
                  {plans.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Bitiş Tarihi</label>
                <input 
                  required
                  type="date"
                  value={formData.endDate}
                  onChange={e => setFormData({...formData, endDate: e.target.value})}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none"
                />
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 mt-2">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">Özel Limitler (Opsiyonel)</p>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Şube Limiti</label>
                    <input 
                      type="number"
                      placeholder="Sınırsız"
                      value={formData.companyLimit}
                      onChange={e => setFormData({...formData, companyLimit: e.target.value})}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-500 mb-1">Personel Limiti</label>
                    <input 
                      type="number"
                      placeholder="Sınırsız"
                      value={formData.personnelLimit}
                      onChange={e => setFormData({...formData, personnelLimit: e.target.value})}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-sm"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-medium text-slate-500 mb-1">Aylık Mutabakat Limiti</label>
                    <input 
                      type="number"
                      placeholder="Sınırsız"
                      value={formData.reconciliationLimit}
                      onChange={e => setFormData({...formData, reconciliationLimit: e.target.value})}
                      className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-blue-500/20 outline-none text-sm"
                    />
                  </div>
                </div>
                <div className="flex flex-col gap-2 mt-4">
                  <div className="flex items-center justify-between">
                    <label htmlFor="canUseWhatsApp" className="text-xs font-medium text-slate-500">WhatsApp Kullanımı</label>
                    <input 
                      type="checkbox" 
                      id="canUseWhatsApp"
                      checked={formData.canUseWhatsApp}
                      onChange={e => setFormData({...formData, canUseWhatsApp: e.target.checked})}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="canUseCustomMail" className="text-xs font-medium text-slate-500">Özel Mail Hesabı</label>
                    <input 
                      type="checkbox" 
                      id="canUseCustomMail"
                      checked={formData.canUseCustomMail}
                      onChange={e => setFormData({...formData, canUseCustomMail: e.target.checked})}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="canUseMaturityTracking" className="text-xs font-medium text-slate-500">Vade Takibi</label>
                    <input 
                      type="checkbox" 
                      id="canUseMaturityTracking"
                      checked={formData.canUseMaturityTracking}
                      onChange={e => setFormData({...formData, canUseMaturityTracking: e.target.checked})}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <label htmlFor="canUseSmartComparison" className="text-xs font-medium text-slate-500">Akıllı Karşılaştırma</label>
                    <input 
                      type="checkbox" 
                      id="canUseSmartComparison"
                      checked={formData.canUseSmartComparison}
                      onChange={e => setFormData({...formData, canUseSmartComparison: e.target.checked})}
                      className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">Boş bırakılırsa paket limitleri geçerli olur.</p>
              </div>

              <button type="submit" className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 transition-all mt-4">
                {formData.id ? "Güncelle" : "Aboneliği Başlat"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
