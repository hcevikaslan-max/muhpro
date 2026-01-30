"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { 
  LayoutDashboard, 
  Users, 
  FileCheck, 
  Car, 
  BarChart3, 
  Settings,
  ChevronDown,
  Building2,
  Calculator,
  Scissors,
  Calendar,
  Wallet,
  Shield,
  Fuel,
  Globe,
  GanttChartSquare,
  ClipboardList,
  ArrowUpCircle,
  Coins,
  UserRound,
  Clock,
  ScrollText,
  Mail,
  Send,
  FileText,
  ArrowDownLeft,
  ArrowUpRight,
  ArrowRightLeft,
  ArrowLeftRight,
  Banknote,
  Repeat,
  FileDown,
  FileUp,
  Package,
  HelpCircle,
  Scale,
  CreditCard,
  FileDiff,
  MessageSquare,
  ShoppingCart,
  Receipt,
  Zap,
  User,
  LogOut
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useState, useEffect, useMemo } from "react";

import { useSession, signOut } from "next-auth/react";

const menuGroups = [
  { title: "Ana Menü", items: ["dashboard", "reconciliations", "contacts", "reports"] },
  { title: "Modüller", items: ["finance", "purchasing", "stock", "vade-takip", "smart-compare", "vehicles", "calculations"] },
  { title: "İnsan Kaynakları", items: ["personnel"] },
  { title: "Sistem", items: ["communications", "logs", "feedback", "settings"] },
  { title: "Yönetim", items: ["admin", "super-admin"] },
];

