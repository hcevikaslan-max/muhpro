"use client";

import { useState, useEffect } from "react";
import { 
  Package, 
  Plus, 
  Search, 
  Edit2, 
  Trash2, 
  Check,
  X,
  CreditCard,
  Users,
  Building2,
  Mail,
  MessageSquare,
  Clock,
  Zap
} from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "react-hot-toast";

interface Plan {
  id: string;
  name: string;
  price: number;
  currency: string;
  interval: string;
  companyLimit: number;
  personnelLimit: number;
  reconciliationLimit: number;
  emailLimit: number;
  whatsappLimit: number;
  canUseWhatsApp: boolean;
  canUseCustomMail: boolean;
  canUseMaturityTracking: boolean;
  canUseSmartComparison: boolean;
  isActive: boolean;
  features?: any;
}

export default function PlansPage() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<Plan | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    price: "",
    currency: "TRY",
    interval: "MONTHLY",
    companyLimit: "1",
    personnelLimit: "50",
    reconciliationLimit: "100",
    emailLimit: "1000",
    whatsappLimit: "100",
    canUseWhatsApp: false,
    canUseCustomMail: false,
    canUseMaturityTracking: false,
    canUseSmartComparison: false,
    isActive: true,
    features: ""
  });

  const fetchPlans = async () => {
    try {
      const res = await fetch("/api/sa/plans");
      const data = await res.json();
      setPlans(data);
    } catch (error) {
      toast.error("Planlar yüklenemedi");
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (plan: Plan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      price: plan.price.toString(),
      currency: plan.currency,
      interval: plan.interval,
      companyLimit: plan.companyLimit.toString(),
      personnelLimit: plan.personnelLimit.toString(),
      reconciliationLimit: plan.reconciliationLimit.toString(),
      emailLimit: (plan.emailLimit || 1000).toString(),
      whatsappLimit: (plan.whatsappLimit || 100).toString(),
      canUseWhatsApp: plan.canUseWhatsApp || false,
      canUseCustomMail: plan.canUseCustomMail || false,
      canUseMaturityTracking: plan.canUseMaturityTracking || false,
      canUseSmartComparison: plan.canUseSmartComparison || false,
      isActive: plan.isActive,
      features: Array.isArray(plan.features) ? plan.features.join("\n") : ""
    });
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu planı silmek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`/api/sa/plans/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Plan silindi");
        fetchPlans();
      } else {
        const data = await res.json();
        toast.error(data.error || "Silme işlemi başarısız");
      }
    } catch (error) {
      toast.error("Hata oluştu");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingPlan ? `/api/sa/plans/${editingPlan.id}` : "/api/sa/plans";
      const method = editingPlan ? "PUT" : "POST";
      
      const payload = {
        ...formData,
        companyLimit: parseInt(formData.companyLimit),
        personnelLimit: parseInt(formData.personnelLimit),
        reconciliationLimit: parseInt(formData.reconciliationLimit),
        emailLimit: parseInt(formData.emailLimit),
        whatsappLimit: parseInt(formData.whatsappLimit),
        price: parseFloat(formData.price),
        features: formData.features.split("\n").map(f => f.trim()).filter(f => f !== "")
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        toast.success(editingPlan ? "Plan güncellendi" : "Plan oluşturuldu");
        setIsModalOpen(false);
        setEditingPlan(null);
        setFormData({
          name: "",
          price: "",
          currency: "TRY",
          interval: "MONTHLY",
          companyLimit: "1",
          personnelLimit: "50",
          reconciliationLimit: "100",
          emailLimit: "1000",
          whatsappLimit: "100",
          canUseWhatsApp: false,
          canUseCustomMail: false,
          canUseMaturityTracking: false,
          canUseSmartComparison: false,
          isActive: true,
          features: ""
        });
        fetchPlans();
      } else {
        const data = await res.json();
        toast.error(data.error || "İşlem başarısız oldu");
      }
    } catch (error) {
      toast.error("Hata oluştu");
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Abonelik Paketleri</h1>
          <p className="text-slate-500">Firmalar için sunulan üyelik planlarını yönetin.</p>
        </div>
        <button 
          onClick={() => setIsModalOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-medium transition-all"
        >
          <Plus size={20} />
          Yeni Paket Ekle
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => (
          <div key={plan.id} className={cn(
            "bg-white dark:bg-slate-900 rounded-2xl border p-6 shadow-sm transition-all",
            plan.isActive ? "border-slate-200 dark:border-slate-800" : "border-red-100 dark:border-red-900/30 opacity-75"
          )}>
            <div className="flex justify-between items-start mb-4">
              <div className={cn(
                "p-2 rounded-lg",
                plan.isActive ? "bg-blue-50 dark:bg-blue-900/20 text-blue-600" : "bg-red-50 dark:bg-red-900/20 text-red-600"
              )}>
                <Package size={24} />
              </div>
              <div className="flex gap-2">
                <button 
                  onClick={() => handleEdit(plan)}
                  className="p-2 text-slate-400 hover:text-blue-600 transition-colors"
                >
                  <Edit2 size={18} />
                </button>
                <button 
                  onClick={() => handleDelete(plan.id)}
                  className="p-2 text-slate-400 hover:text-red-600 transition-colors"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            </div>
            
            <h3 className="text-xl font-bold mb-1">{plan.name}</h3>
            <div className="flex items-baseline gap-1 mb-6">
              <span className="text-3xl font-bold">{plan.currency} {Number(plan.price).toLocaleString()}</span>
              <span className="text-slate-500 text-sm">/{plan.interval === "MONTHLY" ? "ay" : "yıl"}</span>
            </div>

            <div className="space-y-3 mb-6">
              <div className="flex items-center gap-3 text-sm">
                <Building2 size={16} className="text-slate-400" />
                <span>{plan.companyLimit} Şirket Limiti</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Users size={16} className="text-slate-400" />
                <span>{plan.personnelLimit} Personel Limiti</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <CreditCard size={16} className="text-slate-400" />
                <span>{plan.reconciliationLimit} Mutabakat Limiti</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Mail size={16} className="text-slate-400" />
                <span>{plan.emailLimit} E-posta Limiti</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <MessageSquare size={16} className="text-slate-400" />
                <span>{plan.whatsappLimit} WhatsApp Limiti</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Check size={16} className={plan.canUseWhatsApp ? "text-green-500" : "text-slate-300"} />
                <span className={plan.canUseWhatsApp ? "text-slate-900 dark:text-white" : "text-slate-400"}>WhatsApp Kullanımı</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Check size={16} className={plan.canUseCustomMail ? "text-green-500" : "text-slate-300"} />
                <span className={plan.canUseCustomMail ? "text-slate-900 dark:text-white" : "text-slate-400"}>Özel Mail Hesabı</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Check size={16} className={plan.canUseMaturityTracking ? "text-green-500" : "text-slate-300"} />
                <span className={plan.canUseMaturityTracking ? "text-slate-900 dark:text-white" : "text-slate-400"}>Vade Takibi</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Check size={16} className={plan.canUseSmartComparison ? "text-green-500" : "text-slate-300"} />
                <span className={plan.canUseSmartComparison ? "text-slate-900 dark:text-white" : "text-slate-400"}>Akıllı Karşılaştırma</span>
              </div>
            </div>

            <button className="w-full py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl font-medium transition-all">
              Detaylar
            </button>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden">
            <div className="p-6 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-xl font-bold">{editingPlan ? "Paketi Düzenle" : "Yeni Paket Ekle"}</h2>
              <button 
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingPlan(null);
                }} 
                className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <input 
                  type="checkbox" 
                  id="isActive"
                  checked={formData.isActive}
                  onChange={e => setFormData({...formData, isActive: e.target.checked})}
                  className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                />
                <label htmlFor="isActive" className="text-sm font-medium">Aktif Paket</label>
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Paket Adı</label>
                <input 
                  required
                  type="text" 
                  value={formData.name}
                  onChange={e => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  placeholder="Örn: Pro Plan"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">Fiyat</label>
                  <input 
                    required
                    type="number" 
                    value={formData.price}
                    onChange={e => setFormData({...formData, price: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Para Birimi</label>
                  <select 
                    value={formData.currency}
                    onChange={e => setFormData({...formData, currency: e.target.value})}
                    className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                  >
                    <option value="TRY">TRY</option>
                    <option value="USD">USD</option>
                    <option value="EUR">EUR</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Periyot</label>
                <select 
                  value={formData.interval}
                  onChange={e => setFormData({...formData, interval: e.target.value})}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800"
                >
                  <option value="MONTHLY">Aylık</option>
                  <option value="YEARLY">Yıllık</option>
                </select>
              </div>

              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium">Şirket Limiti</label>
                  <input type="number" value={formData.companyLimit} onChange={e => setFormData({...formData, companyLimit: e.target.value})} className="w-20 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium">Personel Limiti</label>
                  <input type="number" value={formData.personnelLimit} onChange={e => setFormData({...formData, personnelLimit: e.target.value})} className="w-20 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium">Mutabakat Limiti</label>
                  <input type="number" value={formData.reconciliationLimit} onChange={e => setFormData({...formData, reconciliationLimit: e.target.value})} className="w-20 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium">E-posta Limiti</label>
                  <input type="number" value={formData.emailLimit} onChange={e => setFormData({...formData, emailLimit: e.target.value})} className="w-20 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div className="flex items-center justify-between gap-4">
                  <label className="text-sm font-medium">WhatsApp Limiti</label>
                  <input type="number" value={formData.whatsappLimit} onChange={e => setFormData({...formData, whatsappLimit: e.target.value})} className="w-20 px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800" />
                </div>
                <div className="flex items-center justify-between pt-2">
                  <label htmlFor="canUseWhatsApp" className="text-sm font-medium">WhatsApp Kullanımı</label>
                  <input 
                    type="checkbox" 
                    id="canUseWhatsApp"
                    checked={formData.canUseWhatsApp}
                    onChange={e => setFormData({...formData, canUseWhatsApp: e.target.checked})}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label htmlFor="canUseCustomMail" className="text-sm font-medium">Özel Mail Hesabı</label>
                  <input 
                    type="checkbox" 
                    id="canUseCustomMail"
                    checked={formData.canUseCustomMail}
                    onChange={e => setFormData({...formData, canUseCustomMail: e.target.checked})}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label htmlFor="canUseMaturityTracking" className="text-sm font-medium">Vade Takibi</label>
                  <input 
                    type="checkbox" 
                    id="canUseMaturityTracking"
                    checked={formData.canUseMaturityTracking}
                    onChange={e => setFormData({...formData, canUseMaturityTracking: e.target.checked})}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
                <div className="flex items-center justify-between">
                  <label htmlFor="canUseSmartComparison" className="text-sm font-medium">Akıllı Karşılaştırma</label>
                  <input 
                    type="checkbox" 
                    id="canUseSmartComparison"
                    checked={formData.canUseSmartComparison}
                    onChange={e => setFormData({...formData, canUseSmartComparison: e.target.checked})}
                    className="w-4 h-4 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium mb-1">Özellikler (Her satıra bir tane)</label>
                <textarea 
                  value={formData.features}
                  onChange={e => setFormData({...formData, features: e.target.value})}
                  className="w-full px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 h-24"
                  placeholder="Sınırsız personel&#10;7/24 Destek"
                />
              </div>
              <button type="submit" className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-lg shadow-blue-500/20 transition-all mt-4">
                Paketi Kaydet
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
