"use client";

import { useState, useEffect } from "react";
import { 
  Plus, 
  Trash2, 
  Save, 
  Calculator, 
  FileText,
  RefreshCcw,
  Search,
  X
} from "lucide-react";
import { toast } from "react-hot-toast";

interface TevkifatOran {
  id: string;
  oran: string;
  order: number;
}

interface TevkifatTip {
  id: string;
  tip: string;
  code?: string;
}

export default function TevkifatDefinitionsPage() {
  const [orans, setOrans] = useState<TevkifatOran[]>([]);
  const [tips, setTips] = useState<TevkifatTip[]>([]);
  const [loading, setLoading] = useState(true);
  
  const [newOran, setNewOran] = useState({ oran: "", order: 0 });
  const [newTip, setNewTip] = useState({ tip: "", code: "" });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [oransRes, tipsRes] = await Promise.all([
        fetch("/api/sa/tevkifat-oran"),
        fetch("/api/sa/tevkifat-tip")
      ]);
      
      const oransData = await oransRes.json();
      const tipsData = await tipsRes.json();
      
      setOrans(oransData);
      setTips(tipsData);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast.error("Veriler yüklenirken hata oluştu.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddOran = async () => {
    if (!newOran.oran) return;
    try {
      const res = await fetch("/api/sa/tevkifat-oran", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newOran),
      });
      if (res.ok) {
        toast.success("Tevkifat oranı eklendi.");
        setNewOran({ oran: "", order: 0 });
        fetchData();
      }
    } catch (error) {
      toast.error("Ekleme sırasında hata oluştu.");
    }
  };

  const handleAddTip = async () => {
    if (!newTip.tip) return;
    try {
      const res = await fetch("/api/sa/tevkifat-tip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newTip),
      });
      if (res.ok) {
        toast.success("Tevkifat tipi eklendi.");
        setNewTip({ tip: "", code: "" });
        fetchData();
      }
    } catch (error) {
      toast.error("Ekleme sırasında hata oluştu.");
    }
  };

  const handleDeleteOran = async (id: string) => {
    if (!confirm("Bu oranı silmek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`/api/sa/tevkifat-oran?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Tevkifat oranı silindi.");
        fetchData();
      }
    } catch (error) {
      toast.error("Silme sırasında hata oluştu.");
    }
  };

  const handleDeleteTip = async (id: string) => {
    if (!confirm("Bu tipi silmek istediğinize emin misiniz?")) return;
    try {
      const res = await fetch(`/api/sa/tevkifat-tip?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        toast.success("Tevkifat tipi silindi.");
        fetchData();
      }
    } catch (error) {
      toast.error("Silme sırasında hata oluştu.");
    }
  };

  return (
    <div className="space-y-8 p-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Tevkifat Tanımlamaları</h1>
          <p className="text-slate-500 text-sm">Sistem genelindeki tevkifat oranlarını ve tiplerini yönetin.</p>
        </div>
        <button 
          onClick={fetchData}
          className="p-2 text-slate-500 hover:text-blue-600 transition-colors"
        >
          <RefreshCcw size={20} />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Tevkifat Oranları Section */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
            <Calculator className="text-blue-600" size={20} />
            <h2 className="font-bold text-slate-800">Tevkifat Oranları</h2>
          </div>
          <div className="p-4 space-y-4">
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Örn: 5/10" 
                value={newOran.oran}
                onChange={(e) => setNewOran({...newOran, oran: e.target.value})}
                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <input 
                type="number" 
                placeholder="Sıra" 
                value={newOran.order}
                onChange={(e) => setNewOran({...newOran, order: parseInt(e.target.value)})}
                className="w-20 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button 
                onClick={handleAddOran}
                className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus size={20} />
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-100">
                    <th className="pb-2 font-semibold">Sıra</th>
                    <th className="pb-2 font-semibold">Oran</th>
                    <th className="pb-2 font-semibold text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {orans.map((oran) => (
                    <tr key={oran.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-2 text-slate-600">{oran.order}</td>
                      <td className="py-2 font-medium text-slate-800">{oran.oran}</td>
                      <td className="py-2 text-right">
                        <button 
                          onClick={() => handleDeleteOran(oran.id)}
                          className="p-1 text-red-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {orans.length === 0 && !loading && (
                    <tr>
                      <td colSpan={3} className="py-4 text-center text-slate-400">Kayıt bulunamadı.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Tevkifat Tipleri Section */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-100 bg-slate-50/50 flex items-center gap-2">
            <FileText className="text-blue-600" size={20} />
            <h2 className="font-bold text-slate-800">Tevkifat Tipleri</h2>
          </div>
          <div className="p-4 space-y-4">
            <div className="flex gap-2">
              <input 
                type="text" 
                placeholder="Tevkifat Tipi Açıklaması" 
                value={newTip.tip}
                onChange={(e) => setNewTip({...newTip, tip: e.target.value})}
                className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <input 
                type="text" 
                placeholder="Kod" 
                value={newTip.code}
                onChange={(e) => setNewTip({...newTip, code: e.target.value})}
                className="w-24 px-3 py-2 border border-slate-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              <button 
                onClick={handleAddTip}
                className="p-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <Plus size={20} />
              </button>
            </div>

            <div className="overflow-x-auto max-h-[400px] overflow-y-auto custom-scrollbar">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-100 sticky top-0 bg-white">
                    <th className="pb-2 font-semibold">Kod</th>
                    <th className="pb-2 font-semibold">Tip Açıklaması</th>
                    <th className="pb-2 font-semibold text-right">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {tips.map((tip) => (
                    <tr key={tip.id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="py-2 text-slate-500 font-mono text-xs">{tip.code || "-"}</td>
                      <td className="py-2 font-medium text-slate-800 truncate max-w-[200px]" title={tip.tip}>
                        {tip.tip}
                      </td>
                      <td className="py-2 text-right">
                        <button 
                          onClick={() => handleDeleteTip(tip.id)}
                          className="p-1 text-red-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {tips.length === 0 && !loading && (
                    <tr>
                      <td colSpan={3} className="py-4 text-center text-slate-400">Kayıt bulunamadı.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