const menuItems = [
  { id: "dashboard", icon: LayoutDashboard, label: "Dashboard", href: "/dashboard" },
  { id: "vehicles", icon: Car, label: "Araç Yönetimi", href: "/vehicles" },
  { 
    id: "contacts", 
    icon: Users, 
    label: "Rehber", 
    href: "/contacts",
    subItems: [
      { icon: Users, label: "Tüm Rehber", href: "/contacts" },
      { icon: Package, label: "Demirbaş Kartları", href: "/contacts?type=Demirbaş" },
    ]
  },
  { id: "reconciliations", icon: FileCheck, label: "Mutabakatlar", href: "/reconciliations" },
  { id: "smart-compare", icon: FileDiff, label: "Akıllı Karşılaştırma", href: "/tools/compare" },
  { 
    id: "finance", 
    icon: Wallet, 
    label: "Finans", 
    href: "/finance",
    subItems: [
      { icon: ArrowLeftRight, label: "Tediye", href: "/finance/tediye" },
      { icon: ArrowRightLeft, label: "Tahsilat", href: "/finance/tahsilat" },
      { icon: Banknote, label: "Gelen Havale", href: "/finance/incoming-transfer" },
      { icon: Banknote, label: "Giden Havale", href: "/finance/outgoing-transfer" },
      { icon: Repeat, label: "Virman", href: "/finance/transfer" },
      { icon: FileDown, label: "Alacak Dekontu", href: "/finance/credit-note" },
      { icon: FileUp, label: "Borç Dekontu", href: "/finance/debit-note" },
    ]
  },
  { 
    id: "purchasing", 
    icon: Receipt, 
    label: "Faturalar", 
    href: "/purchasing",
    subItems: [
      { icon: ArrowDownLeft, label: "Alım Faturaları", href: "/purchasing/purchase" },
      { icon: ArrowUpRight, label: "Satış Faturaları", href: "/purchasing/sales" },
            { icon: FileText, label: "Serbest Meslek Makbuzu", href: "/purchasing/smm" },
            { icon: Shield, label: "Poliçeler", href: "/purchasing/policies" },
      { icon: ScrollText, label: "Müstahsil Makbuzu", href: "/purchasing/producer-receipt" },
      { icon: Receipt, label: "Gider Pusulası", href: "/purchasing/expense-note" },
    ]
  },
  {
    id: "stock",
    icon: Package,
    label: "Stok Yönetimi",
    href: "/stock",
    subItems: [
      { icon: Package, label: "Stok Kartları", href: "/stock/cards" },
      { icon: BarChart3, label: "Stok Raporları", href: "/stock/reports" },
      { icon: Settings, label: "Stok Ayarları", href: "/stock/settings" },
    ]
  },
  { 
    id: "calculations", 
    icon: Calculator, 
    label: "Araçlar", 
    href: "/calculations",
    subItems: [
      { icon: Calculator, label: "KDV Hesaplama", href: "/calculations/kdv" },
      { icon: Scissors, label: "KDV Tevkifat", href: "/calculations/tevkifat" },
      { icon: Shield, label: "Sigorta Poliçe Gideri", href: "/calculations/sigorta-police" },
      { icon: Fuel, label: "Binek Araç Akaryakıt", href: "/calculations/akaryakit" },
      { icon: Globe, label: "Yurtdışı Reklam Gideri", href: "/calculations/reklam-gideri" },
    ]
  },
  { 
    id: "personnel", 
    icon: Users, 
    label: "Personel", 
    href: "/personnel",
    subItems: [
      { icon: UserRound, label: "Sicil", href: "/personnel/sicil" },
      { icon: Clock, label: "Puantaj", href: "/personnel/puantaj" },
      { icon: Calendar, label: "Yıllık İzin", href: "/personnel/izin" },
      { icon: Scale, label: "Maaş Haczi", href: "/personnel/maas-haczi" },
    ]
  },
  { id: "reports", icon: BarChart3, label: "Raporlar", href: "/reports" },
  { id: "vade-takip", icon: Calendar, label: "Vade Takip", href: "/vade-takip" },
  { id: "settings", icon: Settings, label: "Ayarlar", href: "/settings" },
  { id: "communications", icon: Mail, label: "İletişim Kayıtları", href: "/communications" },
  { id: "logs", icon: ClipboardList, label: "İşlem Kayıtları", href: "/logs" },
  { id: "feedback", icon: MessageSquare, label: "Geri Bildirim", href: "/feedback" },
  { 
    id: "admin", 
    icon: Shield, 
    label: "Admin Paneli", 
    href: "/admin",
    isAdmin: true,
    subItems: [
      { icon: LayoutDashboard, label: "Genel Bakış", href: "/admin" },
      { icon: FileText, label: "Belge Şablonları", href: "/admin/templates" },
    ]
  },
  {
    id: "super-admin",
    icon: Shield,
    label: "Süper Admin",
    href: "/sa",
    isSuperAdmin: true,
    subItems: [
      { icon: LayoutDashboard, label: "Genel Bakış", href: "/sa" },
      { 
        icon: Settings, 
        label: "Tanımlar", 
        href: "/sa/definitions",
        subItems: [
          { icon: FileText, label: "KDV Tanımları", href: "/sa/definitions/kdv" },
          { icon: FileText, label: "Alış Tevkifat", href: "/sa/definitions/purchase-tevkifat" },
          { icon: FileText, label: "Satış Tevkifat", href: "/sa/definitions/sales-tevkifat" },
          { icon: FileText, label: "E-Belge Özel Matrah", href: "/sa/definitions/special-matrah" },
        ]
      },
      { icon: FileText, label: "Belge Şablonları", href: "/sa/salary-attachment-templates" },
      { icon: Building2, label: "Abonelik Planları", href: "/sa/plans" },
      { icon: CreditCard, label: "Firma Abonelikleri", href: "/sa/subscriptions" },
      { icon: Mail, label: "E-Posta Ayarları", href: "/sa/mail" },
      { icon: Settings, label: "Sistem Parametreleri", href: "/sa/parameters" },
      { icon: MessageSquare, label: "Müşteri Geri Bildirimleri", href: "/sa/feedback" },
      { icon: Calculator, label: "Tevkifat Tanımları", href: "/sa/definitions" },
    ]
  },
];

