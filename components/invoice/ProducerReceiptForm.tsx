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

interface ProducerReceiptFormProps {
  onClose: () => void;
}

export default function ProducerReceiptForm({ onClose }: ProducerReceiptFormProps) {
  const [items, setItems] = useState([
    { id: "1", card: "00983 - DOMATES", depo: "02.02 - KEPEZ DEPO", miktar: "44,00000", birim: "Kg", fiyat: "65,00000", tutar: "2.860,00", aciklama: "" },
    { id: "2", card: "01002 - PATLICAN", depo: "02.02 - KEPEZ DEPO", miktar: "30,00000", birim: "Kg", fiyat: "85,00000", tutar: "2.550,00", aciklama: "" },
  ]);

  return (
    <div className="flex flex-col h-full bg-[#f0f0f0] text-slate-900 font-sans">
      {/* Top Header */}
      <div className="bg-[#e1e5e8] px-4 py-1 border-b border-slate-300 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-bold text-slate-700">Müstahsil Makbuzu</span>
        </div>
        <div className="flex items-center gap-1">
          <button className="px-6 py-1 bg-[#4a6174] text-white text-xs font-bold hover:bg-[#3d5162] transition-colors">Listeye Dön</button>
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
                      </select>
                      <button className="p-1 bg-green-50 border border-slate-300 rounded text-green-600"><Plus size={10} /></button>
                    </div>
                  </div>
                  <SidebarInput label="No" value="1" />
                  <SidebarInput label="Tarih" value="30/01/2026" type="date" />
                  <SidebarInput label="Saat" value="18:37" />
                  <SidebarInput label="Vade Gün" value="" />
                  <SidebarInput label="Vade Tarihi" value="30/01/2026" type="date" />
                  <SidebarInput label="Takip No" value="" hasIcons />
                  <SidebarInput label="Açıklama" value="" />
                </div>
              </div>

              {/* Hareket Bilgileri Section */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold text-orange-600 uppercase border-b pb-1">Hareket Bilgileri</h4>
                <div className="space-y-2">
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase">Cari Tipi</label>
                    <select className="col-span-8 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                      <option>Müşteri</option>
                      <option>Tedarikçi</option>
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
                  <SidebarInput label="Depo" value="01 - MERKEZ DEPO >> MERKEZ" hasIcons />
                  <SidebarInput label="Personel" value="" hasIcons />
                  <div className="grid grid-cols-12 gap-2 items-center">
                    <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase">Müstahsil Durumu</label>
                    <input type="text" value="Açık" readOnly className="col-span-8 px-1 py-0.5 bg-slate-50 border border-slate-300 rounded text-[11px] outline-none h-6" />
                  </div>
                </div>
              </div>

              {/* Taxes Section */}
              <div className="space-y-2">
                <h4 className="text-[11px] font-bold text-orange-600 uppercase border-b pb-1">Vergi Bilgileri</h4>
                <div className="space-y-1">
                  <div className="grid grid-cols-12 gap-1 mb-1">
                    <div className="col-span-6" />
                    <div className="col-span-3 text-[9px] font-bold text-center uppercase">Oran</div>
                    <div className="col-span-3 text-[9px] font-bold text-center uppercase">Tutar</div>
                  </div>
                  <SidebarTaxRow label="Bağkur" />
                  <SidebarTaxRow label="Stopaj" />
                  <SidebarTaxRow label="Borsa" />
                  <SidebarTaxRow label="Mera" />
                  <SidebarTaxRow label="Komisyon" />
                  <SidebarTaxRow label="Kdv" />
                </div>
              </div>
            </div>
          </div>

          {/* Right Column - Entry Form & Table */}
          <div className="col-span-12 lg:col-span-9 space-y-4 overflow-y-auto custom-scrollbar pr-1">
            {/* Entry Form */}
            <div className="bg-[#f8f9fa] p-4 rounded border border-slate-200">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-2">
                <div className="space-y-2">
                  <InputGroup label="Kart Türü" type="select" options={["Stok", "Hizmet", "Gider"]} value="Stok" />
                  <InputGroup label="Miktar" value="0,00" />
                  <InputGroup label="Mera Adet" value="0,00" />
                  <InputGroup label="Lot No" />
                  <InputGroup label="Açıklama" />
                </div>
                <div className="space-y-2">
                  <InputGroup label="Kart" hasSearch hasX hasDatabase />
                  <InputGroup label="Ölçü Birim" hasSearch hasX />
                  <InputGroup label="Tutar" value="0,00" />
                </div>
                <div className="space-y-2">
                  <div className="h-6" />
                  <InputGroup label="Bir. Fiy." hasSearch hasX />
                </div>
              </div>

              <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-200">
                <div className="flex items-center gap-2 flex-1">
                  <input type="checkbox" id="auto-save" className="w-3 h-3" />
                  <label htmlFor="auto-save" className="text-[11px] font-bold text-orange-600 uppercase">Otomatik Kaydet</label>
                </div>
                <div className="flex gap-1">
                  <button className="px-4 py-1 bg-green-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-green-700 transition-colors"><Save size={12} /> Kaydet</button>
                  <button className="px-4 py-1 bg-green-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-green-700 transition-colors"><Plus size={12} /> Yeni</button>
                  <button className="px-4 py-1 bg-red-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-red-700 transition-colors"><X size={12} /> Sil</button>
                  <button className="px-4 py-1 bg-[#4a6174] text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-[#3d5162] transition-colors"><Copy size={12} /> Kopyala</button>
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
                    <th className="px-2 py-1 text-left border-r border-slate-500">Depo</th>
                    <th className="px-2 py-1 text-right border-r border-slate-500">Miktar</th>
                    <th className="px-2 py-1 text-left border-r border-slate-500">Ölçü Birim</th>
                    <th className="px-2 py-1 text-right border-r border-slate-500">Birim Fiyat</th>
                    <th className="px-2 py-1 text-right border-r border-slate-500">Tutar</th>
                    <th className="px-2 py-1 text-left">Açıklama</th>
                  </tr>
                </thead>
                <tbody className="bg-white">
                  {items.map((item, index) => (
                    <tr key={item.id} className="border-b border-slate-200 hover:bg-blue-50 transition-colors">
                      <td className="px-2 py-1 border-r border-slate-200 text-center">{index + 1}</td>
                      <td className="px-2 py-1 border-r border-slate-200">{item.card}</td>
                      <td className="px-2 py-1 border-r border-slate-200">{item.depo}</td>
                      <td className="px-2 py-1 border-r border-slate-200 text-right">{item.miktar}</td>
                      <td className="px-2 py-1 border-r border-slate-200">{item.birim}</td>
                      <td className="px-2 py-1 border-r border-slate-200 text-right">{item.fiyat}</td>
                      <td className="px-2 py-1 border-r border-slate-200 text-right">{item.tutar}</td>
                      <td className="px-2 py-1">{item.aciklama}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals Footer */}
            <div className="bg-[#f8f9fa] p-3 border border-slate-300 rounded">
              <div className="grid grid-cols-2 md:grid-cols-5 gap-x-4 gap-y-1">
                <SummaryRow label="Tutar" value="12.908,00" />
                <SummaryRow label="Stopaj Toplam" value="258,16" />
                <SummaryRow label="Borsa Toplam" value="12,65" />
                <SummaryRow label="Kdv Toplamı" value="0,00" />
                <SummaryRow label="Bağkur Toplam" value="0,00" />
                <SummaryRow label="Komisyon Toplamı" value="0,00" />
                <SummaryRow label="Komisyon Kdv" value="0,00" />
                <div className="hidden md:block" />
                <SummaryRow label="Toplam" value="12.908,00" />
                <SummaryRow label="Genel Toplam" value="12.637,19" />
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

function SidebarTaxRow({ label }: { label: string }) {
  return (
    <div className="grid grid-cols-12 gap-1 items-center">
      <label className="col-span-6 text-[10px] font-bold text-red-800 uppercase truncate">{label}</label>
      <div className="col-span-3">
        <input type="text" className="w-full px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[10px] outline-none h-5" />
      </div>
      <div className="col-span-3">
        <input type="text" value="0,00" readOnly className="w-full px-1 py-0.5 bg-slate-50 border border-slate-300 rounded text-[10px] outline-none h-5 text-right font-bold" />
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
