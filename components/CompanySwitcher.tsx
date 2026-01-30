"use client";

import { useState, useEffect } from "react";
import { Building2, ChevronDown, Check, Plus } from "lucide-react";
import { useSession } from "next-auth/react";
import { cn } from "@/lib/utils";
import Link from "next/link";

interface Company {
  id: string;
  name: string;
}

export default function CompanySwitcher() {
  const { data: session, update } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    const fetchCompanies = async () => {
      try {
        const res = await fetch("/api/user/companies");
        if (res.ok) {
          const data = await res.json();
          setCompanies(data);
        }
      } catch (error) {
        console.error("Failed to fetch companies:", error);
      }
    };

    if (session) {
      fetchCompanies();
    }
  }, [session]);

  const activeCompanyId = session?.user?.activeCompanyId;
  const activeCompany = companies.find((c) => c.id === activeCompanyId) || 
    (activeCompanyId === null ? { name: "Tüm Firmalar" } : { name: "Şirket Seçin" });

  const handleSwitch = async (companyId: string) => {
    if (companyId === activeCompanyId) return;

    setIsLoading(true);
    try {
      const res = await fetch("/api/user/active-company", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyId }),
      });

      if (res.ok) {
        const data = await res.json();
        // Update the session with the new active company
        await update({
          activeCompanyId: data.activeCompanyId,
          companyName: data.companyName,
        });
        setIsOpen(false);
      }
    } catch (error) {
      console.error("Failed to switch company:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 hover:border-blue-500/50 transition-all text-sm font-medium"
      >
        <div className="w-6 h-6 rounded bg-blue-600 flex items-center justify-center text-white shrink-0">
          <Building2 size={14} />
        </div>
        <span className="truncate max-w-[150px] text-slate-700 dark:text-slate-200">
          {activeCompany.name}
        </span>
        <ChevronDown size={16} className={cn("text-slate-400 transition-transform", isOpen && "rotate-180")} />
      </button>

      {isOpen && (
        <>
          <div className="fixed inset-0 z-30" onClick={() => setIsOpen(false)} />
          <div className="absolute top-full left-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl z-40 overflow-hidden">
            <div className="p-2 border-b border-slate-100 dark:border-slate-800">
              <p className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">Şirketlerim</p>
            </div>
            <div className="max-h-[300px] overflow-y-auto p-1">
              <button
                onClick={() => handleSwitch("all")}
                disabled={isLoading}
                className={cn(
                  "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                  activeCompanyId === null
                    ? "bg-blue-600/10 text-blue-600 dark:text-blue-400 font-semibold"
                    : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200"
                )}
              >
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-blue-600" />
                  <span>Tüm Firmalar</span>
                </div>
                {activeCompanyId === null && <Check size={14} />}
              </button>
              <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
              {companies.map((company) => (
                <button
                  key={company.id}
                  onClick={() => handleSwitch(company.id)}
                  disabled={isLoading}
                  className={cn(
                    "w-full flex items-center justify-between px-3 py-2 rounded-lg text-sm transition-colors",
                    company.id === activeCompanyId
                      ? "bg-blue-600/10 text-blue-600 dark:text-blue-400 font-semibold"
                      : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-slate-200"
                  )}
                >
                  <span className="truncate">{company.name}</span>
                  {company.id === activeCompanyId && <Check size={14} />}
                </button>
              ))}
            </div>
            <div className="p-1 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
              <Link
                href="/settings"
                onClick={() => setIsOpen(false)}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium text-slate-500 hover:text-blue-600 transition-colors"
              >
                <Plus size={14} />
                Yeni Şirket Ekle
              </Link>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
