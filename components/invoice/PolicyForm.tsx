"use client";

import { cn } from "@/lib/utils";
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
  Calculator
} from "lucide-react";
import ContactForm from "@/components/ContactForm";
import StockCardForm from "@/components/stock/StockCardForm";
import InstallmentModal from "./InstallmentModal";

interface Contact {
  id: string;
  name: string;
  type: string;
}

interface Stock {
  id: string;
  name: string;
  code: string;
}

interface PolicyItem {
  id: string;
  cardType: string;
  cardId: string;
  cardName: string;
  amount: number;
  description: string;
}

interface PolicyFormProps {
  onClose: () => void;
}

export default function PolicyForm({ onClose }: PolicyFormProps) {
  const [items, setItems] = useState<PolicyItem[]>([
    { id: "1", cardType: "Gider", cardId: "", cardName: "", amount: 0, description: "" }
  ]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [contactSearch, setContactSearch] = useState("");
  const [showContactList, setShowContactList] = useState(false);
  const [cardType, setCardType] = useState("Gider");
  const [cardSearch, setCardSearch] = useState("");
  const [showCardList, setShowCardList] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [isInstallmentModalOpen, setIsInstallmentModalOpen] = useState(false);
  const [contactFormInitialData, setContactFormInitialData] = useState<any>({});
  const [policeTuru, setPoliceTuru] = useState("Sigorta Poliçesi");

  const fetchData = async () => {
    try {
      const contactsRes = await fetch("/api/contacts");
      if (!contactsRes.ok) {
        throw new Error(`Contacts API error: ${contactsRes.status}`);
      }
      const contactsData = await contactsRes.json();
      setContacts(Array.isArray(contactsData) ? contactsData : []);

      const stocksRes = await fetch("/api/stocks");
      if (!stocksRes.ok) {
        throw new Error(`Stocks API error: ${stocksRes.status}`);
      }
      const stocksData = await stocksRes.json();
      setStocks(Array.isArray(stocksData) ? stocksData : []);
    } catch (error) {
      console.error("Data fetching error:", error);
      // Fallback to empty arrays on error
      setContacts([]);
      setStocks([]);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredContacts = contacts.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(contactSearch.toLowerCase());
    return matchesSearch && (c.type === "Tedarikçi" || c.type === "Diğer");
  });

  const filteredCards = cardType === "Stok" 
    ? stocks.filter(s => s.name.toLowerCase().includes(cardSearch.toLowerCase()) || s.code.toLowerCase().includes(cardSearch.toLowerCase()))
    : contacts.filter(c => c.type === cardType && c.name.toLowerCase().includes(cardSearch.toLowerCase()));

  const handleF2Key = (e: React.KeyboardEvent, type: "contact" | "card") => {
    if (e.key === "F2") {
      e.preventDefault();
      if (type === "contact") {
        setContactFormInitialData({ type: "Tedarikçi" });
        setIsContactModalOpen(true);
      } else {
        if (cardType === "Stok") {
          setIsStockModalOpen(true);
        } else {
          setContactFormInitialData({ type: cardType });
          setIsContactModalOpen(true);
        }
      }
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#f0f2f5] dark:bg-slate-950 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
      {/* Header Breadcrumb */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-bold text-slate-600">Poliçe</span>
          <span className="text-slate-400 font-bold">{">"}</span>
          <span className="font-bold text-indigo-700">Sigorta Poliçesi</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-red-600 transition-colors">
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar bg-[#f8f9fa]">
        <div className="p-4 space-y-4">
          {/* Table Area */}
          <div className="grid grid-cols-12 gap-4">
             {/* Left Column Summary */}
             <div className="col-span-12 lg:col-span-2 space-y-4">
                <div className="bg-white p-3 rounded border border-slate-200 shadow-sm space-y-2">
                  <h4 className="text-[11px] font-bold text-orange-600 uppercase border-b pb-1">Belge Bilgileri</h4>
                  <div className="space-y-1">
                    <SummaryRow label="Belge Seri" value="A-2227" />
                    <SummaryRow label="Tarih" value="30/01/2026" />
                    <SummaryRow label="Vade Tarihi" value="30/01/2026" />
                    <SummaryRow label="Takip No" value="" />
                    <SummaryRow label="Açıklama" value="" />
                  </div>
                  <h4 className="text-[11px] font-bold text-orange-600 uppercase border-b pb-1 pt-2">Hareket Bilgileri</h4>
                  <div className="space-y-1">
                    <SummaryRow label="Poliçe Türü" value={policeTuru.split(" ")[0]} />
                    <SummaryRow label="Cari Tipi" value="Tedarikçi" />
                    <SummaryRow label="Cari Kodu" value={selectedContact ? selectedContact.name : "Seçilmedi"} />
                    <SummaryRow label="Döviz Cinsi" value="TRY" />
                  </div>
                </div>
                <div className="flex gap-2">
                   <button className="p-2 bg-white border border-slate-200 rounded shadow-sm hover:bg-slate-50 transition-colors"><FileText size={18} className="text-slate-600" /></button>
                   <button className="p-2 bg-white border border-slate-200 rounded shadow-sm hover:bg-slate-50 transition-colors"><RefreshCcw size={18} className="text-blue-600" /></button>
                </div>
             </div>

             {/* Right Column Entry Form */}
             <div className="col-span-12 lg:col-span-10 space-y-4">
                <div className="bg-[#f8f9fa] p-4 rounded border border-slate-200 shadow-sm">
                  <div className="grid grid-cols-12 gap-x-8 gap-y-2">
                    {/* Row 1 */}
                    <div className="col-span-4">
                      <InputGroup label="Kart Türü" type="select" options={["Hizmet", "Gider"]} value={cardType} onChange={(e: any) => setCardType(e.target.value)} />
                    </div>
                    <div className="col-span-4">
                      <div className="grid grid-cols-12 items-center gap-2 relative">
                        <label className="col-span-4 text-[11px] font-bold text-red-800 uppercase">Kart</label>
                        <div className="col-span-8 relative">
                          <div className="flex gap-1">
                            <input 
                              type="text" 
                              value={cardSearch}
                              onChange={(e) => {
                                setCardSearch(e.target.value);
                                setShowCardList(true);
                              }}
                              onFocus={() => setShowCardList(true)}
                              onKeyDown={(e) => handleF2Key(e, "card")}
                              className="flex-1 px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none" 
                            />
                            <button className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600"><LayoutGrid size={12} /></button>
                            <button className="p-1 bg-red-50 border border-slate-300 rounded text-red-600"><X size={12} /></button>
                            <button className="p-1 bg-orange-50 border border-slate-300 rounded text-orange-600"><Database size={12} /></button>
                          </div>
                          {showCardList && filteredCards.length > 0 && (
                            <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-300 rounded shadow-xl z-[60] max-h-40 overflow-auto">
                              {filteredCards.map((card: any) => (
                                <button
                                  key={card.id}
                                  onClick={() => {
                                    setCardSearch(card.name);
                                    setShowCardList(false);
                                  }}
                                  className="w-full text-left px-2 py-1.5 text-[11px] hover:bg-slate-100 transition-colors border-b last:border-0"
                                >
                                  <div className="font-bold text-slate-900">{card.name}</div>
                                  {card.code && <div className="text-[10px] text-slate-500">{card.code}</div>}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="col-span-4">
                      <InputGroup label="Kdv Tut." value="0,00" />
                    </div>

                    {/* Row 2 */}
                    <div className="col-span-4">
                      <InputGroup label="Döviz Cinsi" value="TRY" hasIcons />
                    </div>
                    <div className="col-span-4">
                      <InputGroup label="Kur Bedeli" value="1,000000" />
                    </div>
                    <div className="col-span-4">
                      <InputGroup label="Kdv" value="0" hasIcons />
                    </div>

                    {/* Row 3 */}
                    <div className="col-span-4">
                      <InputGroup label="Tutar" value="0,00" hasIcons />
                    </div>
                    <div className="col-span-4">
                      <InputGroup label="Satır Top." value="0,00" />
                    </div>
                    <div className="col-span-4"></div>

                    {/* Row 4 */}
                    <div className="col-span-12">
                      <div className="grid grid-cols-12 items-center gap-2">
                        <label className="col-span-1 text-[11px] font-bold text-red-800 uppercase">Açıklama</label>
                        <div className="col-span-11">
                          <input type="text" className="w-full px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none" />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 mt-4 pt-4 border-t border-slate-200">
                    <div className="flex items-center gap-2 flex-1">
                      <input type="checkbox" id="auto-save" className="w-3 h-3" />
                      <label htmlFor="auto-save" className="text-[11px] font-bold text-orange-600 uppercase">Otomatik Kaydet</label>
                    </div>
                    <div className="flex gap-1">
                      <button className="px-4 py-1 bg-green-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-green-700 transition-colors"><Save size={12} /> Kaydet</button>
                      <button className="px-4 py-1 bg-green-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-green-700 transition-colors"><Plus size={12} /> Yeni</button>
                      <button onClick={() => setIsInstallmentModalOpen(true)} className="px-4 py-1 bg-indigo-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-indigo-700 transition-colors"><Calculator size={12} /> Taksitlendirme</button>
                      <button className="px-4 py-1 bg-red-600 text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-red-700 transition-colors"><X size={12} /> Sil</button>
                      <button className="px-4 py-1 bg-[#4a6174] text-white text-[11px] font-bold flex items-center gap-1 rounded shadow-sm hover:bg-[#3d5162] transition-colors"><Copy size={12} /> Kopyala</button>
                    </div>
                  </div>
                </div>

                {/* Table */}
                <div className="border border-slate-300 rounded overflow-hidden shadow-sm">
                  <table className="w-full text-[11px]">
                    <thead className="bg-[#4a6174] text-white">
                      <tr>
                        <th className="px-2 py-1 text-left border-r border-slate-500 w-8">#</th>
                        <th className="px-2 py-1 text-left border-r border-slate-500">Kart Türü</th>
                        <th className="px-2 py-1 text-left border-r border-slate-500">Kart</th>
                        <th className="px-2 py-1 text-right border-r border-slate-500">Tutar</th>
                        <th className="px-2 py-1 text-left">Açıklama</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white">
                      {items.map((item, index) => (
                        <tr key={item.id} className="border-b border-slate-200">
                          <td className="px-2 py-1 border-r border-slate-200 text-center">{index + 1}</td>
                          <td className="px-2 py-1 border-r border-slate-200">{item.cardType}</td>
                          <td className="px-2 py-1 border-r border-slate-200">{item.cardName}</td>
                          <td className="px-2 py-1 border-r border-slate-200 text-right">{item.amount.toLocaleString('tr-TR', { minimumFractionDigits: 2 })}</td>
                          <td className="px-2 py-1">{item.description}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* KUR Section (Image 3) */}
                <div className="bg-[#f8f9fa] p-2 border border-slate-300 rounded shadow-sm flex items-center gap-4">
                  <label className="text-[11px] font-bold text-red-800 uppercase min-w-[40px]">Kur</label>
                  <input type="text" className="flex-1 px-2 py-1 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-8" />
                </div>

                {/* Totals Footer */}
                <div className="bg-[#f8f9fa] p-3 border border-slate-300 rounded shadow-sm">
                  <div className="grid grid-cols-4 gap-x-12 gap-y-1">
                    <TotalRow label="Tutar" value="0,00" />
                    <TotalRow label="Kdv Tutar" value="0,00" />
                    <TotalRow label="Poliçe Toplamı" value="0,00" isBold />
                  </div>
                </div>
             </div>
          </div>
        </div>
      </div>

      {isContactModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 dark:text-white">Yeni Cari Kart</h3>
              <button onClick={() => setIsContactModalOpen(false)} className="text-slate-400 hover:text-red-600"><X size={20} /></button>
            </div>
            <div className="p-4 max-h-[80vh] overflow-auto custom-scrollbar">
              <ContactForm 
                onClose={() => setIsContactModalOpen(false)} 
                initialData={contactFormInitialData}
                onSuccess={(newContact) => {
                  setContacts([...contacts, newContact]);
                  setSelectedContact(newContact);
                  setContactSearch(newContact.name);
                  setIsContactModalOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {isStockModalOpen && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[70] flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800">
            <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex justify-between items-center">
              <h3 className="font-bold text-slate-900 dark:text-white">Yeni Stok Kartı</h3>
              <button onClick={() => setIsStockModalOpen(false)} className="text-slate-400 hover:text-red-600"><X size={20} /></button>
            </div>
            <div className="p-4 max-h-[80vh] overflow-auto custom-scrollbar">
              <StockCardForm 
                onClose={() => setIsStockModalOpen(false)}
                onSuccess={(newStock) => {
                  setStocks([...stocks, newStock]);
                  setCardSearch(newStock.name);
                  setIsStockModalOpen(false);
                }}
              />
            </div>
          </div>
        </div>
      )}

      {isInstallmentModalOpen && (
        <InstallmentModal 
          totalAmount={items.reduce((sum, item) => sum + item.amount, 0)} 
          onClose={() => setIsInstallmentModalOpen(false)}
          onSave={(installments) => {
            console.log("Installments saved:", installments);
            setIsInstallmentModalOpen(false);
          }}
        />
      )}
    </div>
  );
}

function InputGroup({ label, value, type = "text", options = [], hasPlus, hasSearch, hasX, hasIcons, hasDatabase, onChange }: any) {
  return (
    <div className="grid grid-cols-12 items-center gap-2">
      <label className="col-span-4 text-[11px] font-bold text-red-800 uppercase truncate">{label}</label>
      <div className="col-span-8 flex gap-1">
        {type === "select" ? (
          <div className="relative flex-1">
            <select 
              value={value}
              onChange={onChange}
              className="w-full px-2 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6 appearance-none font-bold"
            >
              {options.map((opt: string) => <option key={opt}>{opt}</option>)}
            </select>
            <ChevronDown size={12} className="absolute right-1 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          </div>
        ) : (
          <input 
            type={type} 
            defaultValue={value} 
            onChange={onChange}
            className="flex-1 px-2 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6 font-bold" 
          />
        )}
        {hasPlus && <button className="p-1 bg-slate-100 border border-slate-300 rounded text-green-600"><Plus size={12} /></button>}
        {hasSearch && <button className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600"><Search size={12} /></button>}
        {hasX && <button className="p-1 bg-red-50 border border-slate-300 rounded text-red-600"><X size={12} /></button>}
        {hasIcons && (
          <>
            <button className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600"><LayoutGrid size={12} /></button>
            <button className="p-1 bg-red-50 border border-slate-300 rounded text-red-600"><X size={12} /></button>
          </>
        )}
        {hasDatabase && <button className="p-1 bg-orange-50 border border-slate-300 rounded text-orange-600"><Database size={12} /></button>}
      </div>
    </div>
  );
}

function SidebarInput({ label, value, type = "text", hasIcons }: any) {
  return (
    <div className="grid grid-cols-12 gap-2 items-center">
      <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase truncate">{label}</label>
      <div className="col-span-8 flex gap-1">
        <div className="flex-1 relative">
          <input 
            type="text" 
            defaultValue={value} 
            className="w-full px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" 
          />
          {type === "date" && <Calendar className="absolute right-1 top-1 text-blue-400" size={10} />}
        </div>
        {hasIcons && (
          <div className="flex gap-0.5">
            <button className="p-0.5 bg-slate-100 border border-slate-300 rounded text-blue-600"><Search size={10} /></button>
            <button className="p-0.5 bg-red-50 border border-slate-300 rounded text-red-600"><X size={10} /></button>
          </div>
        )}
      </div>
    </div>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center gap-2">
      <span className="text-[10px] font-bold text-slate-500 uppercase">{label}</span>
      <span className="text-[10px] font-bold text-slate-900 truncate">{value}</span>
    </div>
  );
}

function TotalRow({ label, value, isBold, hasIcons, hasPie }: any) {
  return (
    <div className="flex justify-between items-center">
      <span className="text-[11px] font-bold text-slate-500 uppercase">{label}</span>
      <div className="flex items-center gap-2">
        {hasPie && <div className="w-3 h-3 rounded-full bg-blue-500 border border-slate-300" />}
        <span className={cn("text-[11px] font-bold", isBold ? "text-slate-900" : "text-slate-700")}>{value}</span>
        {hasIcons && <button className="text-blue-500"><LayoutGrid size={12} /></button>}
      </div>
    </div>
  );
}
