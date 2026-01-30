import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import { 
  TrendingUp,
} from "lucide-react";

export default async function AdminDashboardPage() {
  const session = await getServerSession(authOptions);

  if (!session || (session.user.role !== "ADMIN" && session.user.role !== "SUPER_ADMIN")) {
    redirect("/dashboard");
  }

  return (
    <div className="flex flex-col gap-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Yönetim Paneli</h1>
        <p className="text-slate-500 dark:text-slate-400">Sistem genelindeki kullanıcı ve şirket verilerini yönetin.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recent Users or other info could go here */}
        <div className="p-6 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <h2 className="text-lg font-bold mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-blue-600" />
            Son Kayıtlar
          </h2>
          <div className="space-y-4">
            <p className="text-sm text-slate-500">Henüz yeni kayıt bulunmuyor.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
