"use client";

import { useState, useEffect } from "react";
import { 
  Plus, 
  Trash2, 
  Save, 
  X, 
  Copy, 
  RefreshCcw, 
  FileText,
  Calendar,
  Clock,
  User,
  LayoutGrid,
  Database,
  Hash,
  Info,
  ChevronDown,
  Search,
  Book,
  BookOpen,
  Banknote,
  ArrowRightLeft,
  ArrowLeftRight
} from "lucide-react";
import ContactForm from "@/components/ContactForm";

interface Contact {
  id: string;
  name: string;
  type: string;
}

interface FinanceItem {
  id: string;
  accountType: string;
  accountId: string;
  accountName: string;
  amount: number;
  description: string;
}

interface FinanceFormProps {
  type: "Tahsilat" | "Tediye" | "Gelen Havale" | "Giden Havale" | "Alacak Dekontu" | "Borç Dekontu";
  onClose: () => void;
}

export default function FinanceForm({ type, onClose }: FinanceFormProps) {
  const [items, setItems] = useState<FinanceItem[]>([
    { id: "1", accountType: "Kasa", accountId: "", accountName: "", amount: 0, description: "" }
  ]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [contactSearch, setContactSearch] = useState("");
  const [showContactList, setShowContactList] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [contactFormInitialData, setContactFormInitialData] = useState<any>({});

  const fetchData = async () => {
    try {
      const contactsRes = await fetch("/api/contacts");
      if (!contactsRes.ok) {
        throw new Error(`Contacts API error: ${contactsRes.status}`);
      }
      const contactsData = await contactsRes.json();
      setContacts(Array.isArray(contactsData) ? contactsData : []);
    } catch (error) {
      console.error("Data fetching error:", error);
      setContacts([]);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const isInflow = ["Tahsilat", "Gelen Havale", "Alacak Dekontu"].includes(type);
  
  const filteredContacts = contacts.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(contactSearch.toLowerCase());
    return matchesSearch;
  });

  const handleF2Key = (e: React.KeyboardEvent) => {
    if (e.key === "F2") {
      e.preventDefault();
      setContactFormInitialData({ type: isInflow ? "Müşteri" : "Tedarikçi" });
      setIsContactModalOpen(true);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#f0f2f5] dark:bg-slate-950 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
      {/* Header Breadcrumb */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-bold text-slate-600">Finans</span>
          <span className="text-slate-400 font-bold">{">"}</span>
          <span className="font-bold text-indigo-700">{type}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-red-600">
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar bg-[#f8f9fa]">
        <div className="p-4 space-y-4">
          {/* Section: Belge Bilgileri */}
          <div className="space-y-3">
            <h3 className="text-sm font-bold text-orange-600">Belge Bilgileri</h3>
            <div className="grid grid-cols-12 gap-x-4 gap-y-2">
              <div className="col-span-12 lg:col-span-2">
                <InputGroup label="Belge Seri" type="select" options={["MKB", "HV", "DK"]} hasPlus />
              </div>
              <div className="col-span-12 lg:col-span-2">
                <InputGroup label="No" value="1001" />
              </div>
              <div className="col-span-12 lg:col-span-2">
                <InputGroup label="Tarih" type="date" value="30/01/2026" />
              </div>
              <div className="col-span-12 lg:col-span-6">
                <InputGroup label="Açıklama" />
              </div>
            </div>
          </div>

          {/* Section: Cari Bilgileri */}
          <div className="space-y-3 pt-2 border-t border-slate-200">
            <h3 className="text-sm font-bold text-orange-600">Cari Bilgileri</h3>
            <div className="grid grid-cols-12 gap-x-12 gap-y-2">
              <div className="col-span-12 lg:col-span-6 space-y-2">
                <div className="grid grid-cols-12 items-center gap-2 relative">
                  <label className="col-span-4 text-[11px] font-bold text-red-800 uppercase">Cari Kodu</label>
                  <div className="col-span-8 relative">
                    <div className="flex gap-1">
                      <input 
                        type="text"
                        value={selectedContact ? selectedContact.name : contactSearch}
                        onChange={(e) => {
                          setContactSearch(e.target.value);
                          setSelectedContact(null);
                          setShowContactList(true);
                        }}
                        onFocus={() => setShowContactList(true)}
                        onKeyDown={handleF2Key}
                        className="flex-1 px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none font-bold"
                        placeholder="Cari ara... (F2: Yeni)"
                      />
                      <button className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600"><LayoutGrid size={12} /></button>
                      <button className="p-1 bg-red-50 border border-slate-300 rounded text-red-600"><X size={12} /></button>
                      <button className="p-1 bg-orange-50 border border-slate-300 rounded text-orange-600"><Database size={12} /></button>
                    </div>
                    {showContactList && filteredContacts.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-300 rounded shadow-xl z-[60] max-h-40 overflow-auto">
                        {filteredContacts.map(c => (
                          <button
                            key={c.id}
                            onClick={() => {
                              setSelectedContact(c);
                              setContactSearch(c.name);
                              setShowContactList(false);
                            }}
                            className="w-full text-left px-2 py-1.5 text-[11px] hover:bg-slate-100 transition-colors border-b last:border-0"
                          >
                            <div className="font-bold text-slate-900">{c.name}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <InputGroup label="Ödeme Türü" type="select" options={["Kasa", "Banka", "Kredi Kartı"]} />
                <InputGroup label="Döviz Cinsi" value="TRY" />
              </div>
              <div className="col-span-12 lg:col-span-6 space-y-2">
                <InputGroup label="Tutar" value="0,00" hasIcons />
                <InputGroup label="İşlem Personeli" hasPlus hasSearch hasX />
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 pt-4 border-t border-slate-200">
            <button className="flex items-center gap-2 px-4 py-1.5 text-xs font-bold text-white bg-green-600 rounded hover:bg-green-700 transition-colors">
              <Save size={14} />
              Kaydet (F2)
            </button>
            <button className="flex items-center gap-2 px-4 py-1.5 text-xs font-bold text-white bg-blue-600 rounded hover:bg-blue-700 transition-colors">
              <Copy size={14} />
              Kopyala
            </button>
            <button onClick={onClose} className="flex items-center gap-2 px-4 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-300 rounded hover:bg-slate-50 transition-colors ml-auto">
              <X size={14} />
              Kapat (Esc)
            </button>
          </div>
        </div>
      </div>

      {isContactModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden">
            <ContactForm 
              onClose={() => setIsContactModalOpen(false)} 
              onSuccess={() => {
                setIsContactModalOpen(false);
                fetchData();
              }}
              initialData={contactFormInitialData}
            />
          </div>
        </div>
      )}
    </div>
  );
}

function InputGroup({ label, value, type = "text", options, hasPlus, hasSearch, hasX, hasIcons, onChange }: any) {
  return (
    <div className="grid grid-cols-12 items-center gap-2">
      <label className="col-span-4 text-[11px] font-bold text-red-800 uppercase truncate">{label}</label>
      <div className="col-span-8 flex gap-1">
        {type === "select" ? (
          <select 
            value={value} 
            onChange={onChange}
            className="flex-1 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6"
          >
            {options?.map((opt: string) => <option key={opt}>{opt}</option>)}
          </select>
        ) : type === "date" ? (
          <div className="flex-1 relative">
            <input 
              type="text" 
              value={value} 
              className="w-full px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" 
            />
            <Calendar className="absolute right-1 top-1 text-blue-400" size={12} />
          </div>
        ) : (
          <input 
            type="text" 
            value={value} 
            className="flex-1 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" 
          />
        )}
        {hasPlus && <button className="p-1 bg-green-50 border border-slate-300 rounded text-green-600"><Plus size={12} /></button>}
        {hasSearch && <button className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600"><Search size={12} /></button>}
        {hasX && <button className="p-1 bg-red-50 border border-slate-300 rounded text-red-600"><X size={12} /></button>}
        {hasIcons && (
          <>
            <button className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600"><LayoutGrid size={12} /></button>
            <button className="p-1 bg-red-50 border border-slate-300 rounded text-red-600"><X size={12} /></button>
          </>
        )}
      </div>
    </div>
  );
}
