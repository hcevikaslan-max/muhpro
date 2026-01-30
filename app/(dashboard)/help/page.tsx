"use client";

export default function HelpPage() {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Yardım Merkezi</h1>
      <p className="text-slate-500 dark:text-slate-400">Sistem kullanımı hakkında bilgi edinin veya destek talebi oluşturun.</p>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-8">
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold mb-2">Sıkça Sorulan Sorular</h3>
          <p className="text-sm text-slate-500">En çok merak edilen soruların cevaplarına göz atın.</p>
        </div>
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h3 className="font-bold mb-2">Destek Talebi</h3>
          <p className="text-sm text-slate-500">Bize bir mesaj gönderin, size en kısa sürede dönüş yapalım.</p>
        </div>
      </div>
    </div>
  );
}
