"use client";

import { useState } from "react";
import { X, Calendar, Calculator, Save, LayoutGrid } from "lucide-react";
import { cn } from "@/lib/utils";

interface Installment {
  id: string;
  type: string;
  dueDate: string;
  amount: number;
}

interface InstallmentModalProps {
  totalAmount: number;
  onClose: () => void;
  onSave: (installments: Installment[]) => void;
}

function InstallmentInput({ label, value, type = "text", onChange, readOnly, bgColor = "bg-[#fcfdf2]", labelColor = "text-slate-900" }: any) {
  return (
    <div className="grid grid-cols-12 items-center gap-2">
      <label className={cn("col-span-5 text-[11px] font-bold uppercase", labelColor)}>{label}</label>
      <div className="col-span-7">
        <input 
          type={type} 
          value={value} 
          onChange={onChange}
          readOnly={readOnly}
          className={cn("w-full px-2 py-1 border border-slate-300 rounded text-xs outline-none h-7 text-right font-bold", bgColor)} 
        />
      </div>
    </div>
  );
}

function PesinatDetailsModal({ onClose, onSave }: { onClose: () => void, onSave: () => void }) {
  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
      <div className="bg-[#f0f2f5] w-full max-w-lg rounded shadow-2xl overflow-hidden border border-slate-400">
        <div className="bg-orange-600 px-3 py-1.5 flex items-center justify-between text-white">
          <span className="text-xs font-bold uppercase tracking-wider">Peşinat Belge Bilgileri</span>
          <button onClick={onClose} className="hover:bg-red-700 transition-colors rounded p-0.5">
            <X size={16} />
          </button>
        </div>

        <div className="p-4 space-y-3">
          <div className="grid grid-cols-12 items-center gap-2">
            <label className="col-span-4 text-[11px] font-bold text-orange-700 uppercase">Cari Hareket</label>
            <div className="col-span-8">
              <select className="w-full px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-7 font-bold">
                <option>Tediye Makbuzu</option>
                <option>Gönderilen Havale</option>
                <option>Virman</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            <label className="col-span-4 text-[11px] font-bold text-slate-900 uppercase">Belge Seri</label>
            <div className="col-span-8 flex gap-1">
              <select className="flex-1 px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-7 font-bold">
                <option>A</option>
              </select>
              <input type="text" defaultValue="2227" className="w-20 px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-7 font-bold text-right" />
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            <label className="col-span-4 text-[11px] font-bold text-slate-900 uppercase">No</label>
            <div className="col-span-8">
              <input type="text" className="w-full px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-7" />
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            <label className="col-span-4 text-[11px] font-bold text-slate-900 uppercase">Tarih</label>
            <div className="col-span-8">
              <input type="date" defaultValue="2026-01-30" className="w-full px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-7" />
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            <label className="col-span-4 text-[11px] font-bold text-slate-900 uppercase">Açıklama</label>
            <div className="col-span-8">
              <input type="text" defaultValue="" className="w-full px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-7" />
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            <label className="col-span-4 text-[11px] font-bold text-slate-900 uppercase">Kasa Kartı</label>
            <div className="col-span-8 flex gap-1">
              <input type="text" className="flex-1 px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-7" />
              <button className="p-1 bg-white border border-slate-300 rounded text-blue-600"><LayoutGrid size={14} /></button>
              <button className="p-1 bg-white border border-slate-300 rounded text-red-600"><X size={14} /></button>
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            <label className="col-span-4 text-[11px] font-bold text-slate-900 uppercase">Döviz Cinsi</label>
            <div className="col-span-8">
              <input type="text" defaultValue="TRY" className="w-full px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-7" />
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            <label className="col-span-4 text-[11px] font-bold text-slate-900 uppercase">Kur</label>
            <div className="col-span-8">
              <input type="text" defaultValue="1,000000" className="w-full px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-7 text-right" />
            </div>
          </div>

          <div className="grid grid-cols-12 items-center gap-2">
            <label className="col-span-4 text-[11px] font-bold text-slate-900 uppercase">Düzenleyen</label>
            <div className="col-span-8 flex gap-1">
              <input type="text" className="flex-1 px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-7" />
              <button className="p-1 bg-white border border-slate-300 rounded text-blue-600"><LayoutGrid size={14} /></button>
            </div>
          </div>
        </div>

        <div className="bg-[#5c7080] p-1.5 flex justify-end">
          <button 
            onClick={onSave}
            className="px-6 py-1 bg-[#5c7080] border border-white/30 text-white text-xs font-bold rounded hover:bg-slate-600 transition-colors"
          >
            Kaydet
          </button>
        </div>
      </div>
    </div>
  );
}

