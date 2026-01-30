"use client";

import { useState } from "react";
import { 
  X, 
  Save, 
  User, 
  CreditCard,
  Building2
} from "lucide-react";
import { toast } from "react-hot-toast";
import { cn } from "@/lib/utils";

interface Contact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  taxNumber: string | null;
  taxOffice: string | null;
  city: string | null;
  district: string | null;
  address: string | null;
  type: string;
  contactPerson: string | null;
  paymentTerm: number | null;
  riskLimit: number | null;
  defaultKdv: number | null;
  notes: string | null;
  cIskonto1: number | null;
  cIskonto2: number | null;
  cIskonto3: number | null;
  cIskonto4: number | null;
  cIskonto5: number | null;
}

interface ContactFormProps {
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
  editingContact?: Contact | null;
  initialTab?: "general" | "financial" | "conditions";
}

export default function ContactForm({ onClose, onSuccess, initialData, editingContact, initialTab = "general" }: ContactFormProps) {
  const [activeTab, setActiveTab] = useState<"general" | "financial" | "conditions">(initialTab);
  const [loading, setLoading] = useState(false);
  
  const [formData, setFormData] = useState<Partial<Contact>>({
    name: "",
    email: "",
    phone: "",
    taxNumber: "",
    taxOffice: "",
    city: "",
    district: "",
    address: "",
    type: "Müşteri",
    contactPerson: "",
    paymentTerm: 0,
    riskLimit: 0,
    defaultKdv: 20,
    notes: "",
    cIskonto1: 0,
    cIskonto2: 0,
    cIskonto3: 0,
    cIskonto4: 0,
    cIskonto5: 0,
    ...initialData
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      // Phone number formatting
      let formattedPhone = formData.phone || "";
      if (formattedPhone) {
        const cleaned = formattedPhone.replace(/\D/g, "");
        if (cleaned.length === 10 && cleaned.startsWith("5")) {
          formattedPhone = "0" + cleaned;
        } else {
          formattedPhone = cleaned;
        }
      }

      const url = editingContact ? `/api/contacts/${editingContact.id}` : "/api/contacts";
      const method = editingContact ? "PUT" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          phone: formattedPhone
        }),
      });

      if (res.ok) {
        const data = await res.json();
        toast.success(editingContact ? "Kayıt güncellendi" : "Yeni kayıt eklendi");
        if (onSuccess) onSuccess(data);
        onClose();
      } else {
        const data = await res.json();
        toast.error(data.error || "Bir hata oluştu");
      }
    } catch (error) {
      toast.error("Sunucu hatası");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-2xl shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-50 dark:bg-blue-900/30 text-blue-600">
              <Building2 size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {editingContact ? "Cari Kart Ayarları" : `Yeni ${formData.type} Kartı`}
              </h2>
              <p className="text-xs text-slate-500">Genel ve finansal bilgiler</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-100 dark:border-slate-800">
          <button
            onClick={() => setActiveTab("general")}
            className={cn(
              "flex items-center gap-2 px-6 py-3 text-sm font-bold transition-all border-b-2",
              activeTab === "general" 
                ? "border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-900/10" 
                : "border-transparent text-slate-500 hover:text-slate-700"
            )}
          >
            <User size={16} />
            Genel Bilgiler
          </button>
          <button
            onClick={() => setActiveTab("financial")}
            className={cn(
              "flex items-center gap-2 px-6 py-3 text-sm font-bold transition-all border-b-2",
              activeTab === "financial" 
                ? "border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-900/10" 
                : "border-transparent text-slate-500 hover:text-slate-700"
            )}
          >
            <CreditCard size={16} />
            Finansal Ayarlar
          </button>
          <button
            onClick={() => setActiveTab("conditions")}
            className={cn(
              "flex items-center gap-2 px-6 py-3 text-sm font-bold transition-all border-b-2",
              activeTab === "conditions" 
                ? "border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-900/10" 
                : "border-transparent text-slate-500 hover:text-slate-700"
            )}
          >
            <CreditCard size={16} />
            Çalışma Koşulları
          </button>
        </div>
        
        <form onSubmit={handleSubmit} className="p-6">
          {activeTab === "general" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Ünvan / İsim</label>
                <input
                  required
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({...formData, name: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Tür</label>
                <select
                  value={formData.type}
                  onChange={(e) => setFormData({...formData, type: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                >
                  <option value="Müşteri">Müşteri</option>
                  <option value="Tedarikçi">Tedarikçi</option>
                  <option value="Stok">Stok Kartı</option>
                  <option value="Demirbaş">Demirbaş Kartı</option>
                  <option value="Hizmet">Hizmet Kartı</option>
                  <option value="Depo">Depo Kartı</option>
                  <option value="Kasa">Kasa Kartı</option>
                  <option value="Banka">Banka Kartı</option>
                  <option value="Gelir">Gelir Kartı</option>
                  <option value="Gider">Gider Kartı</option>
                  <option value="Çek/Senet">Çek/Senet Kartı</option>
                  <option value="Diğer">Diğer</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">İlgili Kişi</label>
                <input
                  type="text"
                  value={formData.contactPerson || ""}
                  onChange={(e) => setFormData({...formData, contactPerson: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">E-posta</label>
                <input
                  type="email"
                  value={formData.email || ""}
                  onChange={(e) => setFormData({...formData, email: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Telefon</label>
                <input
                  type="text"
                  value={formData.phone || ""}
                  onChange={(e) => setFormData({...formData, phone: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Vergi Numarası</label>
                <input
                  type="text"
                  value={formData.taxNumber || ""}
                  onChange={(e) => setFormData({...formData, taxNumber: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Vergi Dairesi</label>
                <input
                  type="text"
                  value={formData.taxOffice || ""}
                  onChange={(e) => setFormData({...formData, taxOffice: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">İl</label>
                <input
                  type="text"
                  value={formData.city || ""}
                  onChange={(e) => setFormData({...formData, city: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">İlçe</label>
                <input
                  type="text"
                  value={formData.district || ""}
                  onChange={(e) => setFormData({...formData, district: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Adres</label>
                <textarea
                  rows={2}
                  value={formData.address || ""}
                  onChange={(e) => setFormData({...formData, address: e.target.value})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all resize-none"
                />
              </div>
            </div>
          ) : activeTab === "financial" ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Vade (Gün)</label>
                <input
                  type="number"
                  value={formData.paymentTerm || 0}
                  onChange={(e) => setFormData({...formData, paymentTerm: parseInt(e.target.value)})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Risk Limiti (TL)</label>
                <div className="relative">
                  <input
                    type="number"
                    value={formData.riskLimit || 0}
                    onChange={(e) => setFormData({...formData, riskLimit: parseFloat(e.target.value)})}
                    className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                  />
                  <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">₺</span>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Varsayılan KDV Oranı (%)</label>
                <select
                  value={formData.defaultKdv || 20}
                  onChange={(e) => setFormData({...formData, defaultKdv: parseInt(e.target.value)})}
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                >
                  <option value={0}>%0</option>
                  <option value={1}>%1</option>
                  <option value={10}>%10</option>
                  <option value={20}>%20</option>
                </select>
              </div>

              <div className="md:col-span-2 space-y-1.5">
                <label className="text-xs font-bold text-slate-500 uppercase">Özel Notlar</label>
                <textarea
                  rows={4}
                  value={formData.notes || ""}
                  onChange={(e) => setFormData({...formData, notes: e.target.value})}
                  placeholder="Müşteri hakkında özel notlar, ödeme alışkanlıkları vb."
                  className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all resize-none"
                />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[1, 2, 3, 4, 5].map((num) => (
                <div key={num} className="space-y-1.5">
                  <label className="text-xs font-bold text-slate-500 uppercase">Cari İskonto {num} (%)</label>
                  <div className="relative">
                    <input
                      type="number"
                      step="0.01"
                      value={(formData as any)[`cIskonto${num}`] || 0}
                      onChange={(e) => setFormData({...formData, [`cIskonto${num}`]: parseFloat(e.target.value)})}
                      className="w-full px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400">%</span>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 mt-8 pt-6 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 text-sm font-medium text-slate-600 hover:text-slate-800 transition-colors"
            >
              İptal
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-2 text-sm font-bold text-white bg-blue-600 rounded-lg hover:bg-blue-700 shadow-lg shadow-blue-500/20 transition-all disabled:opacity-50"
            >
              {loading ? "Kaydediliyor..." : editingContact ? "Değişiklikleri Kaydet" : "Cari Kartı Oluştur"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
