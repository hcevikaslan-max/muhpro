"use client";

import { useState, useEffect, useCallback } from "react";
import { 
  Plus, 
  Search, 
  FileText, 
  Download, 
  MoreHorizontal, 
  Edit2, 
  Trash2, 
  Mail, 
  Phone, 
  MapPin, 
  Building2,
  X,
  Upload,
  User,
  Filter,
  CreditCard,
  Settings2,
  Notebook
} from "lucide-react";
import { toast } from "react-hot-toast";
import * as XLSX from "xlsx";
import { cn } from "@/lib/utils";

import ContactForm from "@/components/ContactForm";

interface Contact {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  taxNumber: string | null;
  taxOffice: string | null;
  city: string | null;
  district: string | null;
  address: string | null;
  type: string;
  contactPerson: string | null;
  paymentTerm: number | null;
  riskLimit: number | null;
  defaultKdv: number | null;
  notes: string | null;
  createdAt: string;
}

export default function ContactsPage() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState<string>("Tümü");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isStatementModalOpen, setIsStatementModalOpen] = useState(false);
  const [selectedContactForStatement, setSelectedContactForStatement] = useState<Contact | null>(null);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const [activeTab, setActiveTab] = useState<"general" | "financial">("general");
  
  const [formData, setFormData] = useState<Partial<Contact>>({
    name: "",
    email: "",
    phone: "",
    taxNumber: "",
    taxOffice: "",
    city: "",
    district: "",
    address: "",
    type: "Müşteri",
    contactPerson: "",
    paymentTerm: 0,
    riskLimit: 0,
    defaultKdv: 20,
    notes: ""
  });

  const fetchContacts = useCallback(async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/contacts");
      if (res.ok) {
        const data = await res.json();
        setContacts(data);
      }
    } catch (error) {
      console.error("Fetch error:", error);
      toast.error("Rehber yüklenirken bir hata oluştu");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      // Phone number formatting
      let formattedPhone = formData.phone || "";
      if (formattedPhone) {
        const cleaned = formattedPhone.replace(/\D/g, "");
        if (cleaned.length === 10 && cleaned.startsWith("5")) {
          formattedPhone = "0" + cleaned;
        } else {
          formattedPhone = cleaned;
        }
      }

      const url = editingContact ? `/api/contacts/${editingContact.id}` : "/api/contacts";
      const method = editingContact ? "PUT" : "POST";
      
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          phone: formattedPhone
        }),
      });

      if (res.ok) {
        toast.success(editingContact ? "Kayıt güncellendi" : "Yeni kayıt eklendi");
        setIsModalOpen(false);
        setEditingContact(null);
        resetForm();
        fetchContacts();
      } else {
        const data = await res.json();
        toast.error(data.error || "Bir hata oluştu");
      }
    } catch (error) {
      toast.error("Sunucu hatası");
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      email: "",
      phone: "",
      taxNumber: "",
      taxOffice: "",
      city: "",
      district: "",
      address: "",
      type: "Müşteri",
      contactPerson: "",
      paymentTerm: 0,
      riskLimit: 0,
      defaultKdv: 20,
      notes: ""
    });
    setActiveTab("general");
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Bu kaydı silmek istediğinize emin misiniz?")) return;
    
    try {
      const res = await fetch(`/api/contacts/${id}`, { method: "DELETE" });
      if (res.ok) {
        toast.success("Kayıt silindi");
        fetchContacts();
      } else {
        toast.error("Silme işlemi başarısız");
      }
    } catch (error) {
      toast.error("Sunucu hatası");
    }
  };

  const handleEdit = (contact: Contact) => {
    setEditingContact(contact);
    setFormData({
      ...contact,
      riskLimit: contact.riskLimit ? Number(contact.riskLimit) : 0,
    });
    setIsModalOpen(true);
  };

  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (evt) => {
      try {
        const bstr = evt.target?.result;
        const wb = XLSX.read(bstr, { type: "binary" });
        const wsname = wb.SheetNames[0];
        const ws = wb.Sheets[wsname];
        const data = XLSX.utils.sheet_to_json(ws);

        const res = await fetch("/api/contacts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contacts: data }),
        });

        if (res.ok) {
          toast.success(`${data.length} adet kayıt eklendi`);
          setIsImportModalOpen(false);
          fetchContacts();
        } else {
          const errorData = await res.json();
          toast.error(errorData.error || "İçe aktarma başarısız");
        }
      } catch (error) {
        toast.error("Excel okuma hatası");
      }
    };
    reader.readAsBinaryString(file);
  };

  const fetchContactStatement = async (id: string) => {
    try {
      const res = await fetch(`/api/contacts/${id}`);
      if (res.ok) {
        const data = await res.json();
        return data;
      }
    } catch (error) {
      console.error("Statement fetch error:", error);
    }
    return null;
  };

  const [statementData, setStatementData] = useState<any>(null);
  const [statementLoading, setStatementLoading] = useState(false);
  const [dateRange, setDateRange] = useState({
    start: new Date(new Date().getFullYear(), 0, 1).toISOString().split('T')[0],
    end: new Date().toISOString().split('T')[0]
  });

  useEffect(() => {
    if (isStatementModalOpen && selectedContactForStatement) {
      setStatementLoading(true);
      fetchContactStatement(selectedContactForStatement.id).then(data => {
        setStatementData(data);
        setStatementLoading(false);
      });
    } else {
      setStatementData(null);
    }
  }, [isStatementModalOpen, selectedContactForStatement]);

  const handleExport = () => {
    const ws = XLSX.utils.json_to_sheet(contacts);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Rehber");
    XLSX.writeFile(wb, "rehber_disa_aktarim.xlsx");
  };

  const handleDownloadTemplate = () => {
    const templateData = [
      {
        "Cari Adı": "Örnek Ltd. Şti.",
        "Vergi No": "1234567890",
        "Vergi Dairesi": "Beşiktaş",
        "Eposta": "info@ornek.com",
        "Telefon": "05555555555",
        "İl": "İstanbul",
        "İlçe": "Beşiktaş",
        "Adres": "Örnek Mah. Örnek Sok. No:1",
        "Tip": "Müşteri", // Müşteri, Tedarikçi, Diğer
        "İlgili Kişi": "Ahmet Yılmaz",
        "Vade": 30,
        "Risk Limiti": 50000,
        "KDV": 20,
        "Notlar": "Önemli müşteri"
      }
    ];
    const ws = XLSX.utils.json_to_sheet(templateData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Rehber Şablonu");
    XLSX.writeFile(wb, "rehber_yukleme_sablonu.xlsx");
  };

  const filteredContacts = contacts.filter(c => {
    const search = searchTerm.toLocaleLowerCase("tr-TR").trim();
    if (!search) return filterType === "Tümü" || c.type === filterType;

    const matchesSearch = 
      c.name.toLocaleLowerCase("tr-TR").includes(search) ||
      (c.taxNumber || "").includes(search) ||
      (c.email || "").toLocaleLowerCase("tr-TR").includes(search);
    
    const matchesType = filterType === "Tümü" || c.type === filterType;
    
    return matchesSearch && matchesType;
  });

  const handleDeleteAll = async () => {
    if (contacts.length === 0) {
        toast.error("Silinecek kayıt yok");
        return;
    }

    if (!confirm("DİKKAT: Tüm rehber kayıtları silinecek! Bu işlem geri alınamaz.\n\nDevam etmek istiyor musunuz?")) {
        return;
    }
    
    if (!confirm("Gerçekten tüm kayıtları silmek istediğinize emin misiniz?")) {
        return;
    }

    try {
      const res = await fetch("/api/contacts", { method: "DELETE" });
      if (res.ok) {
        const data = await res.json();
        toast.success(`Tüm kayıtlar silindi (${data.count} kayıt)`);
        fetchContacts();
      } else {
        const data = await res.json();
        toast.error(data.error || "Silme işlemi başarısız");
      }
    } catch (error) {
      toast.error("Sunucu hatası");
    }
  };

  const formatCurrency = (val: number | null) => {
    if (val === null) return "-";
    return new Intl.NumberFormat("tr-TR", {
      style: "currency",
      currency: "TRY",
    }).format(val);
  };

  return (
    <div className="flex flex-col gap-6 p-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Rehber</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Müşteri, tedarikçi ve diğer kontaklarınızı yönetin.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handleDeleteAll}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-600 bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors"
          >
            <Trash2 size={16} />
            Tümünü Sil
          </button>
          <button
            onClick={() => setIsImportModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Upload size={16} />
            İçe Aktar
          </button>
          <button
            onClick={handleDownloadTemplate}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <FileText size={16} />
            Şablon İndir
          </button>
          <button
            onClick={handleExport}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            <Download size={16} />
            Dışa Aktar
          </button>
          <button
            onClick={() => {
              setEditingContact(null);
              resetForm();
              setIsModalOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus size={16} />
            Yeni Kayıt
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-4">
        {/* Tabs */}
        <div className="flex p-1 bg-slate-100 dark:bg-slate-800 rounded-xl w-fit overflow-x-auto">
          {["Tümü", "Müşteri", "Tedarikçi", "Stok", "Demirbaş", "Hizmet", "Depo", "Kasa", "Banka", "Gelir", "Gider", "Çek/Senet", "Diğer"].map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={cn(
                "px-4 py-2 text-sm font-medium rounded-lg transition-all whitespace-nowrap",
                filterType === type
                  ? "bg-white dark:bg-slate-900 text-blue-600 shadow-sm"
                  : "text-slate-500 hover:text-slate-700 dark:hover:text-slate-300"
              )}
            >
              {type === "Tümü" ? "Tümü" : 
               type === "Müşteri" ? "Müşteriler" : 
               type === "Tedarikçi" ? "Tedarikçiler" : 
               type === "Çek/Senet" ? "Çek/Senet Kartları" :
               type === "Demirbaş" ? "Demirbaş Kartları" :
               `${type} Kartları`}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="md:col-span-3 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
            <input
              type="text"
              placeholder="İsim, vergi no veya e-posta ile ara..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 outline-none focus:ring-2 focus:ring-blue-500/20 transition-all"
            />
          </div>
          <div className="flex items-center justify-end px-2 text-xs font-medium text-slate-500">
            {filteredContacts.length} kayıt listeleniyor
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Ünvan / İsim</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Tür / Vade</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Vergi Bilgileri</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">İletişim</th>
                <th className="px-6 py-4 text-xs font-semibold uppercase tracking-wider text-slate-500">Risk Limiti</th>
                <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-500">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">Yükleniyor...</td>
                </tr>
              ) : filteredContacts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-slate-500">Kayıt bulunamadı.</td>
                </tr>
              ) : (
                filteredContacts.map((contact) => (
                  <tr key={contact.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 dark:bg-blue-900/30 flex items-center justify-center text-blue-600 font-bold shrink-0">
                          {contact.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="flex flex-col">
                          <span className="font-semibold text-slate-900 dark:text-white line-clamp-1">{contact.name}</span>
                          <span className="text-xs text-slate-500">{contact.contactPerson || "İlgili kişi yok"}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        <span className={cn(
                          "px-2.5 py-1 rounded-full text-[10px] font-bold uppercase w-fit",
                          contact.type === "Müşteri" ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400" :
                          contact.type === "Tedarikçi" ? "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400" :
                          contact.type === "Stok" ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
                          contact.type === "Demirbaş" ? "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-400" :
                          contact.type === "Hizmet" ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-400" :
                          contact.type === "Depo" ? "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400" :
                          contact.type === "Kasa" ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" :
                          contact.type === "Banka" ? "bg-sky-100 text-sky-700 dark:bg-sky-900/30 dark:text-sky-400" :
                          contact.type === "Gelir" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
                          contact.type === "Gider" ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400" :
                          contact.type === "Çek/Senet" ? "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400" :
                          "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400"
                        )}>
                          {contact.type === "Çek/Senet" ? "Çek/Senet" : 
                           ["Kasa", "Banka", "Gelir", "Gider", "Stok", "Hizmet", "Depo"].includes(contact.type) ? `${contact.type} Kartı` : 
                           contact.type}
                        </span>
                        <span className="text-xs text-slate-500">Vade: {contact.paymentTerm || 0} Gün</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col text-sm">
                        <span className="text-slate-900 dark:text-slate-300 font-medium">{contact.taxNumber || "-"}</span>
                        <span className="text-xs text-slate-500">{contact.taxOffice || "-"}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col gap-1">
                        {contact.email && (
                          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                            <Mail size={12} className="shrink-0" />
                            <span className="line-clamp-1">{contact.email}</span>
                          </div>
                        )}
                        {contact.phone && (
                          <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                            <Phone size={12} className="shrink-0" />
                            <span>{contact.phone}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-300">
                        {formatCurrency(contact.riskLimit ? Number(contact.riskLimit) : 0)}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => handleEdit(contact)}
                          className="p-2 rounded-lg hover:bg-blue-50 dark:hover:bg-blue-900/20 text-blue-600 transition-colors"
                          title="Düzenle / Ayarlar"
                        >
                          <Settings2 size={16} />
                        </button>
                        <button 
                          onClick={() => {
                            // Open Statement Modal
                            setSelectedContactForStatement(contact);
                            setIsStatementModalOpen(true);
                          }}
                          className="p-2 rounded-lg hover:bg-emerald-50 dark:hover:bg-emerald-900/20 text-emerald-600 transition-colors"
                          title="Ekstre Al"
                        >
                          <FileText size={16} />
                        </button>
                        <button 
                          onClick={() => handleDelete(contact.id)}
                          className="p-2 rounded-lg hover:bg-red-50 dark:hover:bg-red-900/20 text-red-600 transition-colors"
                          title="Sil"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create/Edit Modal (Cari Ayarları) */}
      {isModalOpen && (
        <ContactForm 
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => fetchContacts()}
          editingContact={editingContact}
          initialData={formData}
        />
      )}

      {/* Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-xl font-bold text-slate-900 dark:text-white">Excel'den İçe Aktar</h2>
              <button 
                onClick={() => setIsImportModalOpen(false)}
                className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-8 border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center justify-center gap-4 text-center">
                <div className="p-3 rounded-full bg-blue-50 dark:bg-blue-900/30 text-blue-600">
                  <Upload size={32} />
                </div>
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">Excel dosyasını seçin</p>
                  <p className="text-xs text-slate-500 mt-1">.xlsx veya .xls formatında</p>
                </div>
                <input
                  type="file"
                  accept=".xlsx, .xls"
                  onChange={handleImport}
                  className="hidden"
                  id="excel-upload"
                />
                <label
                  htmlFor="excel-upload"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 cursor-pointer transition-colors"
                >
                  Dosya Seç
                </label>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Örnek Sütun Başlıkları</p>
                  <button
                    onClick={handleDownloadTemplate}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline flex items-center gap-1"
                  >
                    <Download size={12} />
                    Şablon İndir
                  </button>
                </div>
                <div className="flex flex-wrap gap-2">
                  {["Cari Adı", "Vergi No", "Eposta", "Telefon", "İl", "Tip"].map(h => (
                    <span key={h} className="px-2 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-[10px] rounded border border-slate-200 dark:border-slate-700">
                      {h}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Ekstre Modalı */}
      {isStatementModalOpen && selectedContactForStatement && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-5xl h-[80vh] shadow-2xl overflow-hidden flex flex-col animate-in fade-in zoom-in duration-200">
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-slate-200 dark:border-slate-800">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600">
                  <FileText size={24} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-slate-900 dark:text-white">Cari Ekstre</h2>
                  <p className="text-xs text-slate-500">{selectedContactForStatement.name}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => {
                    // Export to Excel for this contact's statement
                    if (statementData?.transactions) {
                      const ws = XLSX.utils.json_to_sheet(statementData.transactions);
                      const wb = XLSX.utils.book_new();
                      XLSX.utils.book_append_sheet(wb, ws, "Ekstre");
                      XLSX.writeFile(wb, `${selectedContactForStatement.name}_ekstre.xlsx`);
                    }
                  }}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-slate-700 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg hover:bg-slate-50 transition-colors"
                >
                  <Download size={14} />
                  Excel
                </button>
                <button 
                  onClick={() => setIsStatementModalOpen(false)}
                  className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Filters */}
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-4">
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Başlangıç:</label>
                <input 
                  type="date" 
                  value={dateRange.start}
                  onChange={(e) => setDateRange({...dateRange, start: e.target.value})}
                  className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 outline-none"
                />
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs font-bold text-slate-500 uppercase">Bitiş:</label>
                <input 
                  type="date" 
                  value={dateRange.end}
                  onChange={(e) => setDateRange({...dateRange, end: e.target.value})}
                  className="text-sm px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 outline-none"
                />
              </div>
              <div className="flex-1"></div>
              <div className="flex items-center gap-4 text-sm">
                <div className="flex flex-col items-end">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Toplam Borç</span>
                  <span className="font-bold text-red-600">
                    {formatCurrency(statementData?.transactions?.filter((t: any) => t.amount > 0).reduce((acc: number, t: any) => acc + Number(t.amount), 0) || 0)}
                  </span>
                </div>
                <div className="flex flex-col items-end">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Toplam Alacak</span>
                  <span className="font-bold text-emerald-600">
                    {formatCurrency(Math.abs(statementData?.transactions?.filter((t: any) => t.amount < 0).reduce((acc: number, t: any) => acc + Number(t.amount), 0) || 0))}
                  </span>
                </div>
                <div className="flex flex-col items-end border-l border-slate-200 dark:border-slate-700 pl-4">
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Bakiye</span>
                  <span className={cn(
                    "font-bold",
                    (statementData?.transactions?.reduce((acc: number, t: any) => acc + Number(t.amount), 0) || 0) > 0 ? "text-red-600" : "text-emerald-600"
                  )}>
                    {formatCurrency(statementData?.transactions?.reduce((acc: number, t: any) => acc + Number(t.amount), 0) || 0)}
                  </span>
                </div>
              </div>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-auto p-0">
              {statementLoading ? (
                <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-500">
                  <div className="w-8 h-8 border-4 border-blue-600/20 border-t-blue-600 rounded-full animate-spin"></div>
                  <span className="text-sm font-medium">Ekstre hazırlanıyor...</span>
                </div>
              ) : (
                <table className="w-full text-left border-collapse min-w-[800px]">
                  <thead className="sticky top-0 z-10 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shadow-sm">
                    <tr className="bg-slate-50/50 dark:bg-slate-800/50">
                      <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Tarih</th>
                      <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">İşlem Türü</th>
                      <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500">Açıklama</th>
                      <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 text-right">Borç</th>
                      <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 text-right">Alacak</th>
                      <th className="px-6 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 text-right">Bakiye</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {statementData?.transactions?.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="px-6 py-12 text-center text-slate-500">Bu dönemde işlem bulunamadı.</td>
                      </tr>
                    ) : (
                      (() => {
                        let runningBalance = 0;
                        return statementData?.transactions?.map((t: any) => {
                          const amount = Number(t.amount);
                          runningBalance += amount;
                          return (
                            <tr key={t.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/30 transition-colors">
                              <td className="px-6 py-4 text-sm text-slate-600 dark:text-slate-400">
                                {new Date(t.date).toLocaleDateString('tr-TR')}
                              </td>
                              <td className="px-6 py-4">
                                <span className={cn(
                                  "px-2 py-0.5 rounded text-[10px] font-bold uppercase",
                                  t.type.includes("Fatura") ? "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400" :
                                  t.type.includes("Ödeme") ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" :
                                  "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-400"
                                )}>
                                  {t.type}
                                </span>
                              </td>
                              <td className="px-6 py-4 text-sm text-slate-900 dark:text-slate-300">
                                {t.description || "-"}
                              </td>
                              <td className="px-6 py-4 text-sm font-medium text-right text-red-600">
                                {amount > 0 ? formatCurrency(amount) : "-"}
                              </td>
                              <td className="px-6 py-4 text-sm font-medium text-right text-emerald-600">
                                {amount < 0 ? formatCurrency(Math.abs(amount)) : "-"}
                              </td>
                              <td className={cn(
                                "px-6 py-4 text-sm font-bold text-right",
                                runningBalance > 0 ? "text-red-600" : "text-emerald-600"
                              )}>
                                {formatCurrency(runningBalance)}
                              </td>
                            </tr>
                          );
                        });
                      })()
                    )}
                  </tbody>
                </table>
              )}
            </div>
            
            <div className="p-4 bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <p className="text-xs text-slate-500">
                * Borç bakiyesi carinin size borçlu olduğunu, alacak bakiyesi sizin cariye borçlu olduğunuzu gösterir.
              </p>
              <button
                onClick={() => window.print()}
                className="flex items-center gap-2 px-6 py-2 text-sm font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-lg transition-all"
              >
                <FileText size={16} />
                Yazdır / PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
