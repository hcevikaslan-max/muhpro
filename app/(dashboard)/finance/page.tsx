"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  Wallet, 
  TrendingUp, 
  TrendingDown, 
  DollarSign,
  ArrowLeftRight,
  ArrowRightLeft,
  Banknote,
  Repeat,
  FileDown,
  FileUp,
  ChevronRight
} from "lucide-react";

export default function FinancePage() {
  const [loading, setLoading] = useState(false);

  const financeActions = [
    {
      title: "Tahsilat",
      description: "Nakit veya banka yoluyla yapılan tahsilatlar.",
      href: "/finance/tahsilat",
      icon: ArrowRightLeft,
      color: "bg-green-600/10 text-green-600",
      hoverColor: "hover:border-green-500",
      iconBg: "group-hover:bg-green-600"
    },
    {
      title: "Tediye",
      description: "Kasadan veya bankadan yapılan ödeme işlemleri.",
      href: "/finance/tediye",
      icon: ArrowLeftRight,
      color: "bg-red-600/10 text-red-600",
      hoverColor: "hover:border-red-500",
      iconBg: "group-hover:bg-red-600"
    },
    {
      title: "Gelen Havale",
      description: "Banka hesaplarınıza gelen para transferleri.",
      href: "/finance/incoming-transfer",
      icon: Banknote,
      color: "bg-sky-600/10 text-sky-600",
      hoverColor: "hover:border-sky-500",
      iconBg: "group-hover:bg-sky-600"
    },
    {
      title: "Giden Havale",
      description: "Banka hesaplarınızdan yapılan para transferleri.",
      href: "/finance/outgoing-transfer",
      icon: Banknote,
      color: "bg-orange-600/10 text-orange-600",
      hoverColor: "hover:border-orange-500",
      iconBg: "group-hover:bg-orange-600"
    },
    {
      title: "Virman",
      description: "Kendi hesaplarınız arasındaki para transferleri.",
      href: "/finance/transfer",
      icon: Repeat,
      color: "bg-purple-600/10 text-purple-600",
      hoverColor: "hover:border-purple-500",
      iconBg: "group-hover:bg-purple-600"
    },
    {
      title: "Alacak Dekontu",
      description: "Cari hesap alacaklandırma işlemleri.",
      href: "/finance/credit-note",
      icon: FileDown,
      color: "bg-emerald-600/10 text-emerald-600",
      hoverColor: "hover:border-emerald-500",
      iconBg: "group-hover:bg-emerald-600"
    },
    {
      title: "Borç Dekontu",
      description: "Cari hesap borçlandırma işlemleri.",
      href: "/finance/debit-note",
      icon: FileUp,
      color: "bg-rose-600/10 text-rose-600",
      hoverColor: "hover:border-rose-500",
      iconBg: "group-hover:bg-rose-600"
    }
  ];

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
              <Wallet size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Finans Yönetimi</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Nakit akışı ve finansal işlemlerinizi merkezi olarak yönetin</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6 custom-scrollbar">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-emerald-600/10 text-emerald-600 flex items-center justify-center">
                <TrendingUp size={24} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Toplam Tahsilat</p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">₺ 0.00</h3>
              </div>
            </div>
          </div>
          
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-red-600/10 text-red-600 flex items-center justify-center">
                <TrendingDown size={24} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Toplam Ödeme</p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">₺ 0.00</h3>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
                <DollarSign size={24} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Net Durum</p>
                <h3 className="text-2xl font-bold text-slate-900 dark:text-white">₺ 0.00</h3>
              </div>
            </div>
          </div>
        </div>

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {financeActions.map((action, index) => (
            <Link href={action.href} key={index} className="group">
              <div className={`bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm transition-all ${action.hoverColor}`}>
                <div className="flex items-center justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all ${action.color} ${action.iconBg} group-hover:text-white`}>
                    <action.icon size={24} />
                  </div>
                  <ChevronRight className="text-slate-400 group-hover:text-slate-600 group-hover:translate-x-1 transition-all" size={20} />
                </div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">{action.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400">{action.description}</p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
