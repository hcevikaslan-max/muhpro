"use client";

import { useState, useEffect } from "react";
import { 
  Plus, 
  Trash2, 
  Save, 
  X, 
  Copy, 
  Hash,
  Search,
  ArrowRightLeft,
  Calendar,
  DollarSign,
  Wallet,
  Building2,
  CreditCard
} from "lucide-react";
import ContactForm from "@/components/ContactForm";
import { toast } from "react-hot-toast";

interface Contact {
  id: string;
  name: string;
  type: string;
}

interface ReceiptItem {
  id: string;
  accountType: "Kasa" | "Banka" | "Kredi Kartı";
  accountId: string;
  accountName: string;
  amount: number;
  description: string;
}

interface ReceiptFormProps {
  type: "Tahsilat" | "Tediye";
  onClose: () => void;
}

export default function ReceiptForm({ type, onClose }: ReceiptFormProps) {
  const [items, setItems] = useState<ReceiptItem[]>([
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

  const filteredContacts = contacts.filter(c => 
    c.name.toLowerCase().includes(contactSearch.toLowerCase())
  );

  const handleF2Key = (e: React.KeyboardEvent) => {
    if (e.key === "F2") {
      e.preventDefault();
      setContactFormInitialData({ type: type === "Tahsilat" ? "Müşteri" : "Tedarikçi" });
      setIsContactModalOpen(true);
    }
  };

  const addItem = () => {
    setItems([...items, { id: Math.random().toString(), accountType: "Kasa", accountId: "", accountName: "", amount: 0, description: "" }]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const totalAmount = items.reduce((sum, item) => sum + item.amount, 0);

  return (
    <div className="flex flex-col h-full bg-slate-50 dark:bg-slate-950 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
      {/* Header */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
            type === "Tahsilat" ? "bg-green-600/10 text-green-600" : "bg-red-600/10 text-red-600"
          }`}>
            <ArrowRightLeft size={24} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">{type} Makbuzu</h2>
            <p className="text-xs text-slate-500">Para {type === "Tahsilat" ? "girişini" : "çıkışını"} kaydedin</p>
          </div>
        </div>
        <button onClick={onClose} className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200">
          <X size={20} />
        </button>
      </div>

      <div className="flex-1 overflow-auto p-6 custom-scrollbar">
        <div className="grid grid-cols-12 gap-6">
          {/* Left - Receipt Info */}
          <div className="col-span-12 lg:col-span-4 space-y-4">
            <div className="bg-white dark:bg-slate-900 p-5 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-4">
              <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Makbuz Bilgileri</h3>
              
              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Cari Hesap</label>
                  <div className="relative">
                    <div className="flex items-center gap-2 p-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg">
                      <Search size={14} className="text-slate-400" />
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
                        placeholder="Cari ara... (F2: Yeni)"
                        className="flex-1 text-sm bg-transparent border-none outline-none focus:ring-0 p-0"
                      />
                    </div>
                    {showContactList && filteredContacts.length > 0 && (
                      <div className="absolute left-0 right-0 top-full mt-1 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl z-50 max-h-60 overflow-auto">
                        {filteredContacts.map(c => (
                          <button
                            key={c.id}
                            onClick={() => {
                              setSelectedContact(c);
                              setContactSearch(c.name);
                              setShowContactList(false);
                            }}
                            className="w-full text-left px-4 py-2 text-xs hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                          >
                            <div className="font-bold text-slate-900 dark:text-white">{c.name}</div>
                            <div className="text-[10px] text-slate-500">{c.type}</div>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 uppercase">Tarih</label>
                    <input type="date" className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm outline-none" defaultValue={new Date().toISOString().split('T')[0]} />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] font-bold text-slate-500 uppercase">Makbuz No</label>
                    <input type="text" className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm outline-none" placeholder="MKB2026001" />
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="text-[11px] font-bold text-slate-500 uppercase">Açıklama</label>
                  <textarea className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg text-sm outline-none resize-none h-20" placeholder="Genel açıklama..."></textarea>
                </div>
              </div>
            </div>
          </div>

          {/* Right - Payment Details */}
          <div className="col-span-12 lg:col-span-8 space-y-4">
            <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    <th className="px-4 py-3 text-[11px] font-bold uppercase w-40">Ödeme Türü</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase">Hesap</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase w-32 text-right">Tutar</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase">Açıklama</th>
                    <th className="px-4 py-3 text-[11px] font-bold uppercase w-12"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map((item, index) => (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                      <td className="px-4 py-2">
                        <select 
                          value={item.accountType}
                          onChange={(e) => {
                            const newItems = [...items];
                            newItems[index].accountType = e.target.value as any;
                            setItems(newItems);
                          }}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none"
                        >
                          <option value="Kasa">Kasa</option>
                          <option value="Banka">Banka</option>
                          <option value="Kredi Kartı">Kredi Kartı</option>
                        </select>
                      </td>
                      <td className="px-4 py-2">
                        <div className="flex items-center gap-2">
                          <div className="p-1.5 bg-slate-100 dark:bg-slate-800 rounded">
                            {item.accountType === "Kasa" && <Wallet size={14} className="text-orange-600" />}
                            {item.accountType === "Banka" && <Building2 size={14} className="text-blue-600" />}
                            {item.accountType === "Kredi Kartı" && <CreditCard size={14} className="text-purple-600" />}
                          </div>
                          <input 
                            type="text" 
                            className="flex-1 px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none"
                            placeholder={`${item.accountType} seçin...`}
                          />
                        </div>
                      </td>
                      <td className="px-4 py-2 text-right">
                        <input 
                          type="number"
                          value={item.amount}
                          onChange={(e) => {
                            const newItems = [...items];
                            newItems[index].amount = parseFloat(e.target.value) || 0;
                            setItems(newItems);
                          }}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none text-right font-bold"
                        />
                      </td>
                      <td className="px-4 py-2">
                        <input 
                          type="text"
                          value={item.description}
                          onChange={(e) => {
                            const newItems = [...items];
                            newItems[index].description = e.target.value;
                            setItems(newItems);
                          }}
                          className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded text-xs outline-none"
                          placeholder="Açıklama..."
                        />
                      </td>
                      <td className="px-4 py-2 text-center">
                        <button onClick={() => removeItem(item.id)} className="text-slate-400 hover:text-red-600 transition-colors">
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="p-4 bg-slate-50 dark:bg-slate-800/50 flex justify-between items-center">
                <button 
                  onClick={addItem}
                  className="flex items-center gap-2 px-3 py-1.5 text-xs font-bold text-blue-600 bg-blue-50 dark:bg-blue-900/20 rounded-lg hover:bg-blue-100 transition-colors"
                >
                  <Plus size={14} /> Satır Ekle
                </button>
                <div className="flex items-center gap-4">
                  <span className="text-xs font-bold text-slate-500 uppercase">Toplam Tutar:</span>
                  <span className="text-lg font-black text-slate-900 dark:text-white">{totalAmount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })} ₺</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3">
              <button onClick={onClose} className="px-6 py-2 text-sm font-bold text-slate-600 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl hover:bg-slate-50 transition-colors">
                Vazgeç
              </button>
              <button className="flex items-center gap-2 px-8 py-2 text-sm font-bold text-white bg-blue-600 rounded-xl hover:bg-blue-700 transition-colors shadow-lg shadow-blue-600/20">
                <Save size={18} />
                Kaydet
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isContactModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <ContactForm 
              onClose={() => setIsContactModalOpen(false)}
              onSuccess={() => fetchData()}
              initialData={contactFormInitialData}
            />
          </div>
        </div>
      )}
    </div>
  );
}
