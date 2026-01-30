"use client";

import Link from "next/link";
import { 
  Users, 
  Building, 
  CreditCard, 
  Bell, 
  Shield, 
  ChevronRight,
  MapPin,
  Wallet,
  Image as ImageIcon,
  FileInput,
  FileText,
  Mail,
  Server
} from "lucide-react";
import { useSession } from "next-auth/react";

export default function SettingsPage() {
  const { data: session } = useSession();
  const userRole = (session?.user as any)?.role;
  const companyRole = (session?.user as any)?.permissions?.role;
  const canManageCompany = (session?.user as any)?.permissions?.canManageCompany;

  const sections = [
    {
      title: "Müşteri Paneli Ayarları",
      items: [
        {
          id: "company-info",
          title: "Firma Bilgileri",
          description: "Firma adı, vergi dairesi ve iletişim bilgilerini yönetin.",
          icon: Building,
          href: "/settings/company",
          roles: ["OWNER", "ADMIN", "SUPER_ADMIN"],
        },
        {
          id: "logo-stamp",
          title: "Logo ve Kaşe",
          description: "Sistemde kullanılacak logo ve kaşe görsellerini yükleyin.",
          icon: ImageIcon,
          href: "/settings/company",
          roles: ["OWNER", "ADMIN", "SUPER_ADMIN"],
        },
        {
          id: "incoming-data",
          title: "Gelen Bilgiler",
          description: "Müşterilerden gelen bilgi ve formların ayarlarını yapın.",
          icon: FileInput,
          href: "/settings/incoming-data",
          roles: ["OWNER", "ADMIN", "SUPER_ADMIN"],
        },
      ],
    },
    {
      title: "Şirket Ayarları",
      items: [
        {
          id: "users",
          title: "Kullanıcı Yönetimi",
          description: "Şirketinize kullanıcı ekleyin ve yetkilerini tanımlayın.",
          icon: Users,
          href: "/settings/users",
          roles: ["OWNER", "ADMIN", "SUPER_ADMIN"],
        },
        {
          id: "company",
          title: "Şirket Bilgileri",
          description: "Şirket profilini ve iletişim bilgilerini düzenleyin.",
          icon: Building,
          href: "/settings/company",
          roles: ["OWNER", "ADMIN", "SUPER_ADMIN"],
        },
        {
          id: "branches",
          title: "Şube Yönetimi",
          description: "Şirket şubelerini ve sözleşme şablonlarını yönetin.",
          icon: MapPin,
          href: "/settings/company",
          roles: ["OWNER", "ADMIN", "SUPER_ADMIN"],
        },
        {
          id: "document-templates",
          title: "Belge Şablonları",
          description: "Maaş haczi ve sözleşme şablonlarını özelleştirin.",
          icon: FileText,
          href: "/settings/document-templates",
          roles: ["OWNER", "ADMIN", "SUPER_ADMIN"],
        },
        {
          id: "reconciliation-templates",
          title: "Mutabakat Şablonları",
          description: "Mutabakat mektubu şablonlarını özelleştirin.",
          icon: FileText,
          href: "/settings/reconciliation-templates",
          roles: ["OWNER", "ADMIN", "SUPER_ADMIN"],
        },
        {
          id: "mail-settings",
          title: "E-Posta Ayarları",
          description: "Mutabakat mailleri için SMTP ve şablon yönetimi.",
          icon: Mail,
          href: "/settings/mail",
          roles: ["OWNER", "ADMIN", "SUPER_ADMIN"],
        },
        {
          id: "erp-settings",
          title: "ERP Entegrasyonu",
          description: "Muhasebe programı entegrasyonu ve API anahtarı.",
          icon: Server,
          href: "/settings/integrations",
          roles: ["OWNER", "ADMIN", "SUPER_ADMIN"],
        },
      ],
    },
    {
      title: "Hesap Ayarları",
      items: [
        {
          id: "subscription",
          title: "Abonelik ve Plan",
          description: "Mevcut planınızı ve faturalandırma bilgilerinizi görün.",
          icon: CreditCard,
          href: "/settings/subscription",
          roles: ["OWNER", "SUPER_ADMIN"],
        },
        {
          id: "notifications",
          title: "Bildirimler",
          description: "E-posta ve uygulama içi bildirim tercihlerini yönetin.",
          icon: Bell,
          href: "/settings/notifications",
          roles: ["OWNER", "ADMIN", "EDITOR", "VIEWER", "SUPER_ADMIN"],
        },
        {
          id: "security",
          title: "Güvenlik",
          description: "Şifre değiştirme ve iki faktörlü doğrulama.",
          icon: Shield,
          href: "/settings/security",
          roles: ["OWNER", "ADMIN", "EDITOR", "VIEWER", "SUPER_ADMIN"],
        },
      ],
    },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Ayarlar</h1>
        <p className="text-slate-500 dark:text-slate-400">Hesabınızı ve şirket ayarlarınızı buradan yönetebilirsiniz.</p>
      </div>

      <div className="space-y-6">
        {sections.map((section, idx) => (
          <div key={idx} className="space-y-4">
            <h2 className="text-sm font-bold text-slate-400 uppercase tracking-wider px-1">{section.title}</h2>
            <div className="grid grid-cols-1 gap-3">
              {section.items.map((item) => {
                const isCompanySettings = section.title === "Şirket Ayarları" || section.title === "Müşteri Paneli Ayarları";
                const hasAccess = item.roles.includes(companyRole) || userRole === "SUPER_ADMIN" || (canManageCompany && isCompanySettings);
                
                if (!hasAccess) return null;
                
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className="flex items-center gap-4 p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl hover:border-blue-500/50 hover:shadow-lg hover:shadow-blue-500/5 transition-all group"
                  >
                    <div className="w-12 h-12 rounded-xl bg-slate-50 dark:bg-slate-800 flex items-center justify-center text-slate-500 group-hover:bg-blue-50 group-hover:text-blue-600 transition-colors">
                      <item.icon size={24} />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-bold text-slate-900 dark:text-white">{item.title}</h3>
                      <p className="text-sm text-slate-500">{item.description}</p>
                    </div>
                    <ChevronRight size={20} className="text-slate-300 group-hover:text-blue-500 transition-colors" />
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
