"use client";

import { Bell, Search, User, LogOut } from "lucide-react";
import { useSession, signOut } from "next-auth/react";
import { useState } from "react";
import CompanySwitcher from "./CompanySwitcher";

export default function Navbar() {
  const { data: session } = useSession();
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  return (
    <header className="h-16 flex items-center justify-between px-6 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 flex-shrink-0 z-20">
      <div className="flex items-center gap-4 flex-1">
        <CompanySwitcher />
        <div className="h-6 w-px bg-slate-200 dark:bg-slate-800 hidden md:block mx-2"></div>
        <div className="flex-1 max-w-md hidden md:block">
          <div className="relative group">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400 group-focus-within:text-blue-600 transition-colors">
              <Search size={18} />
            </div>
            <input
              className="block w-full pl-10 pr-3 py-2 border-none ring-1 ring-slate-200 dark:ring-slate-700 rounded-lg bg-slate-50 dark:bg-slate-950 text-sm text-slate-900 dark:text-white placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/50 transition-all"
              placeholder="İşlem, şirket ara..."
              type="text"
            />
          </div>
        </div>
      </div>
      <div className="flex items-center gap-4 ml-4">
        <button className="relative p-2 rounded-full text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
          <Bell size={20} />
          <span className="absolute top-2 right-2 flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-600 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-blue-600"></span>
          </span>
        </button>
        <div className="h-8 w-px bg-slate-200 dark:bg-slate-800 mx-1"></div>
        
        <div className="relative">
          <button 
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-3 group focus:outline-none"
          >
            <div className="flex items-center justify-center rounded-full h-9 w-9 bg-slate-200 dark:bg-slate-800 text-slate-500 dark:text-slate-400 ring-2 ring-transparent group-hover:ring-blue-600/20 transition-all">
              <User size={20} />
            </div>
            <div className="flex flex-col items-start hidden sm:flex">
              <span className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 transition-colors">
                {session?.user?.name || "Kullanıcı"}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400 uppercase text-[10px] font-bold">
                {session?.user?.role || "Üye"}
              </span>
            </div>
          </button>

          {isProfileOpen && (
            <>
              <div 
                className="fixed inset-0 z-10" 
                onClick={() => setIsProfileOpen(false)}
              />
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 shadow-xl z-20 overflow-hidden">
                <div className="p-3 border-b border-slate-100 dark:border-slate-800">
                  <p className="text-xs font-medium text-slate-500">Giriş yapıldı:</p>
                  <p className="text-sm font-bold text-slate-900 dark:text-white truncate">{session?.user?.email}</p>
                </div>
                <div className="p-1">
                  <button 
                    onClick={() => signOut({ callbackUrl: "/login", redirect: true })}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                  >
                    <LogOut size={16} />
                    Çıkış Yap
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

