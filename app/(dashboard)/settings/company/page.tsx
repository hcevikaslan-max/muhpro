"use client";

import { useState, useEffect, useRef } from "react";
import { Building2, Plus, Save, Trash2, MapPin, FileText, Hash, Edit2, Image as ImageIcon, X, Upload } from "lucide-react";
import { useSession } from "next-auth/react";

interface Branch {
  id: string;
  name: string;
  branchCode: string | null;
  address: string | null;
  city: string | null;
  companyId: string;
  personnelContractUrl?: string | null;
  kepContractUrl?: string | null;
}


interface Company {
  id: string;
  name: string;
  companyCode: string | null;
  taxNumber: string;
  taxOffice: string | null;
  tradeRegistryNo: string | null;
  mersisNo: string | null;
  city: string | null;
  address: string | null;
  phone: string | null;
  email: string | null;
  web: string | null;
  stampUrl: string | null;
  signatureUrl: string | null;
  branches?: Branch[];
}

export default function CompanySettingsPage() {
  const { data: session, update } = useSession();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingCompany, setEditingCompany] = useState<Company | null>(null);
  const [branches, setBranches] = useState<Branch[]>([]);
  const [isBranchModalOpen, setIsBranchModalOpen] = useState(false);
  const [editingBranch, setEditingBranch] = useState<Branch | null>(null);
  const [branchFormData, setBranchFormData] = useState({
    name: "",
    branchCode: "",
    address: "",
    city: "",
    personnelContractUrl: "",
    kepContractUrl: ""
  });

  const [formData, setFormData] = useState({
    name: "",
    companyCode: "",
    taxNumber: "",
    taxOffice: "",
    tradeRegistryNo: "",
    mersisNo: "",
    city: "",
    address: "",
    phone: "",
    email: "",
    web: "",
    stampUrl: "",
    signatureUrl: ""
  });

  const fileInputRef = useRef<HTMLInputElement>(null);
  const signatureInputRef = useRef<HTMLInputElement>(null);
  const personnelContractRef = useRef<HTMLInputElement>(null);
  const kepContractRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetchCompanies();
  }, []);

  const fetchCompanies = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/companies");
      if (res.ok) {
        const data = await res.json();
        setCompanies(data);
      }
    } catch (error) {
      console.error("Failed to fetch companies:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchBranches = async (companyId: string) => {
    try {
      const res = await fetch(`/api/companies/${companyId}/branches`);
      if (res.ok) {
        const data = await res.json();
        setBranches(data);
      }
    } catch (error) {
      console.error("Failed to fetch branches:", error);
    }
  };

  const handleEdit = (company: Company) => {
    setEditingCompany(company);
    setFormData({
      name: company.name,
      companyCode: company.companyCode || "",
      taxNumber: company.taxNumber,
      taxOffice: company.taxOffice || "",
      tradeRegistryNo: company.tradeRegistryNo || "",
      mersisNo: company.mersisNo || "",
      city: company.city || "",
      address: company.address || "",
      phone: company.phone || "",
      email: company.email || "",
      web: company.web || "",
      stampUrl: company.stampUrl || "",
      signatureUrl: company.signatureUrl || ""
    });
    fetchBranches(company.id);
    setIsModalOpen(true);
  };


  const handleDelete = async (id: string) => {
    if (!confirm("Bu şirketi silmek istediğinize emin misiniz? Bu işlem geri alınamaz.")) return;
    
    try {
      const res = await fetch(`/api/companies/${id}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchCompanies();
      } else {
        const data = await res.json();
        alert(data.error || "Silme işlemi başarısız oldu.");
      }
    } catch (error) {
      console.error("Delete error:", error);
      alert("Bağlantı hatası oluştu.");
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: "stampUrl" | "signatureUrl") => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) { // 1MB limit
      alert("Dosya boyutu 1MB'dan küçük olmalıdır.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setFormData({ ...formData, [field]: reader.result as string });
    };
    reader.readAsDataURL(file);
  };

  const handleContractFileChange = (e: React.ChangeEvent<HTMLInputElement>, field: "personnelContractUrl" | "kepContractUrl") => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Check file extension
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "docx" && ext !== "pdf") {
      alert("Şimdilik sadece .docx (Word) ve .pdf dosyaları desteklenmektedir.");
      return;
    }

    if (file.size > 5 * 1024 * 1024) { // 5MB limit
      alert("Dosya boyutu 5MB'dan küçük olmalıdır.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setBranchFormData(prev => ({ ...prev, [field]: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleSaveBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingCompany) return;

    try {
      const url = editingBranch 
        ? `/api/companies/${editingCompany.id}/branches/${editingBranch.id}` 
        : `/api/companies/${editingCompany.id}/branches`;
      const method = editingBranch ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(branchFormData),
      });

      if (res.ok) {
        setIsBranchModalOpen(false);
        setEditingBranch(null);
        setBranchFormData({ name: "", branchCode: "", address: "", city: "", personnelContractUrl: "", kepContractUrl: "" });
        fetchBranches(editingCompany.id);
      } else {
        const data = await res.json();
        alert(data.error || "Bir hata oluştu");
      }
    } catch (error) {
      console.error("Save branch error:", error);
      alert("Bağlantı hatası oluştu");
    }
  };

  const handleEditBranch = (branch: Branch) => {
    setEditingBranch(branch);
    setBranchFormData({
      name: branch.name,
      branchCode: branch.branchCode || "",
      address: branch.address || "",
      city: branch.city || "",
      personnelContractUrl: branch.personnelContractUrl || "",
      kepContractUrl: branch.kepContractUrl || ""
    });
    setIsBranchModalOpen(true);
  };

  const handleDeleteBranch = async (branchId: string) => {
    if (!editingCompany || !confirm("Bu şubeyi silmek istediğinize emin misiniz?")) return;

    try {
      const res = await fetch(`/api/companies/${editingCompany.id}/branches/${branchId}`, {
        method: "DELETE",
      });

      if (res.ok) {
        fetchBranches(editingCompany.id);
      } else {
        const data = await res.json();
        alert(data.error || "Silme işlemi başarısız oldu.");
      }
    } catch (error) {
      console.error("Delete branch error:", error);
      alert("Bağlantı hatası oluştu.");
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSaving) return;

    try {
      setIsSaving(true);
      const url = editingCompany ? `/api/companies/${editingCompany.id}` : "/api/companies";
      const method = editingCompany ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      let data;
      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        data = await res.json();
      } else {
        const text = await res.text();
        console.error("Non-JSON response:", text);
        throw new Error(`Sunucu hatası (${res.status}): ${text.slice(0, 100)}`);
      }

      if (res.ok) {
        setIsModalOpen(false);
        setEditingCompany(null);
        setFormData({
          name: "",
          companyCode: "",
          taxNumber: "",
          taxOffice: "",
          tradeRegistryNo: "",
          mersisNo: "",
          city: "",
          address: "",
          phone: "",
          email: "",
          web: "",
          stampUrl: "",
          signatureUrl: ""
        });
        
        // If it was the first company or the name changed and it's the active company, update the session
        if (data.isFirstCompany || (editingCompany && session?.user?.activeCompanyId === editingCompany.id)) {
          await update({
            activeCompanyId: data.id,
            companyName: data.name
          });
          setTimeout(() => {
            window.location.reload();
          }, 500);
        } else {
          fetchCompanies();
        }
      } else {
        alert(data.error || "Bir hata oluştu");
      }
    } catch (error) {
      console.error("Save error details:", error);
      alert(`Bağlantı hatası oluştu: ${error instanceof Error ? error.message : 'Bilinmeyen hata'}`);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="p-6 space-y-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Şirket Yönetimi</h1>
          <p className="text-slate-500 dark:text-slate-400">Kayıtlı şirketlerinizi yönetin ve yeni şirket ekleyin.</p>
        </div>
          <button
            onClick={() => {
              setEditingCompany(null);
              setFormData({
                name: "",
                companyCode: "",
                taxNumber: "",
                taxOffice: "",
                tradeRegistryNo: "",
                mersisNo: "",
                city: "",
                address: "",
                phone: "",
                email: "",
                web: "",
                stampUrl: "",
                signatureUrl: ""
              });
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl transition-all shadow-lg shadow-blue-500/25 font-medium"
          >
          <Plus size={20} />
          Yeni Şirket Ekle
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {loading ? (
          <div className="col-span-2 text-center py-12">Yükleniyor...</div>
        ) : companies.length === 0 ? (
          <div className="col-span-2 text-center py-12 bg-white dark:bg-slate-900 rounded-2xl border border-dashed border-slate-200 dark:border-slate-800 text-slate-500">
            Henüz bir şirket eklenmemiş.
          </div>
        ) : (
          companies.map((company) => (
            <div key={company.id} className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 hover:border-blue-500/30 transition-all group relative">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 dark:text-blue-400 overflow-hidden">
                    {company.stampUrl ? (
                      <img src={company.stampUrl} alt="Stamp" className="w-full h-full object-cover" />
                    ) : (
                      <Building2 size={24} />
                    )}
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-slate-900 dark:text-white leading-tight">{company.name}</h3>
                    <span className="text-xs font-medium text-slate-400">ID: {company.id.slice(-8)}</span>
                  </div>
                </div>
                <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={() => handleEdit(company)}
                    className="p-2 hover:bg-blue-50 dark:hover:bg-blue-900/30 text-blue-600 rounded-lg transition-colors"
                    title="Düzenle"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(company.id)}
                    className="p-2 hover:bg-red-50 dark:hover:bg-red-900/30 text-red-600 rounded-lg transition-colors"
                    title="Sil"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
              </div>
              
              <div className="grid grid-cols-1 gap-3 mt-4">
                <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                  <Hash size={16} className="shrink-0 text-slate-400" />
                  <span className="font-medium">{company.taxNumber}</span>
                  {company.taxOffice && (
                    <span className="px-1.5 py-0.5 bg-slate-100 dark:bg-slate-800 rounded text-[10px] uppercase font-bold">
                      {company.taxOffice}
                    </span>
                  )}
                </div>
                {company.city && (
                  <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                    <MapPin size={16} className="shrink-0 text-slate-400" />
                    <span>{company.city}</span>
                  </div>
                )}
                {company.address && (
                  <div className="flex items-center gap-3 text-sm text-slate-500 dark:text-slate-400">
                    <FileText size={16} className="shrink-0 text-slate-400" />
                    <span className="line-clamp-1">{company.address}</span>
                  </div>
                )}
              </div>
              
              {session?.user?.activeCompanyId === company.id && (
                <div className="absolute top-4 right-4 pointer-events-none">
                  <span className="text-[10px] font-black px-2 py-0.5 bg-green-500 text-white rounded-full uppercase tracking-wider shadow-sm">
                    Aktif
                  </span>
                </div>
              )}
            </div>
          ))
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-900 w-full max-w-lg rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                {editingCompany ? "Şirketi Düzenle" : "Yeni Şirket Ekle"}
              </h2>
              <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-500">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSave} className="p-6 space-y-4 max-h-[80vh] overflow-y-auto">
              {/* Stamp Photo Section */}
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Kaşe Fotosu (Mutabakat için)</label>
                <div className="flex items-center gap-4">
                  <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 border-2 border-dashed border-slate-200 dark:border-slate-700 overflow-hidden group relative">
                    {formData.stampUrl ? (
                      <>
                        <img src={formData.stampUrl} alt="Stamp preview" className="w-full h-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, stampUrl: "" })}
                          className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        >
                          <Trash2 size={20} />
                        </button>
                      </>
                    ) : (
                      <ImageIcon size={24} />
                    )}
                  </div>
                  <div className="flex-1">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={(e) => handleFileChange(e, "stampUrl")}
                    accept="image/*"
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl transition-all text-sm font-medium"
                  >
                    <Upload size={16} />
                    Kaşe Seç
                  </button>
                  <p className="text-[10px] text-slate-500 mt-2">Max 1MB. PNG veya JPG önerilir.</p>
                </div>
              </div>

              {/* İmza Görseli Yükleme */}
              <div className="space-y-4">
                <label className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <ImageIcon size={16} className="text-blue-500" />
                  İmza Görseli
                </label>
                <div className="flex items-center gap-6">
                  <div className="w-24 h-24 rounded-2xl bg-slate-50 dark:bg-slate-800 border-2 border-dashed border-slate-200 dark:border-slate-700 flex items-center justify-center overflow-hidden group relative">
                    {formData.signatureUrl ? (
                      <>
                        <img src={formData.signatureUrl} alt="Signature" className="w-full h-full object-contain p-2" />
                        <button
                          type="button"
                          onClick={() => setFormData({ ...formData, signatureUrl: "" })}
                          className="absolute inset-0 bg-black/50 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                        >
                          <Trash2 size={20} />
                        </button>
                      </>
                    ) : (
                      <ImageIcon size={24} />
                    )}
                  </div>
                  <div className="flex-1">
                    <input
                      type="file"
                      ref={signatureInputRef}
                      onChange={(e) => handleFileChange(e, "signatureUrl")}
                      accept="image/*"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => signatureInputRef.current?.click()}
                      className="flex items-center gap-2 px-4 py-2 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-300 rounded-xl transition-all text-sm font-medium"
                    >
                      <Upload size={16} />
                      İmza Seç
                    </button>
                    <p className="text-[10px] text-slate-500 mt-2">Max 1MB. Şeffaf PNG önerilir.</p>
                  </div>
                </div>
              </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Şirket Adı *</label>
                  <input
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="Şirket Tam Adı"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Firma Kodu</label>
                  <input
                    value={formData.companyCode}
                    onChange={(e) => setFormData({ ...formData, companyCode: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="Örn: FRM001"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Vergi No *</label>
                  <input
                    required
                    value={formData.taxNumber}
                    onChange={(e) => setFormData({ ...formData, taxNumber: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="Vergi Numarası"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Vergi Dairesi</label>
                  <input
                    value={formData.taxOffice}
                    onChange={(e) => setFormData({ ...formData, taxOffice: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="Vergi Dairesi"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Ticaret Sicil No</label>
                  <input
                    value={formData.tradeRegistryNo}
                    onChange={(e) => setFormData({ ...formData, tradeRegistryNo: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="Ticaret Sicil No"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">MERSİS No</label>
                  <input
                    value={formData.mersisNo}
                    onChange={(e) => setFormData({ ...formData, mersisNo: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="MERSİS No"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Telefon</label>
                  <input
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="Telefon"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">E-posta</label>
                  <input
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="E-posta"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Web Sitesi</label>
                  <input
                    value={formData.web}
                    onChange={(e) => setFormData({ ...formData, web: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="www.sirket.com"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Şehir</label>
                  <input
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="Şehir"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Adres</label>
                <textarea
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all min-h-[80px] resize-none"
                  placeholder="Tam Adres"
                />
              </div>

              {editingCompany && (
                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-6">
                  {/* Şubeler Section */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                        <Building2 size={16} className="text-blue-500" />
                        Şubeler
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingBranch(null);
                          setBranchFormData({ name: "", branchCode: "", address: "", city: "", personnelContractUrl: "", kepContractUrl: "" });
                          setIsBranchModalOpen(true);
                        }}
                        className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 transition-colors"
                      >
                        <Plus size={14} />
                        Şube Ekle
                      </button>
                    </div>

                    <div className="space-y-2">
                      {branches.length === 0 ? (
                        <p className="text-xs text-slate-500 italic">Henüz şube eklenmemiş.</p>
                      ) : (
                        branches.map((branch) => (
                          <div key={branch.id} className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-800 group">
                            <div>
                              <div className="flex items-center gap-2">
                                <p className="text-sm font-bold text-slate-900 dark:text-white">{branch.name}</p>
                                {branch.branchCode && (
                                  <span className="px-1.5 py-0.5 bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 rounded text-[10px] font-bold">
                                    {branch.branchCode}
                                  </span>
                                )}
                              </div>
                              <div className="flex items-center gap-2 mt-1">
                                {branch.city && <p className="text-[10px] text-slate-500">{branch.city}</p>}
                                {branch.personnelContractUrl && (
                                  <span className="flex items-center gap-0.5 text-[9px] font-bold text-orange-500 bg-orange-50 dark:bg-orange-900/20 px-1 rounded">
                                    <FileText size={8} /> SÖZLEŞME
                                  </span>
                                )}
                                {branch.kepContractUrl && (
                                  <span className="flex items-center gap-0.5 text-[9px] font-bold text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 px-1 rounded">
                                    <FileText size={8} /> KEP
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                              <button
                                type="button"
                                onClick={() => handleEditBranch(branch)}
                                className="p-1.5 hover:bg-blue-100 dark:hover:bg-blue-900/30 text-blue-600 rounded-lg transition-colors"
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteBranch(branch.id)}
                                className="p-1.5 hover:bg-red-100 dark:hover:bg-red-900/30 text-red-600 rounded-lg transition-colors"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>


                </div>
              )}

              <div className="pt-4 flex gap-3 sticky bottom-0 bg-white dark:bg-slate-900 pb-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isSaving}
                  className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all shadow-lg shadow-blue-500/25 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isSaving ? "Kaydediliyor..." : <><Save size={18} /> {editingCompany ? "Güncelle" : "Kaydet"}</>}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {isBranchModalOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={() => setIsBranchModalOpen(false)} />
          <div className="relative bg-white dark:bg-slate-900 w-full max-w-md rounded-3xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50/50 dark:bg-slate-800/50">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {editingBranch ? "Şubeyi Düzenle" : "Yeni Şube Ekle"}
              </h2>
              <button onClick={() => setIsBranchModalOpen(false)} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-500">
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleSaveBranch} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Şube Adı *</label>
                  <input
                    required
                    value={branchFormData.name}
                    onChange={(e) => setBranchFormData({ ...branchFormData, name: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="Şube Adı"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Şube Kodu</label>
                  <input
                    value={branchFormData.branchCode}
                    onChange={(e) => setBranchFormData({ ...branchFormData, branchCode: e.target.value })}
                    className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                    placeholder="Örn: SB01"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Şehir</label>
                <input
                  value={branchFormData.city}
                  onChange={(e) => setBranchFormData({ ...branchFormData, city: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all"
                  placeholder="Şehir"
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Adres</label>
                <textarea
                  value={branchFormData.address}
                  onChange={(e) => setBranchFormData({ ...branchFormData, address: e.target.value })}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:ring-2 focus:ring-blue-500/20 outline-none transition-all min-h-[80px] resize-none"
                  placeholder="Şube Adresi"
                />
              </div>

              <div className="space-y-4 pt-2">
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Personel Sözleşme Taslağı</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      ref={personnelContractRef}
                      onChange={(e) => handleContractFileChange(e, "personnelContractUrl")}
                      accept=".doc,.docx,.pdf"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => personnelContractRef.current?.click()}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl border-2 border-dashed transition-all text-sm font-medium ${
                        branchFormData.personnelContractUrl 
                          ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400" 
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-blue-400 hover:text-blue-500"
                      }`}
                    >
                      <Upload size={16} />
                      {branchFormData.personnelContractUrl ? "Dosya Seçildi" : "Word/PDF Yükle"}
                    </button>
                    {branchFormData.personnelContractUrl && (
                      <button
                        type="button"
                        onClick={() => setBranchFormData(prev => ({ ...prev, personnelContractUrl: "" }))}
                        className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">KEP Sözleşme Taslağı</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="file"
                      ref={kepContractRef}
                      onChange={(e) => handleContractFileChange(e, "kepContractUrl")}
                      accept=".doc,.docx,.pdf"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => kepContractRef.current?.click()}
                      className={`flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-xl border-2 border-dashed transition-all text-sm font-medium ${
                        branchFormData.kepContractUrl 
                          ? "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-700 dark:text-green-400" 
                          : "bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-500 hover:border-blue-400 hover:text-blue-500"
                      }`}
                    >
                      <Upload size={16} />
                      {branchFormData.kepContractUrl ? "Dosya Seçildi" : "Word/PDF Yükle"}
                    </button>
                    {branchFormData.kepContractUrl && (
                      <button
                        type="button"
                        onClick={() => setBranchFormData(prev => ({ ...prev, kepContractUrl: "" }))}
                        className="p-2 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/30 rounded-lg transition-colors"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="pt-4 flex gap-3">
                <button
                  type="button"
                  onClick={() => setIsBranchModalOpen(false)}
                  className="flex-1 px-4 py-2.5 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 font-semibold rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-all"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-xl transition-all shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2"
                >
                  <Save size={18} />
                  {editingBranch ? "Güncelle" : "Kaydet"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
