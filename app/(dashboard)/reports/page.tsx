"use client";

export default function ReportsPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Raporlar</h1>
      <p className="text-slate-500 dark:text-slate-400">Mutabakat süreçlerinize dair detaylı raporlar alın.</p>
      <div className="p-12 rounded-2xl border-2 border-dashed border-slate-200 dark:border-slate-800 text-center">
        <p className="text-slate-400">Görüntülenecek rapor bulunmuyor.</p>
      </div>
    </div>
  );
}
