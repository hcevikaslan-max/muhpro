"use client";

import { useState } from "react";
import { 
  Package, 
  Plus, 
  Search, 
  Filter, 
  Download,
  Boxes,
  ArrowDownUp,
  AlertTriangle,
  History,
  TrendingUp,
  BarChart3,
  Settings,
  ArrowRight
} from "lucide-react";
import Link from "next/link";
import StockCardForm from "@/components/stock/StockCardForm";

export default function StockDashboardPage() {
  const [showForm, setShowForm] = useState(false);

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
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Stok Yönetimi</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Ürünlerinizi, envanterinizi ve stok hareketlerini yönetin</p>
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
        <div className="max-w-7xl mx-auto space-y-6">
          {/* Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard icon={Boxes} label="Toplam Ürün" value="0" color="blue" />
            <StatCard icon={TrendingUp} label="Stok Değeri" value="0.00 ₺" color="emerald" />
            <StatCard icon={ArrowDownUp} label="Aylık Hareket" value="0" color="orange" />
            <StatCard icon={AlertTriangle} label="Kritik Stok" value="0" color="red" />
          </div>

          {/* Navigation Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <NavCard 
              title="Stok Kartları" 
              description="Tüm ürün ve hizmet kartlarını yönetin"
              icon={Package}
              href="/stock/cards"
              color="indigo"
            />
            <NavCard 
              title="Stok Hareketleri" 
              description="Giriş, çıkış ve transfer işlemlerini izleyin"
              icon={History}
              href="/stock/history"
              color="blue"
            />
            <NavCard 
              title="Envanter Raporları" 
              description="Detaylı stok ve depo analizleri"
              icon={BarChart3}
              href="/stock/reports"
              color="emerald"
            />
          </div>

          {/* Recent Activities Section */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
            <div className="p-4 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 dark:text-white">Son Stok Hareketleri</h3>
              <Link href="/stock/history" className="text-xs font-bold text-indigo-600 hover:underline">Tümünü Gör</Link>
            </div>
            <div className="p-12 text-center text-slate-500">
              <History size={48} className="mx-auto mb-4 opacity-10" />
              <p>Henüz bir stok hareketi bulunmuyor.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon: Icon, label, value, color }: any) {
  const colors: any = {
    blue: "bg-blue-600/10 text-blue-600",
    emerald: "bg-emerald-600/10 text-emerald-600",
    orange: "bg-orange-600/10 text-orange-600",
    red: "bg-red-600/10 text-red-600",
    indigo: "bg-indigo-600/10 text-indigo-600"
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
      <div className="flex items-center gap-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colors[color]}`}>
          <Icon size={24} />
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500 uppercase tracking-wider">{label}</p>
          <h3 className="text-xl font-bold text-slate-900 dark:text-white mt-0.5">{value}</h3>
        </div>
      </div>
    </div>
  );
}

function NavCard({ title, description, icon: Icon, href, color }: any) {
  const colors: any = {
    indigo: "bg-indigo-500",
    blue: "bg-blue-500",
    emerald: "bg-emerald-500"
  };

  return (
    <Link 
      href={href}
      className="group bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-indigo-500/50 transition-all"
    >
      <div className="flex flex-col h-full">
        <div className={`w-12 h-12 rounded-xl ${colors[color]} text-white flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
          <Icon size={24} />
        </div>
        <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-1">{title}</h3>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-6 flex-1">{description}</p>
        <div className="flex items-center text-xs font-bold text-indigo-600 group-hover:gap-2 transition-all">
          Görüntüle <ArrowRight size={14} className="ml-1" />
        </div>
      </div>
    </Link>
  );
}
