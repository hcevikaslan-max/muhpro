
"use client";

import TemplateEditor from "@/components/reconciliation/TemplateEditor";

export default function SuperAdminReconciliationTemplatesPage() {
  return (
    <div className="p-8 h-screen flex flex-col">
      <div className="mb-6 flex-shrink-0">
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Varsayılan Mutabakat Şablonları</h1>
        <p className="text-slate-500 dark:text-slate-400">
            Sistem genelinde kullanılacak varsayılan mutabakat mektubu şablonlarını buradan yönetebilirsiniz. 
            Müşteriler bu şablonları kendi panellerinden özelleştirebilirler.
        </p>
      </div>
      
      <div className="flex-1 min-h-0">
        <TemplateEditor isSystem={true} />
      </div>
    </div>
  );
}