export default function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const [openMenus, setOpenMenus] = useState<string[]>([]);

  const dynamicMenuItems = [...menuItems];


  // Adjust open menus when pathname changes
  useEffect(() => {
    const activeMenu = dynamicMenuItems.find(item => 
      item.subItems?.some(sub => pathname.startsWith(sub.href))
    );
    if (activeMenu) {
      setOpenMenus(prev => {
        if (prev.includes(activeMenu.id)) return prev;
        return [...prev, activeMenu.id];
      });
    }
  }, [pathname, dynamicMenuItems]);
  
  const permissions = session?.user?.permissions;
  const menuAccess = permissions?.menuAccess;
  const isCompanyOfficial = permissions?.canManageCompany;

  const toggleMenu = (id: string) => {
    setOpenMenus(prev => 
      prev.includes(id) ? prev.filter(m => m !== id) : [...prev, id]
    );
  };

  const filteredMenuItems = dynamicMenuItems.filter(item => {
    // Super Admin only items
    if (item.isSuperAdmin && session?.user?.role !== "SUPER_ADMIN") {
      return false;
    }
    
    // Admin only items
    if (item.isAdmin && session?.user?.role !== "ADMIN" && session?.user?.role !== "SUPER_ADMIN") {
      return false;
    }
    
    if (permissions?.role === "OWNER" || permissions?.role === "ADMIN" || !menuAccess) {
      return true;
    }
    return menuAccess.includes(item.id);
  });

  const groupedMenuItems = useMemo(() => {
    return menuGroups.map(group => ({
      ...group,
      items: group.items
        .map(id => filteredMenuItems.find(item => item.id === id))
        .filter(Boolean) as typeof menuItems
    })).filter(group => group.items.length > 0);
  }, [filteredMenuItems]);

  return (
    <aside className="w-64 flex-shrink-0 border-r border-slate-200 dark:border-slate-800 bg-[#0f172a] text-slate-300 flex flex-col h-full transition-all duration-300">
      <div className="h-16 flex items-center gap-3 px-6 border-b border-slate-800">
        <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 text-white shadow-lg shadow-indigo-500/20">
          <Zap size={20} fill="currentColor" />
        </div>
        <div className="flex flex-col">
          <h1 className="text-white text-base font-bold leading-none tracking-tight">MuhPro</h1>
          <p className="text-slate-400 text-[10px] font-medium mt-1 uppercase tracking-wider">Muhasebe & Mutabakat & Takip</p>
        </div>
      </div>

      <nav className="flex-1 flex flex-col gap-6 p-4 overflow-y-auto custom-scrollbar">
        {groupedMenuItems.map((group) => (
          <div key={group.title} className="flex flex-col gap-1">
            <h2 className="px-3 text-[11px] font-bold text-slate-500 uppercase tracking-widest mb-2">
              {group.title}
            </h2>
            <div className="flex flex-col gap-1">
              {group.items.map((item) => {
                const isOpen = openMenus.includes(item.id);
                const hasSubItems = item.subItems && item.subItems.length > 0;
                const isActive = pathname === item.href || (hasSubItems && item.subItems?.some(sub => pathname.startsWith(sub.href)));

                return (
                  <div key={item.id} className="flex flex-col gap-1">
                    {hasSubItems ? (
                      <button
                        onClick={() => toggleMenu(item.id)}
                        className={cn(
                          "flex items-center justify-between px-3 py-2 rounded-lg transition-all group w-full text-left",
                          isActive
                            ? "bg-indigo-600/10 text-indigo-400 font-semibold"
                            : "hover:bg-slate-800/50 hover:text-white"
                        )}
                      >
                        <div className="flex items-center gap-3">
                          <item.icon size={18} className={cn(isActive ? "text-indigo-400" : "text-slate-400 group-hover:text-slate-200")} />
                          <span className="text-[13px]">{item.label}</span>
                        </div>
                        <ChevronDown size={14} className={cn("transition-transform duration-200 opacity-50", isOpen && "rotate-180")} />
                      </button>
                    ) : (
                      <Link
                        href={item.href}
                        className={cn(
                          "flex items-center gap-3 px-3 py-2 rounded-lg transition-all group",
                          pathname === item.href
                            ? "bg-indigo-600/10 text-indigo-400 font-semibold"
                            : "hover:bg-slate-800/50 hover:text-white"
                        )}
                      >
                        <item.icon size={18} className={cn(pathname === item.href ? "text-indigo-400" : "text-slate-400 group-hover:text-slate-200")} />
                        <span className="text-[13px]">{item.label}</span>
                      </Link>
                    )}

                    {hasSubItems && isOpen && (
                      <div className="flex flex-col gap-1 ml-4 pl-4 border-l border-slate-800/50 mt-1">
                        {item.subItems?.map((sub: any) => {
                          const isSubOpen = openMenus.includes(sub.label);
                          const hasNestedItems = sub.subItems && sub.subItems.length > 0;
                          const isSubActive = pathname === sub.href || (hasNestedItems && sub.subItems?.some((n: any) => pathname.startsWith(n.href)));

                          return (
                            <div key={sub.href || sub.label} className="flex flex-col gap-1">
                              {hasNestedItems ? (
                                <>
                                  <button
                                    onClick={() => toggleMenu(sub.label)}
                                    className={cn(
                                      "flex items-center justify-between px-3 py-1.5 rounded-md transition-all group w-full text-left text-[13px]",
                                      isSubActive
                                        ? "text-indigo-400 font-medium bg-slate-800/30"
                                        : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/30"
                                    )}
                                  >
                                    <div className="flex items-center gap-3">
                                      {sub.icon && <sub.icon size={14} className={cn(isSubActive ? "text-indigo-400" : "text-slate-500 group-hover:text-slate-300")} />}
                                      <span>{sub.label}</span>
                                    </div>
                                    <ChevronDown size={14} className={cn("transition-transform duration-200 opacity-50", isSubOpen && "rotate-180")} />
                                  </button>
                                  {isSubOpen && (
                                    <div className="flex flex-col gap-1 ml-4 pl-4 border-l border-slate-800/50 mt-1">
                                      {sub.subItems.map((nested: any) => (
                                        <Link
                                          key={nested.href}
                                          href={nested.href}
                                          className={cn(
                                            "flex items-center gap-3 px-3 py-1.5 rounded-md transition-all group text-[12px]",
                                            pathname === nested.href
                                              ? "text-indigo-400 font-medium"
                                              : "text-slate-500 hover:text-slate-300"
                                          )}
                                        >
                                          {nested.icon && <nested.icon size={12} className={cn(pathname === nested.href ? "text-indigo-400" : "text-slate-600 group-hover:text-slate-400")} />}
                                          <span>{nested.label}</span>
                                        </Link>
                                      ))}
                                    </div>
                                  )}
                                </>
                              ) : (
                                <Link
                                  href={sub.href}
                                  className={cn(
                                    "flex items-center gap-3 px-3 py-1.5 rounded-md transition-all group text-[13px]",
                                    pathname === sub.href
                                      ? "text-indigo-400 font-medium"
                                      : "text-slate-400 hover:text-slate-200"
                                  )}
                                >
                                  {sub.icon && <sub.icon size={14} className={cn(pathname === sub.href ? "text-indigo-400" : "text-slate-500 group-hover:text-slate-300")} />}
                                  <span>{sub.label}</span>
                                </Link>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      <div className="mt-auto p-4 flex flex-col gap-2">
        {/* Help Center */}
        <Link 
          href="/help"
          className={cn(
            "flex items-center gap-3 px-3 py-2 rounded-lg transition-all border border-transparent",
            pathname === "/help"
              ? "bg-indigo-600/10 text-indigo-400 border-indigo-600/20"
              : "bg-slate-900/50 border-slate-800 text-slate-400 hover:bg-slate-800 hover:text-white"
          )}
        >
          <div className="flex items-center justify-center w-7 h-7 rounded-full bg-slate-800 text-slate-400 group-hover:text-white">
            <HelpCircle size={16} />
          </div>
          <div className="flex flex-col">
            <span className="text-[11px] font-bold text-white">Yardım Merkezi</span>
            <span className="text-[9px] text-slate-500">Dökümantasyonu incele</span>
          </div>
        </Link>

        {/* User Profile & Logout */}
        <div className="mt-2 pt-4 border-t border-slate-800/50 flex items-center justify-between px-2">
          <div className="flex items-center gap-3 overflow-hidden">
            <div className="w-8 h-8 rounded-full bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 flex-shrink-0">
              <User size={16} />
            </div>
            <div className="flex flex-col overflow-hidden">
              <span className="text-xs font-semibold text-white truncate">{session?.user?.name || "Kullanıcı"}</span>
              <span className="text-[10px] text-slate-500 truncate capitalize">
                {isCompanyOfficial ? "Firma Yetkilisi" : (session?.user?.role?.toLowerCase().replace('_', ' ') || 'Üye')}
              </span>
            </div>
          </div>
          <button 
            onClick={() => signOut({ callbackUrl: "/login", redirect: true })}
            className="p-1.5 rounded-lg text-slate-500 hover:text-red-400 hover:bg-red-400/10 transition-colors"
            title="Çıkış Yap"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
