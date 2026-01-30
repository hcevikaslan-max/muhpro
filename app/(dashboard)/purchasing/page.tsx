"use client";

import { useState } from "react";
import Link from "next/link";
import { 
  Receipt, 
  ArrowDownLeft, 
  ArrowUpRight, 
  FileText,
  ChevronRight,
  Plus,
  BarChart3,
  Package
} from "lucide-react";

export default function InvoicesPage() {
  return (
    <div className="flex-1 flex flex-col h-full bg-slate-50 dark:bg-slate-950 overflow-hidden">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-orange-600/10 text-orange-600 flex items-center justify-center">
              <Receipt size={24} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-900 dark:text-white">Faturalar</h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">Gelen ve giden faturalarınızı kategorize ederek yönetin</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto p-6 custom-scrollbar">
        {/* Statistics Overview */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center">
                <ArrowDownLeft size={24} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Alım Toplamı</p>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">0.00 ₺</h3>
              </div>
            </div>
          </div>
          <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-xl bg-orange-600/10 text-orange-600 flex items-center justify-center">
                <ArrowUpRight size={24} />
              </div>
              <div>
                <p className="text-sm text-slate-500">Satış Toplamı</p>
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">0.00 ₺</h3>
              </div>
            </div>
          </div>
        </div>

        {/* Navigation Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link href="/purchasing/purchase" className="group">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-blue-500 dark:hover:border-blue-500 transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-blue-600/10 text-blue-600 flex items-center justify-center group-hover:bg-blue-600 group-hover:text-white transition-all">
                  <ArrowDownLeft size={24} />
                </div>
                <ChevronRight className="text-slate-400 group-hover:text-blue-600 group-hover:translate-x-1 transition-all" size={20} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Alım Faturaları</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Tedarikçilerden gelen mal ve hizmet faturalarının yönetimi.</p>
            </div>
          </Link>

          <Link href="/purchasing/sales" className="group">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-orange-500 dark:hover:border-orange-500 transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-orange-600/10 text-orange-600 flex items-center justify-center group-hover:bg-orange-600 group-hover:text-white transition-all">
                  <ArrowUpRight size={24} />
                </div>
                <ChevronRight className="text-slate-400 group-hover:text-orange-600 group-hover:translate-x-1 transition-all" size={20} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Satış Faturaları</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Müşterilere kesilen satış faturalarının yönetimi.</p>
            </div>
          </Link>

          <Link href="/purchasing/smm" className="group">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-purple-500 dark:hover:border-purple-500 transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-purple-600/10 text-purple-600 flex items-center justify-center group-hover:bg-purple-600 group-hover:text-white transition-all">
                  <FileText size={24} />
                </div>
                <ChevronRight className="text-slate-400 group-hover:text-purple-600 group-hover:translate-x-1 transition-all" size={20} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Serbest Meslek Makbuzu</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Serbest meslek makbuzlarının kaydı ve yönetimi.</p>
            </div>
          </Link>

          <Link href="/purchasing/producer-receipt" className="group">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-green-500 dark:hover:border-green-500 transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-green-600/10 text-green-600 flex items-center justify-center group-hover:bg-green-600 group-hover:text-white transition-all">
                  <Package size={24} />
                </div>
                <ChevronRight className="text-slate-400 group-hover:text-green-600 group-hover:translate-x-1 transition-all" size={20} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Müstahsil Makbuzu</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Müstahsil makbuzlarının kaydı ve yönetimi.</p>
            </div>
          </Link>

          <Link href="/purchasing/policies" className="group">
            <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:border-indigo-500 dark:hover:border-indigo-500 transition-all">
              <div className="flex items-center justify-between mb-4">
                <div className="w-12 h-12 rounded-xl bg-indigo-600/10 text-indigo-600 flex items-center justify-center group-hover:bg-indigo-600 group-hover:text-white transition-all">
                  <BarChart3 size={24} />
                </div>
                <ChevronRight className="text-slate-400 group-hover:text-indigo-600 group-hover:translate-x-1 transition-all" size={20} />
              </div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white mb-2">Sigorta Poliçeleri</h3>
              <p className="text-sm text-slate-500 dark:text-slate-400">Sigorta poliçelerinin takibi ve yönetimi.</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
