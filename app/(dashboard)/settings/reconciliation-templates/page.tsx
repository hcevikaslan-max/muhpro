
"use client";

import TemplateEditor from "@/components/reconciliation/TemplateEditor";

export default function ReconciliationTemplatesPage() {
  return (
    <div className="p-8 h-screen flex flex-col">
      <div className="mb-6 flex-shrink-0">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Mutabakat Mektubu Şablonları</h1>
        <p className="text-slate-500 dark:text-slate-400">
            BA, BS, Cari ve Bakiyesiz mutabakatlar için kullanılacak mektup şablonlarını buradan özelleştirebilirsiniz.
            Değişiklik yapmadığınız şablonlar için sistem varsayılanları kullanılır.
        </p>
      </div>
      
      <div className="flex-1 min-h-0">
        <TemplateEditor isSystem={false} />
      </div>
    </div>
  );
}
