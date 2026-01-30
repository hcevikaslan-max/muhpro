"use client";

import Link from "next/link";
import { 
  Calculator, 
  Scissors,
  Calendar,
  Wallet,
  Shield,
  Fuel,
  Globe,
  GanttChartSquare,
  ArrowRight
} from "lucide-react";
import { cn } from "@/lib/utils";

const items = [
  { icon: Calculator, label: "KDV Hesaplama", href: "/calculations/kdv", color: "bg-blue-500", desc: "KDV dahil ve hariç tutar hesaplama" },
  { icon: Scissors, label: "KDV Tevkifat", href: "/calculations/tevkifat", color: "bg-indigo-500", desc: "Tevkifatlı fatura hesaplamaları" },
  { icon: Calendar, label: "Yıllık İzin", href: "/calculations/yillik-izin", color: "bg-orange-500", desc: "Kıdem süresine göre izin hak edişi" },
  { icon: Wallet, label: "Maaş Haczi", href: "/calculations/maas-haczi", color: "bg-red-500", desc: "Haczedilebilir maaş tutarı hesaplama" },
  { icon: Shield, label: "Sigorta Poliçe", href: "/calculations/sigorta-police", color: "bg-cyan-500", desc: "Poliçe giderlerinin dönemlere dağılımı" },
  { icon: Fuel, label: "Araç Akaryakıt", href: "/calculations/akaryakit", color: "bg-amber-500", desc: "Binek araç %70-30 gider ayrımı" },
  { icon: Globe, label: "Yurtdışı Reklam", href: "/calculations/reklam-gideri", color: "bg-purple-500", desc: "Facebook, Google vb. reklam stopajı" },

];

export default function CalculationsPage() {
  return (
    <div className="flex flex-col gap-8 p-8 max-w-6xl mx-auto">
      <div className="flex flex-col gap-2">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">Hesaplama Araçları</h1>
        <p className="text-slate-500 dark:text-slate-400">
          Muhasebe ve finans işlemleriniz için güncel hesaplama araçları.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {items.map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="group relative flex flex-col gap-4 p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-500 dark:hover:border-blue-500 transition-all hover:shadow-xl hover:shadow-blue-500/5"
          >
            <div className={cn(
              "flex items-center justify-center w-12 h-12 rounded-xl text-white shadow-lg",
              item.color
            )}>
              <item.icon size={24} />
            </div>
            
            <div className="flex flex-col gap-1">
              <h3 className="font-bold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                {item.label}
              </h3>
              <p className="text-sm text-slate-500 dark:text-slate-400 line-clamp-2">
                {item.desc}
              </p>
            </div>

            <div className="mt-auto pt-4 flex items-center text-sm font-semibold text-blue-600 dark:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity">
              Hemen Hesapla
              <ArrowRight size={16} className="ml-2" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
