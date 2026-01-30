"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { 
  Users, 
  Plus, 
  Shield, 
  Trash2, 
  Edit2, 
  Check, 
  X,
  Search,
  Lock,
  Eye,
  EyeOff,
  Menu,
  Building2
} from "lucide-react";
import { cn } from "@/lib/utils";

interface CompanyUser {
  id: string;
  userId: string;
  companyId: string;
  role: string;
  canAdd: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canManageCompany: boolean;
  menuAccess: string[] | null;
  user: {
    name: string;
    email: string;
  };
}

const ROLES = ["OWNER", "ADMIN", "FIRMA_YETKILISI", "EDITOR", "VIEWER"];
const MENUS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "vehicles", label: "Araç Yönetimi" },
  { id: "contacts", label: "Rehber" },
  { id: "reconciliations", label: "Mutabakatlar" },
  { id: "finance", label: "Finans" },
  { id: "purchasing", label: "Faturalar" },
  { id: "calculations", label: "Araçlar (Hesaplamalar)" },
  { id: "personnel", label: "Personel" },
  { id: "reports", label: "Raporlar" },
  { id: "settings", label: "Ayarlar" },
  { id: "logs", label: "İşlem Kayıtları" },
];

export default function UsersManagementPage() {
  const { data: session } = useSession();
  const [companyUsers, setCompanyUsers] = useState<CompanyUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  
  // Form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState("VIEWER");
  const [canAdd, setCanAdd] = useState(false);
  const [canEdit, setCanEdit] = useState(false);
  const [canDelete, setCanDelete] = useState(false);
  const [canManageCompany, setCanManageCompany] = useState(false);
  const [selectedMenus, setSelectedMenus] = useState<string[]>([]);
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const [allCompanies, setAllCompanies] = useState<any[]>([]);
  const [searchTerm, setSearchTerm] = useState("");

  const activeCompanyId = (session?.user as any)?.activeCompanyId;

  useEffect(() => {
    if (activeCompanyId) {
      fetchUsers();
      fetchAllCompanies();
    }
  }, [activeCompanyId]);

  const fetchUsers = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/companies/${activeCompanyId}/personnel`);
      if (res.ok) {
        const data = await res.json();
        setCompanyUsers(data);
      }
    } catch (error) {
      console.error("Failed to fetch users:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchAllCompanies = async () => {
    try {
      const res = await fetch("/api/companies");
      if (res.ok) {
        const data = await res.json();
        setAllCompanies(data);
      }
    } catch (error) {
      console.error("Failed to fetch companies:", error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      email,
      password,
      role: role === "FIRMA_YETKILISI" ? "ADMIN" : role,
      canAdd,
      canEdit,
      canDelete,
      canManageCompany: role === "FIRMA_YETKILISI" ? true : canManageCompany,
      menuAccess: selectedMenus,
      companyIds: selectedCompanies,
    };

    try {
      const url = editingId 
        ? `/api/companies/${activeCompanyId}/personnel/${editingId}`
        : `/api/companies/${activeCompanyId}/personnel`;
      
      const res = await fetch(url, {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsModalOpen(false);
        resetForm();
        fetchUsers();
      } else {
        const error = await res.text();
        alert(error);
      }
    } catch (error) {
      console.error("Error saving user:", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu kullanıcıyı silmek istediğinize emin misiniz?")) return;

    try {
      const res = await fetch(`/api/companies/${activeCompanyId}/personnel/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchUsers();
      }
    } catch (error) {
      console.error("Error deleting user:", error);
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setEmail("");
    setPassword("");
    setShowPassword(false);
    setRole("VIEWER");
    setCanAdd(false);
    setCanEdit(false);
    setCanDelete(false);
    setCanManageCompany(false);
    setSelectedMenus([]);
    setSelectedCompanies([activeCompanyId]);
  };

  const openEditModal = async (p: CompanyUser) => {
    setEditingId(p.id);
    setEmail(p.user.email);
    setPassword("");
    setShowPassword(false);
    setRole(p.canManageCompany ? "FIRMA_YETKILISI" : p.role);
    setCanAdd(p.canAdd);
    setCanEdit(p.canEdit);
    setCanDelete(p.canDelete);
    setCanManageCompany(p.canManageCompany || false);
    setSelectedMenus(p.menuAccess || []);
    
    // Fetch all company assignments for this user to show in modal
    try {
      const res = await fetch(`/api/users/${p.userId}/companies`);
      if (res.ok) {
        const assignments = await res.json();
        setSelectedCompanies(assignments.map((a: any) => a.companyId));
      } else {
        setSelectedCompanies([p.companyId]);
      }
    } catch (error) {
      console.error("Failed to fetch user company assignments:", error);
      setSelectedCompanies([p.companyId]);
    }
    
    setIsModalOpen(true);
  };

  const filteredUsers = companyUsers.filter(u => 
    u.user.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    u.user.email?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Kullanıcı Yönetimi</h1>
          <p className="text-slate-500 dark:text-slate-400">Şirketinize kullanıcı ekleyin ve yetkilerini tanımlayın.</p>
        </div>
        <button
          onClick={() => { resetForm(); setIsModalOpen(true); }}
          className="flex items-center gap-2 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-lg shadow-blue-500/20 transition-all font-semibold text-sm"
        >
          <Plus size={18} />
          Yeni Kullanıcı Ekle
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4 items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input
            type="text"
            placeholder="Kullanıcı adı veya e-posta ile ara..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500/50"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50">
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Kullanıcı</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">Rol</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider">İşlem Yetkileri</th>
              <th className="px-6 py-4 text-xs font-bold text-slate-500 uppercase tracking-wider text-right">İşlemler</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {isLoading ? (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500">Yükleniyor...</td></tr>
            ) : filteredUsers.length === 0 ? (
              <tr><td colSpan={4} className="px-6 py-12 text-center text-slate-500">Henüz kullanıcı bulunmuyor.</td></tr>
            ) : (
              filteredUsers.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors group">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                        {p.user.name?.[0] || "?"}
                      </div>
                      <div className="flex flex-col">
                        <span className="text-sm font-bold text-slate-900 dark:text-white">{p.user.name}</span>
                        <span className="text-xs text-slate-500">{p.user.email}</span>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider",
                      p.canManageCompany ? "bg-amber-100 text-amber-600" :
                      p.role === "OWNER" ? "bg-red-100 text-red-600" :
                      p.role === "ADMIN" ? "bg-purple-100 text-purple-600" :
                      p.role === "EDITOR" ? "bg-blue-100 text-blue-600" :
                      "bg-slate-100 text-slate-600"
                    )}>
                      {p.canManageCompany ? "FIRMA YETKILISI" : p.role}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex gap-2 items-center">
                      {p.canAdd && <span title="Ekleme" className="p-1 rounded bg-emerald-100 text-emerald-600"><Plus size={14} /></span>}
                      {p.canEdit && <span title="Düzenleme" className="p-1 rounded bg-blue-100 text-blue-600"><Edit2 size={14} /></span>}
                      {p.canDelete && <span title="Silme" className="p-1 rounded bg-red-100 text-red-600"><Trash2 size={14} /></span>}
                      {p.canManageCompany && <span title="Firma Yetkilisi" className="p-1 rounded bg-amber-100 text-amber-600"><Building2 size={14} /></span>}
                    </div>
                  </td>
                  <td className="px-6 py-4 text-right">
                    <div className="flex justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={() => openEditModal(p)} className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"><Edit2 size={18} /></button>
                      {p.role !== "OWNER" && (
                        <button onClick={() => handleDelete(p.id)} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"><Trash2 size={18} /></button>
                      )}
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <div>
                <h3 className="text-lg font-bold text-slate-900 dark:text-white">{editingId ? "Kullanıcı Düzenle" : "Yeni Kullanıcı Ekle"}</h3>
                <p className="text-sm text-slate-500">Kullanıcı yetkilerini ve erişimlerini belirleyin.</p>
              </div>
              <button onClick={() => setIsModalOpen(false)} className="p-2 text-slate-400 hover:text-slate-600"><X size={20} /></button>
            </div>
            
            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">E-posta Adresi</label>
                  <input
                    type="email"
                    required
                    disabled={!!editingId}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="kullanici@sirket.com"
                    className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
                  />
                </div>
                <div className="space-y-2 relative">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">
                    Şifre {editingId && "(Değiştirmek için doldurun)"}
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? "text" : "password"}
                      required={!editingId}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={editingId ? "••••••••" : "Yeni şifre"}
                      className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      title={showPassword ? "Şifreyi Gizle" : "Şifreyi Göster"}
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Rol</label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value)}
                    className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                  </select>
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <Building2 size={16} /> Yetkili Olduğu Firmalar
                </label>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {allCompanies.map((comp) => (
                    <button
                      key={comp.id}
                      type="button"
                      onClick={() => {
                        if (selectedCompanies.includes(comp.id)) {
                          if (selectedCompanies.length > 1) {
                            setSelectedCompanies(selectedCompanies.filter(id => id !== comp.id));
                          }
                        } else {
                          setSelectedCompanies([...selectedCompanies, comp.id]);
                        }
                      }}
                      className={cn(
                        "flex items-center gap-2 p-3 rounded-xl border transition-all text-xs font-bold text-left",
                        selectedCompanies.includes(comp.id)
                          ? "bg-blue-50 dark:bg-blue-900/20 border-blue-500 text-blue-700 dark:text-blue-300"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500"
                      )}
                    >
                      {selectedCompanies.includes(comp.id) ? (
                        <div className="w-4 h-4 rounded bg-blue-500 flex items-center justify-center">
                          <Check size={12} className="text-white" />
                        </div>
                      ) : (
                        <div className="w-4 h-4 rounded border border-slate-300" />
                      )}
                      <span className="truncate">{comp.name}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <Lock size={16} /> İşlem Yetkileri
                </label>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { label: "Ekleme Yapabilir", state: canAdd, setState: setCanAdd, icon: Plus, color: "text-emerald-500" },
                    { label: "Düzenleyebilir", state: canEdit, setState: setCanEdit, icon: Edit2, color: "text-blue-500" },
                    { label: "Silebilir", state: canDelete, setState: setCanDelete, icon: Trash2, color: "text-red-500" },
                    { label: "Firma Yetkilisi", state: canManageCompany, setState: setCanManageCompany, icon: Building2, color: "text-amber-500" },
                  ].map((perm, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => perm.setState(!perm.state)}
                      className={cn(
                        "flex items-center gap-2 p-3 rounded-xl border transition-all text-xs font-bold",
                        perm.state 
                          ? "bg-white dark:bg-slate-900 border-blue-500 text-slate-900 dark:text-white shadow-sm" 
                          : "bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800 text-slate-400"
                      )}
                    >
                      <perm.icon size={14} className={perm.state ? perm.color : "text-slate-400"} />
                      {perm.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-4">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <Menu size={16} /> Menü Erişimi
                </label>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {MENUS.map((menu) => (
                    <button
                      key={menu.id}
                      type="button"
                      onClick={() => {
                        if (selectedMenus.includes(menu.id)) {
                          setSelectedMenus(selectedMenus.filter(m => m !== menu.id));
                        } else {
                          setSelectedMenus([...selectedMenus, menu.id]);
                        }
                      }}
                      className={cn(
                        "flex items-center gap-2 p-2 rounded-lg border transition-all text-[10px] font-bold uppercase tracking-wider",
                        selectedMenus.includes(menu.id)
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-500"
                      )}
                    >
                      {selectedMenus.includes(menu.id) ? <Check size={12} /> : <Eye size={12} />}
                      {menu.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 py-3 text-sm font-bold text-slate-500 hover:text-slate-700 transition-colors"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="flex-1 py-3 bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold rounded-xl shadow-lg shadow-blue-500/20 transition-all"
                >
                  {editingId ? "Güncelle" : "Kullanıcı Ekle"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
