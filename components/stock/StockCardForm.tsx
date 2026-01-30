"use client";

import { useState } from "react";
import { 
  X, 
  Save, 
  Trash2, 
  Search, 
  Calendar as CalendarIcon,
  HelpCircle,
  ChevronDown,
  LayoutGrid,
  Hash,
  Database,
  Info,
  Plus
} from "lucide-react";

interface StockCardFormProps {
  onClose: () => void;
  onSuccess?: () => void;
}

export default function StockCardForm({ onClose, onSuccess }: StockCardFormProps) {
  const [activeTab, setActiveTab] = useState("Değişkenler");

  const tabs = [
    { id: "Değişkenler", label: "Değişkenler" },
    { id: "Oranlar", label: "Oranlar" },
    { id: "Birimler", label: "Birimler" },
    { id: "Fiyatlar", label: "Fiyatlar" },
    { id: "Muhasebe", label: "Muhasebe" },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
      {/* Header */}
      <div className="bg-[#f8fafc] dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-indigo-600/10 text-indigo-600 flex items-center justify-center">
            <LayoutGrid size={18} />
          </div>
          <h2 className="text-sm font-bold text-slate-900 dark:text-white uppercase tracking-tight">Stok Kartı</h2>
        </div>
        <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-auto p-6 custom-scrollbar">
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Main Info Section */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-4 bg-white dark:bg-slate-900 p-6 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="space-y-4">
              <div className="grid grid-cols-3 items-center gap-4">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400">Kategori</label>
                <div className="col-span-2 flex gap-1">
                  <input type="text" className="flex-1 px-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
                  <button className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded text-slate-500"><LayoutGrid size={14} /></button>
                  <button className="p-1.5 bg-red-50 dark:bg-red-950/30 rounded text-red-500"><X size={14} /></button>
                </div>
              </div>

              <div className="grid grid-cols-3 items-center gap-4">
                <label className="text-xs font-bold text-slate-600 dark:text-slate-400">Kod</label>
                <input type="text" className="col-span-2 px-3 py-1.5 bg-[#fefce8] dark:bg-yellow-900/10 border border-slate-200 dark:border-slate-800 rounded text-sm outline-none focus:ring-1 focus:ring-indigo-500" defaultValue="024" />
              </div>

              <div className="grid grid-cols-3 items-center gap-4">
                <label className="text-xs font-bold text-red-700 dark:text-red-500">Kart Adı</label>
                <input type="text" className="col-span-2 px-3 py-1.5 bg-[#fefce8] dark:bg-yellow-900/10 border border-slate-200 dark:border-slate-800 rounded text-sm outline-none focus:ring-1 focus:ring-indigo-500" />
              </div>
            </div>

            <div className="flex items-end justify-end">
               <button className="text-blue-600 text-xs font-bold hover:underline">Oranlar</button>
            </div>
          </div>

          {/* Detailed Form Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Column 1 */}
            <div className="space-y-3 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <FormField label="Aktif" type="select" options={["Evet", "Hayır"]} defaultValue="Evet" />
              <FormField label="Stok Kartı Tipi" type="select-with-icons" />
              <FormField label="Temel Ölçü Birimi" type="select-with-icons" />
              <FormField label="Barkod" type="text" />
              <FormField label="Mal Adı II" type="text" />
              <FormField label="GTip Kodu" type="text-with-link" />
              <FormField label="İhracat Kabın Markası" type="text" />
              <FormField label="Minimum Kontrol" type="select" options={["Seçiniz", "Uyar", "Engelle"]} />
              <FormField label="Minimum Stok Miktarı" type="number" />
              <FormField label="Maksimum Kontrol" type="select" options={["Seçiniz", "Uyar", "Engelle"]} />
              <FormField label="Maksimum Stok Miktarı" type="number" />
              <FormField label="Seri No" type="select" options={["Evet", "Hayır"]} defaultValue="Hayır" />
              <FormField label="Lot No" type="select" options={["Evet", "Hayır"]} defaultValue="Hayır" />
              <FormField label="Sıfır KDV Açıklama" type="text-with-icons" />
              <FormField label="IMEI" type="select" options={["Evet", "Hayır"]} defaultValue="Hayır" />
              <FormField label="Detay Açıklama" type="textarea" />
            </div>

            {/* Column 2 */}
            <div className="space-y-3 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <FormField label="Maliyet Hesaplanacak" type="select" options={["Evet", "Hayır"]} defaultValue="Evet" />
              <FormField label="Perakende Alış Kdv Oranı" type="text-with-icons" />
              <FormField label="Perakende Satış Kdv Oranı" type="text-with-icons" />
              <FormField label="Toptan Alış Kdv Oranı" type="text-with-icons" />
              <FormField label="Toptan Satış Kdv Oranı" type="text-with-icons" />
              <FormField label="Alış Tevkifat Oranı" type="text-with-icons" />
              <FormField label="Satış Tevkifat Oranı" type="text-with-icons" />
              <FormField label="1. Alış İskonto Oranı" type="text" />
              <FormField label="1. Satış İskonto Oranı" type="text" />
              <FormField label="Bandrol" type="select" options={["Evet", "Hayır"]} defaultValue="Hayır" />
              <FormField label="Üretim Süresi" type="input-group" unit="Saniye" />
              <FormField label="Eşya Kap Cinsi" type="text-with-icons" />
              <FormField label="Şarj Ünitesi Seri Numarası" type="text" />
              <div className="pt-4">
                <FormField label="İlaç / Tıbbi Cihaz" type="select" options={["Seçiniz", "İlaç", "Tıbbi Cihaz"]} />
              </div>
            </div>

            {/* Column 3 */}
            <div className="space-y-3 bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
              <FormField label="Başlangıç Tarihi" type="date" defaultValue="01/01/2026" />
              <FormField label="Bitiş Tarihi" type="date" />
              <FormField label="Raf Ömrü ( gün )" type="number" />
              <FormField label="Garanti Takibi" type="select" options={["Evet", "Hayır"]} defaultValue="Hayır" />
              <FormField label="Alış Tevkifat Tipi" type="text-with-icons" />
              <FormField label="Satış Tevkifat Tipi" type="text-with-icons" />
              <FormField label="Satılabilir" type="select" options={["Evet", "Hayır"]} defaultValue="Evet" />
              <FormField label="Satın Alınabilir" type="select" options={["Evet", "Hayır"]} defaultValue="Evet" />
              <FormField label="Satışta Alternatif Kullanılabilir" type="select" options={["Evet", "Hayır"]} defaultValue="Hayır" />
              <FormField label="UTS Veri Aktarımı" type="select" options={["Evet", "Hayır"]} defaultValue="Hayır" />
              <FormField label="Varyant" type="select-with-icons-plus" options={["Evet", "Hayır"]} defaultValue="Hayır" />
              <FormField label="E-Belge Özel Matrah" type="text-with-icons" />
              <FormField label="Konaklama Vergisi" type="text-with-icons" />
              <FormField label="ADR" type="select" options={["Evet", "Hayır"]} defaultValue="Hayır" />
              <FormField label="Yatırım Teşvik Tipi" type="select" options={["Seçiniz", "Tip 1", "Tip 2"]} />
            </div>
          </div>

          {/* Bottom Tabs */}
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
            <div className="flex border-b border-slate-200 dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-900/50">
              {tabs.map((tab) => (
                <button 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-6 py-2.5 text-xs font-bold transition-colors border-r border-slate-200 dark:border-slate-800 ${
                    activeTab === tab.id 
                    ? "bg-[#475569] text-white" 
                    : "text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <div className="p-6 bg-[#475569]/5 dark:bg-slate-900/20 min-h-[300px]">
              {activeTab === "Değişkenler" && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                   <div className="space-y-3">
                     <FormField label="Özellik 1" type="text" />
                     <FormField label="Özellik 2" type="text" />
                     <FormField label="Özellik 3" type="text" />
                   </div>
                </div>
              )}
              {activeTab === "Oranlar" && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-3">
                  <div className="space-y-3">
                    <FormField label="Ötv Maliyete Dahil Edilsin Mi?" type="select" options={["Evet", "Hayır"]} defaultValue="Hayır" />
                    <FormField label="Ötv Uygulanacak Tutar" type="number" />
                    <FormField label="Alış İskonto Oranı 1" type="number" />
                    <FormField label="Alış İskonto Oranı 2" type="number" />
                    <FormField label="Alış İskonto Oranı 3" type="number" />
                  </div>
                  <div className="space-y-3">
                    <FormField label="Satış İskonto Oranı 1" type="number" />
                    <FormField label="Satış İskonto Oranı 2" type="number" />
                    <FormField label="Satış İskonto Oranı 3" type="number" />
                    <FormField label="Perakende Alış Kdv Oranı" type="text-with-icons" />
                    <FormField label="Perakende Satış Kdv Oranı" type="text-with-icons" />
                  </div>
                  <div className="space-y-3">
                    <FormField label="Toptan Alış Kdv Oranı" type="text-with-icons" />
                    <FormField label="Toptan Satış Kdv Oranı" type="text-with-icons" />
                    <FormField label="Alış Tevkifat Oranı" type="text-with-icons" />
                    <FormField label="Satış Tevkifat Oranı" type="text-with-icons" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Footer Actions */}
      <div className="bg-white dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-end gap-3">
        <button onClick={onClose} className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors">
          Vazgeç
        </button>
        <button 
          onClick={() => {
            // In a real app, you would save the data here
            if (onSuccess) onSuccess();
            onClose();
          }}
          className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
        >
          <Save size={16} />
          Kaydet
        </button>
      </div>
    </div>
  );
}

function FormField({ label, type, options, defaultValue, unit }: any) {
  const labelColor = ["Kod", "Kart Adı", "Stok Kartı Tipi", "Temel Ölçü Birimi"].includes(label) ? "text-red-700 dark:text-red-500" : "text-slate-600 dark:text-slate-400";

  return (
    <div className="grid grid-cols-12 items-center gap-2">
      <label className={`col-span-5 text-[11px] font-bold uppercase truncate ${labelColor}`}>{label}</label>
      <div className="col-span-7">
        {type === "select" ? (
          <select className="w-full px-2 py-1 bg-[#fcfdf2] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none focus:ring-1 focus:ring-indigo-500 h-7" defaultValue={defaultValue}>
            {options?.map((opt: string) => <option key={opt}>{opt}</option>)}
          </select>
        ) : type === "select-with-icons" ? (
          <div className="flex gap-1">
            <input type="text" className="flex-1 px-2 py-1 bg-[#fcfdf2] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none h-7" />
            <button className="p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded text-slate-500"><LayoutGrid size={12} /></button>
            <button className="p-1 bg-red-50 dark:bg-red-950/30 border border-slate-200 dark:border-slate-800 rounded text-red-500"><X size={12} /></button>
          </div>
        ) : type === "select-with-icons-plus" ? (
          <div className="flex gap-1">
             <select className="flex-1 px-2 py-1 bg-[#fcfdf2] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none h-7" defaultValue={defaultValue}>
              {options?.map((opt: string) => <option key={opt}>{opt}</option>)}
            </select>
            <button className="p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded text-slate-500"><LayoutGrid size={12} /></button>
            <button className="p-1 bg-orange-50 dark:bg-orange-950/30 border border-slate-200 dark:border-slate-800 rounded text-orange-500"><Plus size={12} /></button>
          </div>
        ) : type === "text-with-icons" ? (
          <div className="flex gap-1">
            <input type="text" className="flex-1 px-2 py-1 bg-[#fcfdf2] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none h-7" />
            <button className="p-1 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-800 rounded text-slate-500"><LayoutGrid size={12} /></button>
            <button className="p-1 bg-red-50 dark:bg-red-950/30 border border-slate-200 dark:border-slate-800 rounded text-red-500"><X size={12} /></button>
          </div>
        ) : type === "text-with-link" ? (
          <div className="flex gap-2">
            <input type="text" className="flex-1 px-2 py-1 bg-[#fcfdf2] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none h-7" />
            <button className="text-emerald-500"><Database size={14} /></button>
          </div>
        ) : type === "date" ? (
          <div className="flex gap-1 relative">
            <input type="text" className="flex-1 px-2 py-1 bg-[#fcfdf2] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none h-7" defaultValue={defaultValue} />
            <CalendarIcon className="absolute right-2 top-1.5 text-blue-400" size={14} />
          </div>
        ) : type === "input-group" ? (
          <div className="flex gap-1">
            <input type="text" className="flex-1 px-2 py-1 bg-[#fcfdf2] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none h-7" />
            <select className="w-20 px-1 py-1 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-[10px] outline-none h-7">
              <option>{unit}</option>
              <option>Dakika</option>
              <option>Saat</option>
            </select>
          </div>
        ) : type === "textarea" ? (
          <textarea className="w-full px-2 py-1 bg-[#fcfdf2] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none h-14 resize-none"></textarea>
        ) : (
          <input type={type} className="w-full px-2 py-1 bg-[#fcfdf2] dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none h-7" />
        )}
      </div>
    </div>
  );
}
