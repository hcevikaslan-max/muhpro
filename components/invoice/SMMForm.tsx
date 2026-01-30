"use client";

import { cn } from "@/lib/utils";
import { useState, useEffect } from "react";
import { 
  Plus, 
  Trash2, 
  Save, 
  X, 
  Copy, 
  RefreshCcw, 
  FileText,
  Calendar,
  Clock,
  User,
  LayoutGrid,
  Database,
  Hash,
  Info,
  ChevronDown,
  Search,
  Book,
  BookOpen
} from "lucide-react";

interface SMMFormProps {
  onClose: () => void;
}

export default function SMMForm({ onClose }: SMMFormProps) {
  const [faturaTuru, setFaturaTuru] = useState("Mal/Hizmet Faturası");
  const [items, setItems] = useState([{ id: "1", card: "740.04.28 ZİRAİ İLAÇ STOPAJLI ALIMLAR (TRY)", tutar: "44.444,45", aciklama: "" }]);

  return (
    <div className="flex flex-col h-full bg-[#f0f0f0] text-slate-900 font-sans">
      {/* Top Header */}
      <div className="bg-[#e1e5e8] px-4 py-1 border-b border-slate-300 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-700">Fatura {">"} Serbest Meslek Makbuzu</span>
        </div>
        <div className="flex items-center gap-1">
          <button className="px-6 py-1 bg-[#4a6174] text-white text-xs font-bold hover:bg-[#3d5162] transition-colors">Listeye Dön</button>
          <button className="px-6 py-1 bg-[#4a6174] text-white text-xs font-bold hover:bg-[#3d5162] transition-colors">Muhasebe Fişi</button>
          <button onClick={onClose} className="ml-2 text-slate-500 hover:text-red-600"><X size={20} /></button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden p-4">
        {/* Main Layout Grid */}
        <div className="grid grid-cols-12 gap-4 h-full">
          {/* Left Column - Document Details (Sidebar) */}
          <div className="col-span-12 lg:col-span-3 space-y-4 overflow-y-auto pr-2 custom-scrollbar border-r border-slate-200">
            <div className="bg-white p-3 rounded border border-slate-200 shadow-sm space-y-4">
              {/* Belge Bilgileri Section */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold text-orange-600 uppercase border-b pb-1">Belge Bilgileri</h4>
                <div className="space-y-2">
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase">Belge Seri</label>
                    <div className="col-span-8 flex gap-1">
                      <select className="flex-1 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                        <option>A</option>
                        <option>B</option>
                        <option>C</option>
                      </select>
                      <button className="p-1 bg-green-50 border border-slate-300 rounded text-green-600"><Plus size={10} /></button>
                    </div>
                  </div>
                  <SidebarInput label="No" value="43" />
                  <SidebarInput label="Tarih" value="30/01/2026" type="date" />
                  <SidebarInput label="Saat" value="18:41" />
                  <SidebarInput label="Vade Gün" value="" />
                  <SidebarInput label="Vade Tarihi" value="30/01/2026" type="date" />
                  <SidebarInput label="Takip No" value="SMM2025000000001" hasIcons />
                  <SidebarInput label="Açıklama" value="" />
                </div>
              </div>

              {/* Hareket Bilgileri Section */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold text-orange-600 uppercase border-b pb-1">Hareket Bilgileri</h4>
                <div className="space-y-2">
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase">Fatura Türü</label>
                    <select 
                      value={faturaTuru}
                      onChange={(e: any) => setFaturaTuru(e.target.value)}
                      className="col-span-8 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6"
                    >
                      <option>Mal/Hizmet Faturası</option>
                      <option>İade Faturası</option>
                    </select>
                  </div>
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase">Cari Tipi</label>
                    <select className="col-span-8 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                      <option>Tedarikçi</option>
                      <option>Müşteri</option>
                    </select>
                  </div>
                  <SidebarInput label="Cari Kodu" value="" hasIcons />
                  <SidebarInput label="Döviz Cinsi" value="TRY" />
                  <SidebarInput label="Kur" value="1,0000" />
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase">Depo Seçim</label>
                    <select className="col-span-8 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                      <option>Sabit</option>
                      <option>Değişken</option>
                    </select>
                  </div>
                  <SidebarInput label="Depo" value="" hasIcons />
                  <SidebarInput label="Personel" value="" hasIcons />
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase">Kdv Şekli</label>
                    <select className="col-span-8 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                      <option>Kdv Hariç</option>
                      <option>Kdv Dahil</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Entry Form & Table */}
          <div className="col-span-12 lg:col-span-9 space-y-4 overflow-y-auto custom-scrollbar pr-1">
            {/* Entry Form */}
            <div className="bg-[#f8f9fa] p-4 rounded border border-slate-200">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-2">
                <div className="space-y-2">
                  <InputGroup label="Kart Türü" type="select" options={["Gider", "Hizmet", "Stok"]} value="Gider" />
                  <InputGroup label="İskonto" value="0,00" hasIcons />
                  <InputGroup label="Tevkifat" value="0,00" hasX />
                  <InputGroup label="Açıklama" />
                </div>
                <div className="space-y-2">
                  <InputGroup label="Kart" hasSearch hasX hasDatabase />
                  <InputGroup label="İsk. Tut." value="0,00" hasIcons />
                  <InputGroup label="Tev. Tut." value="0,00" />
                  <InputGroup label="Satır Top." value="0,00" />
                </div>
                <div className="space-y-2">
                  <div className="h-6" />
                  <InputGroup label="Kdv" value="0,00" hasSearch hasX />
                  <InputGroup label="Stopaj" value="0,00" />
                </div>
                <div className="space-y-2">
                  <InputGroup label="Tutar" value="0,00" hasIcons />
                  <InputGroup label="Kdv Tut." value="0,00" />
                  <InputGroup label="Stp. Tut." value="0,00" />
                </div>
              </div>

              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-200">
                <div className="flex items-center gap-2 flex-1">
                  <input type="checkbox" id="auto-save" className="w-3 h-3" />
                  <label htmlFor="auto-save" className="text-[11px] font-bold text-orange-600 uppercase">Otomatik Kaydet</label>
                </div>
                <div className="flex gap-1">
                  <button className="px-4 py-1 bg-red-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-red-700 transition-colors"><Trash2 size={12} /> Toplu Sil</button>
                  <button className="px-4 py-1 bg-green-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-green-700 transition-colors"><Save size={12} /> Kaydet</button>
                  <button className="px-4 py-1 bg-green-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-green-700 transition-colors"><Plus size={12} /> Yeni</button>
                  <button className="px-4 py-1 bg-red-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-red-700 transition-colors"><X size={12} /> Sil</button>
                  <button className="px-4 py-1 bg-[#4a6174] text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-[#3d5162] transition-colors"><Copy size={12} /> Kopyala</button>
                  <button className="px-4 py-1 bg-blue-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-blue-700 transition-colors"><RefreshCcw size={12} /> Aktarım</button>
                </div>
              </div>
            </div>

            {/* Table */}
            <div className="border border-slate-300 rounded overflow-hidden">
              <table className="w-full text-[11px]">
                <thead className="bg-[#4a6174] text-white sticky top-0">
                  <tr>
                    <th className="px-2 py-1 text-left border-r border-slate-500 w-8">#</th>
                    <th className="px-2 py-1 text-left border-r border-slate-500">Kart</th>
                    <th className="px-2 py-1 text-right border-r border-slate-500 w-32">Tutar</th>
                    <th className="px-2 py-1 text-left w-48">Açıklama</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {items.map((item, index) => (
                    <tr key={item.id} className="border-b border-slate-200 hover:bg-blue-50 transition-colors">
                      <td className="px-2 py-1 border-r border-slate-200 text-center">{index + 1}</td>
                      <td className="px-2 py-1 border-r border-slate-200">{item.card}</td>
                      <td className="px-2 py-1 border-r border-slate-200 text-right">{item.tutar}</td>
                      <td className="px-2 py-1">{item.aciklama}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Footer */}
            <div className="bg-[#f8f9fa] p-3 border border-slate-300 rounded">
              <div className="grid grid-cols-2 md:grid-cols-4 gap-x-12 gap-y-1">
                <TotalRow label="Tutar" value="44.444,45" />
                <TotalRow label="İskonto Tutar" value="0,00" hasIcons />
                <TotalRow label="Toplu İskonto" value="0,00" />
                <TotalRow label="İskonto Sonrası Tutar" value="44.444,45" />
                <TotalRow label="Kdv Tutar" value="4.444,44" hasPie />
                <TotalRow label="Ötv Tutarı" value="0,00" />
                <TotalRow label="Tevkifat Tutar" value="0,00" />
                <TotalRow label="Genel Toplam" value="40.000,00" isBold />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function SidebarInput({ label, value, type = "text", hasIcons }: any) {
  return (
    <div className="grid grid-cols-12 gap-2 items-center">
      <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase truncate">{label}</label>
      <div className="col-span-8 flex gap-1">
        <div className="flex-1 relative">
          <input 
            type="text" 
            defaultValue={value} 
            className="w-full px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" 
          />
          {type === "date" && <Calendar className="absolute right-1 top-1 text-blue-400" size={10} />}
        </div>
        {hasIcons && (
          <div className="flex gap-0.5">
            <button className="p-0.5 bg-slate-100 border border-slate-300 rounded text-blue-600"><Search size={10} /></button>
            <button className="p-0.5 bg-red-50 border border-slate-300 rounded text-red-600"><X size={10} /></button>
          </div>
        )}
      </div>
    </div>
  );
}

function InputGroup({ label, value, type = "text", options, hasPlus, hasSearch, hasX, hasIcons, hasDatabase, onChange }: any) {
  return (
    <div className="grid grid-cols-12 items-center gap-2">
      <label className="col-span-4 text-[11px] font-bold text-red-800 uppercase truncate">{label}</label>
      <div className="col-span-8 flex gap-1">
        {type === "select" ? (
          <select 
            value={value} 
            onChange={onChange}
            className="flex-1 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6"
          >
            {options?.map((opt: string) => <option key={opt}>{opt}</option>)}
          </select>
        ) : type === "date" ? (
          <div className="flex-1 relative">
            <input type="text" value={value} className="w-full px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" />
            <Calendar className="absolute right-1 top-1 text-blue-400" size={12} />
          </div>
        ) : (
          <input 
            type="text" 
            value={value} 
            className="flex-1 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" 
          />
        )}
        {hasPlus && <button className="p-1 bg-green-50 border border-slate-300 rounded text-green-600"><Plus size={12} /></button>}
        {hasIcons && (
          <>
            <button className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600"><LayoutGrid size={12} /></button>
            <button className="p-1 bg-red-50 border border-slate-300 rounded text-red-600"><X size={12} /></button>
          </>
        )}
        {hasSearch && <button className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600"><LayoutGrid size={12} /></button>}
        {hasX && <button className="p-1 bg-red-50 border border-slate-300 rounded text-red-600"><X size={12} /></button>}
        {hasDatabase && <button className="p-1 bg-orange-50 border border-slate-300 rounded text-orange-600"><Database size={12} /></button>}
        {label === "Belge Seri" && <button className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600"><Book size={12} /></button>}
        {label === "Belge Seri" && <button className="p-1 bg-slate-100 border border-slate-300 rounded text-green-600"><BookOpen size={12} /></button>}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string, value: string }) {
  return (
    <div className="flex justify-between items-center gap-2">
      <span className="text-[10px] font-bold text-slate-500 uppercase">{label}</span>
      <span className="text-[10px] font-bold text-slate-900 truncate">{value}</span>
    </div>
  );
}

function TotalRow({ label, value, isBold, hasIcons, hasPie }: any) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-[11px] font-bold text-slate-500">{label}</span>
      <div className="flex items-center gap-2">
        {hasPie && <div className="w-3 h-3 rounded-full bg-blue-500 border border-slate-300" />}
        <span className={cn("text-[11px] font-bold", isBold ? "text-slate-900" : "text-slate-700")}>{value}</span>
        {hasIcons && <button className="text-blue-500"><LayoutGrid size={12} /></button>}
      </div>
    </div>
  );
}