export default function InstallmentModal({ totalAmount, onClose, onSave }: InstallmentModalProps) {
  const [pesinatTutar, setPesinatTutar] = useState(0);
  const [taksitSayisi, setTaksitSayisi] = useState(5);
  const [vadeGunAraligi, setVadeGunAraligi] = useState(30);
  const [vadeAyGun, setVadeAyGun] = useState("");
  const [baslangicTarihi, setBaslangicTarihi] = useState("2026-02-28");
  const [installments, setInstallments] = useState<Installment[]>([]);
  const [showPesinatDetails, setShowPesinatDetails] = useState(false);

  const taksitlenecekTutar = totalAmount - pesinatTutar;

  const handleCalculate = () => {
    const newInstallments: Installment[] = [];
    
    if (pesinatTutar > 0) {
      newInstallments.push({
        id: "pesinat",
        type: "Peşinat",
        dueDate: new Date().toISOString().split('T')[0],
        amount: pesinatTutar
      });
    }

    if (taksitSayisi > 0 && taksitlenecekTutar > 0) {
      const baseAmount = Math.floor((taksitlenecekTutar / taksitSayisi) * 100) / 100;
      let remaining = taksitlenecekTutar;
      const startDate = new Date(baslangicTarihi);

      for (let i = 1; i <= taksitSayisi; i++) {
        let currentAmount = baseAmount;
        if (i === taksitSayisi) {
          currentAmount = Math.round(remaining * 100) / 100;
        }
        remaining -= currentAmount;

        const dueDate = new Date(startDate);
        dueDate.setDate(startDate.getDate() + (i - 1) * vadeGunAraligi);

        newInstallments.push({
          id: i.toString(),
          type: `${i}.Taksit`,
          dueDate: dueDate.toISOString().split('T')[0],
          amount: currentAmount
        });
      }
    }

    setInstallments(newInstallments);
  };

  const handleSave = () => {
    if (pesinatTutar > 0) {
      setShowPesinatDetails(true);
    } else {
      onSave(installments);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      <div className="bg-[#f0f2f5] w-full max-w-5xl rounded shadow-2xl overflow-hidden border border-slate-400">
        <div className="bg-[#5c7080] px-3 py-1.5 flex items-center justify-between text-white">
          <span className="text-xs font-bold uppercase tracking-wider">Taksitlendirme</span>
          <button onClick={onClose} className="hover:bg-red-600 transition-colors rounded p-0.5">
            <X size={16} />
          </button>
        </div>

        <div className="p-4 grid grid-cols-12 gap-6 min-h-[400px]">
          <div className="col-span-12 lg:col-span-5 space-y-2">
            <InstallmentInput 
              label="Toplam Tutar" 
              value={totalAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} 
              readOnly 
              bgColor="bg-[#e9ecef]"
            />
            <InstallmentInput 
              label="Peşinat Tutar" 
              type="number"
              value={pesinatTutar} 
              onChange={(e: any) => setPesinatTutar(Number(e.target.value))}
            />
            <InstallmentInput 
              label="Taksitlenecek Tutar" 
              value={taksitlenecekTutar.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} 
              readOnly 
              bgColor="bg-[#e9ecef]"
              labelColor="text-red-800"
            />
            <InstallmentInput 
              label="Taksit Sayısı" 
              type="number"
              value={taksitSayisi} 
              onChange={(e: any) => setTaksitSayisi(Number(e.target.value))}
              labelColor="text-red-800"
            />
            <InstallmentInput 
              label="Taksit Vade Gün Aralığı" 
              type="number"
              value={vadeGunAraligi} 
              onChange={(e: any) => setVadeGunAraligi(Number(e.target.value))}
            />
            <InstallmentInput 
              label="Taksit Vade Ay Gün" 
              value={vadeAyGun} 
              onChange={(e: any) => setVadeAyGun(e.target.value)}
            />
            <InstallmentInput 
              label="Taksit Başlangıç Tarihi" 
              type="date"
              value={baslangicTarihi} 
              onChange={(e: any) => setBaslangicTarihi(e.target.value)}
              labelColor="text-red-800"
            />
          </div>

          <div className="col-span-12 lg:col-span-7 flex flex-col">
            <div className="flex-1 border border-slate-400 rounded bg-white overflow-hidden flex flex-col">
              <table className="w-full border-collapse text-[11px]">
                <thead>
                  <tr className="bg-[#5c7080] text-white">
                    <th className="px-2 py-1.5 text-left border-r border-slate-400 w-1/3">Nevi</th>
                    <th className="px-2 py-1.5 text-left border-r border-slate-400 w-1/3">Vade Tarihi</th>
                    <th className="px-2 py-1.5 text-right w-1/3">Tutar</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {installments.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="px-2 py-10 text-center text-slate-400 italic">Hesapla butonuna basarak taksitleri oluşturun</td>
                    </tr>
                  ) : (
                    <>
                      {installments.map((inst) => (
                        <tr key={inst.id} className={cn(inst.type === "Peşinat" ? "bg-orange-50" : "bg-white")}>
                          <td className="px-2 py-1.5 font-bold border-r border-slate-200">{inst.type}</td>
                          <td className="px-2 py-1 border-r border-slate-200">
                            <div className="flex items-center gap-1">
                              <input 
                                type="date" 
                                defaultValue={inst.dueDate} 
                                className="w-full bg-transparent outline-none border border-transparent focus:border-blue-400 px-1"
                                readOnly
                              />
                              <Calendar size={12} className="text-blue-500" />
                            </div>
                          </td>
                          <td className="px-2 py-1 text-right">
                            <input 
                              type="text" 
                              value={inst.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} 
                              className="w-full bg-transparent text-right outline-none border border-transparent focus:border-blue-400 px-1 font-bold"
                              readOnly
                            />
                          </td>
                        </tr>
                      ))}
                      <tr className="bg-slate-50 font-bold border-t-2 border-slate-400">
                        <td className="px-2 py-1.5 text-red-800 border-r border-slate-200">Taksitlenecek Tutar</td>
                        <td className="px-2 py-1.5 border-r border-slate-200"></td>
                        <td className="px-2 py-1.5 text-right text-green-700">{taksitlenecekTutar.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                      </tr>
                      <tr className="bg-slate-100 font-bold">
                        <td className="px-2 py-1.5 text-red-800 border-r border-slate-200">Toplam Tutar</td>
                        <td className="px-2 py-1.5 border-r border-slate-200"></td>
                        <td className="px-2 py-1.5 text-right text-green-700">{totalAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                      </tr>
                    </>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="bg-[#5c7080] p-1.5 flex justify-end gap-1">
          <button 
            onClick={handleCalculate}
            className="px-6 py-1 bg-[#5c7080] border border-white/30 text-white text-xs font-bold rounded hover:bg-slate-600 transition-colors flex items-center gap-2"
          >
            <Calculator size={14} />
            Hesapla
          </button>
          <button 
            onClick={handleSave}
            className="px-6 py-1 bg-[#5c7080] border border-white/30 text-white text-xs font-bold rounded hover:bg-slate-600 transition-colors flex items-center gap-2"
          >
            <Save size={14} />
            Kaydet
          </button>
        </div>
      </div>

      {showPesinatDetails && (
        <PesinatDetailsModal 
          onClose={() => setShowPesinatDetails(false)}
          onSave={() => {
            setShowPesinatDetails(false);
            onSave(installments);
          }}
        />
      )}
    </div>
  );
}
