"use client";

import { useState } from "react";
import { 
  Package, 
  Plus, 
  Search, 
  Filter, 
  Download,
  LayoutGrid,
  List,
  MoreVertical,
  Trash2,
  Edit,
  FileText
} from "lucide-react";
import StockCardForm from "@/components/stock/StockCardForm";

export default function StockCardsPage() {
  const [showForm, setShowForm] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("list");

  if (showForm) {
    return (
      <div className="flex-1 p-6 bg-slate-100 dark:bg-slate-900 overflow-hidden">
        <StockCardForm onClose={() => setShowForm(false)} />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center">
              <Package size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Stok Kartları</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Ürün ve hizmet tanımlarınızı yönetin</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
              <Download size={16} />
              Dışa Aktar
            </button>
            <button 
              onClick={() => setShowForm(true)}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 transition-colors"
            >
              <Plus size={16} />
              Yeni Stok Kartı
            </button>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6 custom-scrollbar">
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
          {/* Toolbar */}
          <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
                <input 
                  type="text" 
                  placeholder="Ürün adı, kodu, barkod ara..."
                  className="pl-10 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm outline-none focus:ring-2 focus:ring-indigo-600/50 w-64"
                />
              </div>
              <button className="p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg border border-slate-200 dark:border-slate-800">
                <Filter size={18} />
              </button>
            </div>

            <div className="flex items-center gap-2 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
              <button 
                onClick={() => setViewMode("list")}
                className={`p-1.5 rounded-md transition-all ${viewMode === "list" ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600" : "text-slate-500"}`}
              >
                <List size={18} />
              </button>
              <button 
                onClick={() => setViewMode("grid")}
                className={`p-1.5 rounded-md transition-all ${viewMode === "grid" ? "bg-white dark:bg-slate-700 shadow-sm text-indigo-600" : "text-slate-500"}`}
              >
                <LayoutGrid size={18} />
              </button>
            </div>
          </div>

          {/* Table / Grid */}
          <div className="min-h-[400px]">
            {viewMode === "list" ? (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-100 dark:border-slate-800">
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Kod / Ürün Adı</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Kategori</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Birim</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Miktar</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Durum</th>
                    <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider w-20">İşlem</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  <tr className="group hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                    <td className="px-6 py-12 text-center text-slate-400" colSpan={6}>
                      <div className="flex flex-col items-center gap-2">
                        <Package size={40} className="opacity-10" />
                        <p className="text-sm">Henüz bir stok kartı bulunmuyor.</p>
                        <button 
                          onClick={() => setShowForm(true)}
                          className="text-xs font-bold text-indigo-600 hover:underline mt-2"
                        >
                          İlk Stok Kartını Oluştur
                        </button>
                      </div>
                    </td>
                  </tr>
                </tbody>
              </table>
            ) : (
              <div className="p-12 text-center text-slate-400">
                <div className="flex flex-col items-center gap-2">
                  <LayoutGrid size={40} className="opacity-10" />
                  <p className="text-sm">Henüz bir stok kartı bulunmuyor.</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
