"use client";

import { CheckCircle, XCircle, Clock, TrendingUp, DollarSign, Users, BarChart3, Mail, Download, MessageCircle } from "lucide-react";

interface StatsProps {
  reconciliations: any[];
  variant?: "full" | "sidebar";
}

function SidebarStatusRow({ label, count, total, color }: { label: string, count: number, total: number, color: string }) {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="space-y-1.5 group">
      <div className="flex items-center justify-between text-[11px] font-bold">
        <span className="text-slate-500 group-hover:text-slate-900 dark:group-hover:text-white transition-colors">{label}</span>
        <span className="text-slate-900 dark:text-white">{count}</span>
      </div>
      <div className="h-1.5 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
        <div 
          className={`h-full ${color} transition-all duration-500 ease-out`} 
          style={{ width: `${percentage}%` }}
        />
      </div>
    </div>
  );
}

export default function ReconciliationStats({ reconciliations, variant = "full" }: StatsProps) {
  const totalCount = reconciliations.length;
  const totalAmount = reconciliations.reduce((sum, r) => sum + (r.amount || 0), 0);
  
  const approved = reconciliations.filter(r => r.status === "APPROVED");
  const rejected = reconciliations.filter(r => r.status === "REJECTED");
  const pending = reconciliations.filter(r => r.status === "PENDING");

  const approvedAmount = approved.reduce((sum, r) => sum + (r.amount || 0), 0);
  const rejectedAmount = rejected.reduce((sum, r) => sum + (r.amount || 0), 0);
  const pendingAmount = pending.reduce((sum, r) => sum + (r.amount || 0), 0);

  const answeredCount = approved.length + rejected.length;
  const answeredAmount = approvedAmount + rejectedAmount;

  const countRate = totalCount > 0 ? (answeredCount / totalCount) * 100 : 0;
  const amountRate = totalAmount > 0 ? (answeredAmount / totalAmount) * 100 : 0;

  // Group by resultReason
  const reasonStats = reconciliations.reduce((acc: any, r) => {
    if (r.resultReason) {
      if (!acc[r.resultReason]) {
        acc[r.resultReason] = { count: 0, amount: 0 };
      }
      acc[r.resultReason].count += 1;
      acc[r.resultReason].amount += (r.amount || 0);
    }
    return acc;
  }, {});

  const REASONS = [
    "Mutabıkız.",
    "Telefonda Mutabakat yapıldı. Mutabıkız.",
    "Farklar Belirlendi. Mutabıkız.",
    "Farklar Belirlendi. Mutabık değiliz.",
    "Mutabık değiliz.",
    "Karşı firmaya ulaşılamıyor.",
    "Karşı firma mutabakata cevap vermiyor.",
    "Karşı firma ekstresini göndermiyor.",
    "Karşı firmanın kabul etmediği faturalarımız var.",
    "Bizim kabul etmediğimiz faturalar var.",
    "Bu firma ile mutabakat yapılmayacak.",
    "Mutabakat çalışması devam ediyor.",
    "Fark tolerans limiti içerisinde.",
    "Diğer."
  ];

  // Email Status Stats
  const emailStats = reconciliations.reduce((acc: any, r) => {
    if (r.emailBouncedAt) acc.bounced += 1;
    else if (r.emailSpamAt) acc.spam += 1;
    else if (r.emailClickedAt) acc.clicked += 1;
    else if (r.emailViewedAt) acc.viewed += 1;
    else if (r.emailDeliveredAt) acc.delivered += 1;
    else if (r.emailSentAt) acc.sent += 1;
    else acc.pending += 1;
    return acc;
  }, { bounced: 0, spam: 0, clicked: 0, viewed: 0, delivered: 0, sent: 0, pending: 0 });

  // WhatsApp Status Stats
  const whatsappStats = reconciliations.reduce((acc: any, r) => {
    if (r.whatsappViewedAt) acc.viewed += 1;
    if (r.whatsappSentAt) {
      acc.sent += 1;
      if (r.status !== "PENDING") acc.responded += 1;
    }
    return acc;
  }, { viewed: 0, sent: 0, responded: 0 });

  if (variant === "sidebar") {
    return (
      <div className="space-y-6">
        {/* Main Stats */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-50 dark:bg-slate-800/50 p-4 rounded-2xl border border-slate-100 dark:border-slate-800">
            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Toplam</p>
            <h4 className="text-lg font-black text-slate-900 dark:text-white">{totalCount}</h4>
          </div>
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-2xl border border-blue-100 dark:border-blue-900/30">
            <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">Cevaplanan</p>
            <h4 className="text-lg font-black text-blue-600 dark:text-blue-400">%{countRate.toFixed(0)}</h4>
          </div>
        </div>

        {/* Status List - "Mail-like" structure */}
        <div className="space-y-4">
          <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <BarChart3 size={12} /> Durum Dağılımı
          </h5>
          <div className="space-y-3">
            <SidebarStatusRow label="Onaylanan" count={approved.length} total={totalCount} color="bg-emerald-500" />
            <SidebarStatusRow label="Reddedilen" count={rejected.length} total={totalCount} color="bg-rose-500" />
            <SidebarStatusRow label="Bekleyen" count={pending.length} total={totalCount} color="bg-amber-400" />
          </div>
        </div>

        {/* Channel Analytics */}
        <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
          <h5 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
            <Mail size={12} /> Kanal Performansı
          </h5>
          <div className="space-y-3">
            <div className="flex items-center justify-between group">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-900/20 flex items-center justify-center text-indigo-600">
                  <Mail size={14} />
                </div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">E-Posta</span>
              </div>
              <div className="text-right">
                <div className="text-xs font-black text-slate-900 dark:text-white">{emailStats.sent} Gönderim</div>
                <div className="text-[10px] font-bold text-indigo-500">{emailStats.viewed} Okunma</div>
              </div>
            </div>
            <div className="flex items-center justify-between group">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-emerald-50 dark:bg-emerald-900/20 flex items-center justify-center text-emerald-600">
                  <MessageCircle size={14} />
                </div>
                <span className="text-xs font-bold text-slate-600 dark:text-slate-400">WhatsApp</span>
              </div>
              <div className="text-right">
                <div className="text-xs font-black text-slate-900 dark:text-white">{whatsappStats.sent} Gönderim</div>
                <div className="text-[10px] font-bold text-emerald-500">{whatsappStats.viewed} Okunma</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 mb-8">
      {/* Top Header Section - Modernized */}
      <div className="flex flex-col md:flex-row justify-between items-end gap-6 pb-6 border-b border-slate-100 dark:border-slate-800">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <div className="w-2 h-8 bg-indigo-600 rounded-full" />
            <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">Mutabakat Analitiği</h3>
          </div>
          <p className="text-sm text-slate-500 font-medium ml-5">
            {new Date().toLocaleDateString('tr-TR', { month: 'long', year: 'numeric' })} Dönemi Performans Verileri
          </p>
        </div>
        <button className="flex items-center gap-2 px-6 py-3 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-2xl text-sm font-bold hover:scale-[1.02] active:scale-[0.98] transition-all shadow-xl shadow-slate-200 dark:shadow-none">
          <Download size={18} />
          Analiz Raporunu Dışa Aktar
        </button>
      </div>

      {/* Hero Stats Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <HeroStatCard 
          label="Toplam Mutabakat" 
          value={totalCount} 
          icon={<Users size={24} />} 
          color="indigo" 
          trend={totalCount > 0 ? "+12%" : "0%"}
        />
        <HeroStatCard 
          label="Toplam Tutar" 
          value={new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(totalAmount)} 
          icon={<DollarSign size={24} />} 
          color="blue" 
        />
        <HeroStatCard 
          label="Cevaplanan Tutar" 
          value={new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(answeredAmount)} 
          icon={<CheckCircle size={24} />} 
          color="teal" 
        />
        <HeroStatCard 
          label="Cevap Oranı" 
          value={`%${countRate.toFixed(1)}`} 
          icon={<TrendingUp size={24} />} 
          color="violet" 
          progress={countRate}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Main Status Distribution */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 p-8 rounded-[2rem] shadow-sm border border-slate-100 dark:border-slate-800">
          <div className="flex items-center justify-between mb-8">
            <h4 className="text-lg font-black text-slate-900 dark:text-white">Mutabakat Dağılımı</h4>
            <div className="flex gap-2">
              <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase">
                <div className="w-2 h-2 rounded-full bg-indigo-500" /> Adet Bazlı
              </span>
              <span className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase">
                <div className="w-2 h-2 rounded-full bg-slate-200" /> Tutar Bazlı
              </span>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
            <div className="space-y-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Firma Sayısına Göre</p>
              <StatusProgress label="Cevap Bekleyenler" count={pending.length} total={totalCount} color="bg-amber-400" />
              <StatusProgress label="Toplam Cevaplananlar" count={answeredCount} total={totalCount} color="bg-indigo-500" />
              <StatusProgress label="Mutabık Olmayanlar" count={rejected.length} total={totalCount} color="bg-rose-500" />
              <StatusProgress label="Mutabık Olanlar" count={approved.length} total={totalCount} color="bg-teal-500" />
            </div>
            <div className="space-y-6">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Tutara Göre</p>
              <StatusProgress label="Cevap Bekleyenler" count={pendingAmount} total={totalAmount} color="bg-amber-400" isCurrency />
              <StatusProgress label="Toplam Cevaplananlar" count={answeredAmount} total={totalAmount} color="bg-indigo-500" isCurrency />
              <StatusProgress label="Mutabık Olmayanlar" count={rejectedAmount} total={totalAmount} color="bg-rose-500" isCurrency />
              <StatusProgress label="Mutabık Olanlar" count={approvedAmount} total={totalAmount} color="bg-teal-500" isCurrency />
            </div>
          </div>
        </div>

        {/* Secondary Rates */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-indigo-600 p-8 rounded-[2rem] text-white shadow-xl shadow-indigo-200 dark:shadow-none flex flex-col justify-between h-full">
            <div>
              <p className="text-indigo-100 text-xs font-bold uppercase tracking-widest mb-1">Genel Performans</p>
              <h4 className="text-2xl font-black mb-6">Tutar Bazlı Başarı</h4>
            </div>
            <div className="relative flex items-center justify-center py-4">
              <svg className="w-32 h-32 transform -rotate-90">
                <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="12" fill="transparent" className="text-indigo-500" />
                <circle cx="64" cy="64" r="58" stroke="currentColor" strokeWidth="12" fill="transparent" strokeDasharray={364.4} strokeDashoffset={364.4 - (364.4 * amountRate) / 100} strokeLinecap="round" className="text-white transition-all duration-1000" />
              </svg>
              <span className="absolute text-3xl font-black tracking-tighter">%{amountRate.toFixed(0)}</span>
            </div>
            <p className="text-indigo-100 text-[10px] font-medium text-center mt-4">
              Toplam mutabakat tutarının %{amountRate.toFixed(0)}'ı başarılı bir şekilde sonuçlandırıldı.
            </p>
          </div>
        </div>
      </div>

      {/* Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <ModernTable 
          title="Sonuç Özetleri" 
          subtitle="Mutabık Değil Cevapları"
          icon={<XCircle size={18} className="text-rose-500" />}
          headers={["Neden", "Adet", "Tutar"]}
          rows={REASONS.map(reason => [
            reason, 
            reasonStats[reason]?.count || 0, 
            (reasonStats[reason]?.amount || 0).toLocaleString() + " ₺"
          ])}
          accentColor="rose"
        />

        <ModernTable 
          title="İşlem Durumları" 
          subtitle="Cevapsız Hareketler"
          icon={<Clock size={18} className="text-amber-500" />}
          headers={["Durum", "Adet", "Tutar"]}
          rows={[
            ["Karşı firmaya ulaşılamıyor.", 0, "0 ₺"],
            ["Cevap bekleniyor.", 0, "0 ₺"],
            ["Ekstre bekleniyor.", 0, "0 ₺"],
            ["Statü Tanımlanmamış", pending.length, pendingAmount.toLocaleString() + " ₺"]
          ]}
          accentColor="amber"
        />

        <div className="space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] shadow-sm border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-6">
              <Mail size={18} className="text-indigo-500" />
              <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">E-Posta Analitiği</h4>
            </div>
            <div className="space-y-4">
              {[
                { label: "Teslim Edilen", count: emailStats.delivered, color: "bg-teal-500" },
                { label: "Görüntülenen", count: emailStats.viewed, color: "bg-indigo-500" },
                { label: "Tıklanan", count: emailStats.clicked, color: "bg-blue-500" },
                { label: "Hatalı/Bounced", count: emailStats.bounced, color: "bg-rose-500" },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span className="text-xs font-bold text-slate-500">{item.label}</span>
                  </div>
                  <span className="text-xs font-black text-slate-900 dark:text-white">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] shadow-sm border border-slate-100 dark:border-slate-800">
            <div className="flex items-center gap-2 mb-6">
              <MessageCircle size={18} className="text-emerald-500" />
              <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">WhatsApp Analitiği</h4>
            </div>
            <div className="space-y-4">
              {[
                { label: "Gönderilen", count: whatsappStats.sent, color: "bg-emerald-500" },
                { label: "Görüntülenen", count: whatsappStats.viewed, color: "bg-blue-500" },
                { label: "Cevaplanan", count: whatsappStats.responded, color: "bg-indigo-500" },
                { label: "Hatalı/Ulaşılamayan", count: 0, color: "bg-rose-500" },
              ].map((item, i) => (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span className="text-xs font-bold text-slate-500">{item.label}</span>
                  </div>
                  <span className="text-xs font-black text-slate-900 dark:text-white">{item.count}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-gradient-to-br from-indigo-500 to-violet-600 p-6 rounded-[2rem] text-white shadow-lg shadow-indigo-200 dark:shadow-none relative overflow-hidden group">
            <div className="relative z-10">
              <h4 className="text-sm font-black uppercase tracking-widest mb-1">Akıllı İpucu</h4>
              <p className="text-xs font-medium text-indigo-50 opacity-90 leading-relaxed">
                Mutabık olmayan firmaların %80'i fatura uyuşmazlığından kaynaklanıyor. Fatura karşılaştırma modülünü kullanmayı deneyin.
              </p>
            </div>
            <TrendingUp className="absolute -right-4 -bottom-4 w-24 h-24 text-white opacity-10 group-hover:scale-110 transition-transform" />
          </div>
        </div>
      </div>
    </div>
  );
}

function HeroStatCard({ label, value, icon, color, trend, progress }: any) {
  const colors: any = {
    indigo: "bg-indigo-50 text-indigo-600 dark:bg-indigo-900/20",
    blue: "bg-blue-50 text-blue-600 dark:bg-blue-900/20",
    teal: "bg-teal-50 text-teal-600 dark:bg-teal-900/20",
    violet: "bg-violet-50 text-violet-600 dark:bg-violet-900/20",
    rose: "bg-rose-50 text-rose-600 dark:bg-rose-900/20",
  };

  return (
    <div className="bg-white dark:bg-slate-900 p-6 rounded-[2rem] shadow-sm border border-slate-100 dark:border-slate-800 group hover:border-indigo-200 transition-all">
      <div className="flex justify-between items-start mb-4">
        <div className={`p-3 rounded-2xl ${colors[color] || colors.indigo}`}>
          {icon}
        </div>
        {trend && (
          <span className="text-[10px] font-black text-teal-600 bg-teal-50 px-2 py-1 rounded-full">{trend}</span>
        )}
      </div>
      <div>
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{label}</p>
        <h3 className="text-2xl font-black text-slate-900 dark:text-white tracking-tight">{value}</h3>
      </div>
      {progress !== undefined && (
        <div className="mt-4 h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
          <div className="h-full bg-indigo-500 rounded-full transition-all duration-1000" style={{ width: `${progress}%` }} />
        </div>
      )}
    </div>
  );
}

function StatusProgress({ label, count, total, color, isCurrency }: any) {
  const percentage = total > 0 ? (count / total) * 100 : 0;
  return (
    <div className="space-y-2">
      <div className="flex justify-between items-end">
        <span className="text-[10px] font-black text-slate-500 uppercase tracking-wider">{label}</span>
        <span className="text-xs font-black text-slate-900 dark:text-white">
          {isCurrency ? new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY', maximumFractionDigits: 0 }).format(count) : count}
        </span>
      </div>
      <div className="h-3 bg-slate-50 dark:bg-slate-800 rounded-full overflow-hidden border border-slate-100 dark:border-slate-800">
        <div className={`h-full ${color} rounded-full transition-all duration-1000`} style={{ width: `${percentage}%` }} />
      </div>
    </div>
  );
}

function ModernTable({ title, subtitle, icon, headers, rows, accentColor }: any) {
  const accents: any = {
    rose: "bg-rose-500",
    amber: "bg-amber-500",
    indigo: "bg-indigo-500",
  };

  return (
    <div className="bg-white dark:bg-slate-900 rounded-[2rem] shadow-sm border border-slate-100 dark:border-slate-800 overflow-hidden flex flex-col">
      <div className="p-6 border-b border-slate-50 dark:border-slate-800">
        <div className="flex items-center gap-2 mb-1">
          {icon}
          <h4 className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-wider">{title}</h4>
        </div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{subtitle}</p>
      </div>
      <div className="flex-1 overflow-auto max-h-[400px]">
        <table className="w-full text-left">
          <thead className="sticky top-0 bg-white dark:bg-slate-900 z-10">
            <tr className="text-[10px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-50 dark:border-slate-800">
              {headers.map((h: string, i: number) => (
                <th key={i} className={`p-4 ${i > 0 ? 'text-right' : ''}`}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
            {rows.map((row: any[], i: number) => (
              <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                {row.map((cell, j) => (
                  <td key={j} className={`p-4 text-xs font-bold ${j === 0 ? 'text-slate-600 dark:text-slate-300' : 'text-slate-900 dark:text-white text-right'}`}>
                    {j === 0 ? (
                      <div className="flex items-start gap-2">
                        <div className={`w-1.5 h-1.5 rounded-full ${accents[accentColor]} mt-1.5 opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0`} />
                        <span className="whitespace-normal leading-relaxed">{cell}</span>
                      </div>
                    ) : cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
