"use client";

import { cn } from "@/lib/utils";
import { useState, useEffect, useRef } from "react";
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

interface InvoiceItem {
  id: string;
  cardType: string;
  cardId: string;
  cardName: string;
  amount: number;
  description: string;
}

interface InvoiceFormProps {
  title: string;
  onClose: () => void;
}

export default function InvoiceForm({ title, onClose }: InvoiceFormProps) {
  const [items, setItems] = useState<InvoiceItem[]>([
    { id: "1", cardType: "Gider", cardId: "", cardName: "", amount: 0, description: "" }
  ]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [selectedContact, setSelectedContact] = useState<Contact | null>(null);
  const [contactSearch, setContactSearch] = useState("");
  const [showContactList, setShowContactList] = useState(false);
  const [faturaTuru, setFaturaTuru] = useState("Mal/Hizmet Faturası");
  const [takipNo, setTakipNo] = useState("");
  const [eArsivNo, setEArsivNo] = useState("");
  const [depo, setDepo] = useState("MERKEZ");
  const [islemPersoneli, setIslemPersoneli] = useState("");
  const [ggbGcb, setGgbGcb] = useState("");
  const [cardType, setCardType] = useState("Stok");
  const [cardSearch, setCardSearch] = useState("");
  const [showCardList, setShowCardList] = useState(false);
  const [miktar, setMiktar] = useState("0,00");
  const [iskonto, setIskonto] = useState("0,00");
  const [tevkifat, setTevkifat] = useState("0,00");
  const [tevkifatTipi, setTevkifatTipi] = useState("");
  const [olcuBirim, setOlcuBirim] = useState("");
  const [kdv, setKdv] = useState("20");
  const [tutar, setTutar] = useState("0,00");
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isStockModalOpen, setIsStockModalOpen] = useState(false);
  const [isInstallmentModalOpen, setIsInstallmentModalOpen] = useState(false);
  const [isTutarDetailsModalOpen, setIsTutarDetailsModalOpen] = useState(false);
  const [isIskontoModalOpen, setIsIskontoModalOpen] = useState(false);
  const [isOzelMatrahListOpen, setIsOzelMatrahListOpen] = useState(false);
  const [isConditionsModalOpen, setIsConditionsModalOpen] = useState(false);
  const [isTevkifatOranModalOpen, setIsTevkifatOranModalOpen] = useState(false);
  const [isTevkifatTipModalOpen, setIsTevkifatTipModalOpen] = useState(false);

  const [tevkifatOranlari, setTevkifatOranlari] = useState<any[]>([]);
  const [tevkifatTipleri, setTevkifatTipleri] = useState<any[]>([]);
  const [tevkifatTipSearch, setTevkifatTipSearch] = useState("");

  // İskonto Oranları Modal States
  const [iskontoOranlari, setIskontoOranlari] = useState({
    oran2: "", oran3: "", oran4: "", oran5: "",
    cOran: "", cOran2: "", cOran3: "", cOran4: "", cOran5: ""
  });
  const [iskontoTutarlari, setIskontoTutarlari] = useState({
    tut2: "0,00", tut3: "0,00", tut4: "0,00", tut5: "0,00",
    cTut: "0,00", cTut2: "0,00", cTut3: "0,00", cTut4: "0,00", cTut5: "0,00"
  });
  const [topluIskontoToplami, setTopluIskontoToplami] = useState("0,00");
  const [toplamIskontoToplami, setToplamIskontoToplami] = useState("0,00");
  const [alisTutar, setAlisTutar] = useState("0,00");
  const [ozelMatrahTutar, setOzelMatrahTutar] = useState("0,00");
  const [eBelgeOzelMatrah, setEBelgeOzelMatrah] = useState("");
  const [contactFormInitialData, setContactFormInitialData] = useState<any>({});

  const ozelMatrahList = [
    { code: "801", name: "Milli Piyango, Spor Toto..." },
    { code: "802", name: "At Yarışları ve Diğer Mü..." },
    { code: "803", name: "Profesyonel Sanatçıların..." },
    { code: "804", name: "Gümrük Depolarında ve Mü..." },
    { code: "805", name: "Altından Mamül veya Altı..." },
    { code: "806", name: "Tütün Mamülleri" },
    { code: "807", name: "Muzır Neşriyat Kapsamınd..." },
    { code: "808", name: "Gümüşten Mamul veya Gümü..." },
    { code: "809", name: "Belediyeler Tarafından Y..." },
    { code: "810", name: "Ön Ödemeli Elektronik Ha..." },
    { code: "811", name: "TŞOF Tarafından Araç Pla..." },
    { code: "812", name: "KDV Uygulanmadan Alınan ..." },
  ];

  const fetchData = async () => {
    try {
      // Fetch contacts
      const contactsRes = await fetch("/api/contacts");
      if (!contactsRes.ok) {
        throw new Error(`Contacts API error: ${contactsRes.status}`);
      }
      const contactsData = await contactsRes.json();
      setContacts(Array.isArray(contactsData) ? contactsData : []);

      // Fetch stocks
      const stocksRes = await fetch("/api/stocks");
      if (!stocksRes.ok) {
        throw new Error(`Stocks API error: ${stocksRes.status}`);
      }
      const stocksData = await stocksRes.json();
      setStocks(Array.isArray(stocksData) ? stocksData : []);

      // Fetch tevkifat data
      const [tevkifatOranRes, tevkifatTipRes] = await Promise.all([
        fetch("/api/sa/tevkifat-oran"),
        fetch("/api/sa/tevkifat-tip")
      ]);
      
      if (tevkifatOranRes.ok) {
        const oranData = await tevkifatOranRes.json();
        setTevkifatOranlari(oranData);
      }
      
      if (tevkifatTipRes.ok) {
        const tipData = await tevkifatTipRes.json();
        setTevkifatTipleri(tipData);
      }
    } catch (error) {
      console.error("Data fetching error:", error);
      setContacts([]);
      setStocks([]);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const isPurchase = title.toLowerCase().includes("alış");
  
  const filteredContacts = contacts.filter(c => {
    const matchesSearch = c.name.toLowerCase().includes(contactSearch.toLowerCase());
    const targetType = isPurchase ? "Tedarikçi" : "Müşteri";
    return matchesSearch && (c.type === targetType || c.type === "Diğer");
  });

  const filteredCards = cardType === "Stok" 
    ? stocks.filter(s => s.name.toLowerCase().includes(cardSearch.toLowerCase()) || s.code.toLowerCase().includes(cardSearch.toLowerCase()))
    : contacts.filter(c => c.type === cardType && c.name.toLowerCase().includes(cardSearch.toLowerCase()));

  const handleF2Key = (e: React.KeyboardEvent, type: "contact" | "card") => {
    if (e.key === "F2") {
      e.preventDefault();
      if (type === "contact") {
        setContactFormInitialData({ type: isPurchase ? "Tedarikçi" : "Müşteri" });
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

  const handleContactSelect = (contact: Contact) => {
    setSelectedContact(contact);
    setContactSearch(contact.name);
    setShowContactList(false);
    
    // Sync Cari İskontos
    setIskontoOranlari(prev => ({
      ...prev,
      cOran: contact.cIskonto1?.toString() || "0",
      cOran2: contact.cIskonto2?.toString() || "0",
      cOran3: contact.cIskonto3?.toString() || "0",
      cOran4: contact.cIskonto4?.toString() || "0",
      cOran5: contact.cIskonto5?.toString() || "0",
    }));
  };

  const addItem = () => {
    setItems([...items, { id: Math.random().toString(), cardType, cardId: "", cardName: "", amount: 0, description: "" }]);
  };

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  return (
    <div className="flex flex-col h-full bg-[#f0f2f5] dark:bg-slate-950 overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl">
      {/* Header Breadcrumb */}
      <div className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          <span className="font-bold text-slate-600">Fatura</span>
          <span className="text-slate-400 font-bold">{">"}</span>
          <span className="font-bold text-indigo-700">{title}</span>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onClose} className="p-1 text-slate-400 hover:text-red-600">
            <X size={18} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto custom-scrollbar bg-[#f8f9fa]">
        <div className="p-4 h-full">
          {/* Main Layout Grid */}
          <div className="grid grid-cols-12 gap-4 h-full">
             {/* Left Column - Document Details (Sidebar) */}
             <div className="col-span-12 lg:col-span-3 space-y-4 overflow-y-auto pr-2 custom-scrollbar border-r border-slate-200">
                <div className="bg-white p-3 rounded border border-slate-200 shadow-sm space-y-4">
                  {/* Belge Bilgileri Section */}
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-bold text-orange-600 uppercase border-b pb-1">Belge Bilgileri</h4>
                    <div className="space-y-2">
                      <div className="grid grid-cols-2 gap-2">
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-5 text-[10px] font-bold text-red-800 uppercase">Seri</label>
                          <div className="col-span-7 flex gap-1">
                            <select className="flex-1 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                              <option>A</option>
                              <option>B</option>
                            </select>
                            <button className="p-1 bg-green-50 border border-slate-300 rounded text-green-600"><Plus size={10} /></button>
                          </div>
                        </div>
                        <SidebarInput label="No" value="2227" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <SidebarInput label="Tarih" value="2026-01-30" type="date" />
                        <SidebarInput label="Saat" value="" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <SidebarInput label="Vade Gün" value="" />
                        <SidebarInput label="Vade" value="2026-01-30" type="date" />
                      </div>
                      <SidebarInput 
                        label="Takip No" 
                        value={takipNo} 
                        onChange={(e: any) => setTakipNo(e.target.value)}
                        onClear={() => setTakipNo("")}
                        onSearch={() => alert("Takip No listesi açılıyor...")}
                        hasIcons 
                      />
                      <SidebarInput label="Açıklama" value="" />
                    </div>
                  </div>

                  {/* Hareket Bilgileri Section */}
                  <div className="space-y-2">
                    <h4 className="text-[11px] font-bold text-orange-600 uppercase border-b pb-1">Hareket Bilgileri</h4>
                    <div className="space-y-2">
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase">Fatura Türü</label>
                        <select 
                          value={faturaTuru}
                          onChange={(e: any) => setFaturaTuru(e.target.value)}
                          className="col-span-8 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6"
                        >
                          <option>Mal/Hizmet Faturası</option>
                          <option>İade Faturası</option>
                        </select>
                      </div>
                      <SidebarInput label="E-Fatura No" value="" />
                      <SidebarInput 
                        label="E-Arşiv No" 
                        value={eArsivNo} 
                        onChange={(e: any) => setEArsivNo(e.target.value)}
                        onClear={() => setEArsivNo("")}
                        onSearch={() => alert("E-Arşiv No listesi açılıyor...")}
                        hasIcons 
                      />
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <label className="col-span-4 text-[10px] font-bold text-red-800 uppercase">Cari Tipi</label>
                        <select className="col-span-8 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                          <option>Müşteri</option>
                          <option>Tedarikçi</option>
                        </select>
                      </div>
                      <div className="relative">
                        <SidebarInput 
                          label="Cari Kodu" 
                          value={selectedContact ? selectedContact.name : contactSearch} 
                          onChange={(e: any) => {
                            setContactSearch(e.target.value);
                            setShowContactList(true);
                          }}
                          onClear={() => {
                            setSelectedContact(null);
                            setContactSearch("");
                          }}
                          onSearch={() => setShowContactList(!showContactList)}
                          hasIcons 
                        />
                        {showContactList && filteredContacts.length > 0 && (
                          <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-300 rounded shadow-xl z-[60] max-h-60 overflow-auto">
                            {filteredContacts.map((contact) => (
                              <button
                                key={contact.id}
                                onClick={() => handleContactSelect(contact)}
                                className="w-full text-left px-2 py-1.5 text-[11px] hover:bg-slate-100 transition-colors border-b last:border-0"
                              >
                                <div className="font-bold text-slate-900">{contact.name}</div>
                                <div className="text-[10px] text-slate-500">{contact.taxNumber || "Vergi No Yok"}</div>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="grid grid-cols-12 gap-2 items-center">
                        <label className="col-span-6 text-[10px] font-bold text-red-800 uppercase">Çalışma Koşulları</label>
                        <button 
                          onClick={() => setIsConditionsModalOpen(true)}
                          disabled={!selectedContact}
                          className="col-span-6 px-1 py-0.5 bg-blue-600 text-white border border-blue-700 rounded text-[10px] font-bold h-6 hover:bg-blue-700 disabled:opacity-50 disabled:bg-slate-400 disabled:border-slate-500"
                        >
                          KOŞULLARI GÖR/DÜZENLE
                        </button>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-5 text-[10px] font-bold text-red-800 uppercase">Depo Seçim</label>
                          <select className="col-span-7 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                            <option>Sabit</option>
                            <option>Değişken</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-5 text-[10px] font-bold text-red-800 uppercase">Web Satış</label>
                          <select className="col-span-7 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                            <option>Hayır</option>
                            <option>Evet</option>
                          </select>
                        </div>
                      </div>
                      <SidebarInput 
                        label="Depo" 
                        value={depo} 
                        onChange={(e: any) => setDepo(e.target.value)}
                        onClear={() => setDepo("")}
                        onSearch={() => alert("Depo listesi açılıyor...")}
                        hasIcons 
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-5 text-[10px] font-bold text-red-800 uppercase">BABS</label>
                          <select className="col-span-7 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                            <option>Evet</option>
                            <option>Hayır</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-5 text-[10px] font-bold text-red-800 uppercase">Durum</label>
                          <select className="col-span-7 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                            <option>Seçiniz</option>
                          </select>
                        </div>
                      </div>
                      <SidebarInput 
                        label="İşlem Personeli" 
                        value={islemPersoneli} 
                        onChange={(e: any) => setIslemPersoneli(e.target.value)}
                        onClear={() => setIslemPersoneli("")}
                        onSearch={() => alert("Personel listesi açılıyor...")}
                        hasIcons 
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-5 text-[10px] font-bold text-red-800 uppercase">Kdv Şekli</label>
                          <select className="col-span-7 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                            <option>Kdv Hariç</option>
                            <option>Kdv Dahil</option>
                          </select>
                        </div>
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-5 text-[10px] font-bold text-red-800 uppercase">Per. Kdv</label>
                          <select className="col-span-7 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                            <option>Evet</option>
                            <option>Hayır</option>
                          </select>
                        </div>
                      </div>
                      <SidebarInput 
                        label="GGB/GCB" 
                        value={ggbGcb} 
                        onChange={(e: any) => setGgbGcb(e.target.value)}
                        onClear={() => setGgbGcb("")}
                        onSearch={() => alert("GGB/GCB listesi açılıyor...")}
                        hasIcons 
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-5 text-[10px] font-bold text-red-800 uppercase">Öiv</label>
                          <select className="col-span-7 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                            <option>Hayır</option>
                            <option>Evet</option>
                          </select>
                        </div>
                        <SidebarInput label="Oran" value="" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <label className="col-span-5 text-[10px] font-bold text-red-800 uppercase">Döviz</label>
                          <select className="col-span-7 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6">
                            <option>TL</option>
                            <option>USD</option>
                            <option>EUR</option>
                            <option>GBP</option>
                          </select>
                        </div>
                        <SidebarInput label="Kur" value="1.00" />
                      </div>
                      <SidebarInput label="Referans No" value="" />
                    </div>
                  </div>
                </div>
             </div>

             {/* Right Column - Main Content (Items Table) */}
             <div className="col-span-12 lg:col-span-9 space-y-4">
                {/* Table Entry Form */}
                <div className="bg-[#f8f9fa] p-4 rounded border border-slate-200 shadow-sm">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-2">
                    <div className="space-y-2">
                      <InputGroup label="Kart Türü" type="select" options={["Stok", "Hizmet", "Gider"]} value={cardType} onChange={(e: any) => setCardType(e.target.value)} />
                      <InputGroup 
                        label="Miktar" 
                        value={miktar} 
                        onChange={(e: any) => setMiktar(e.target.value)}
                        hasIcons 
                        onClear={() => setMiktar("0,00")}
                        onSearch={() => alert("Birim listesi açılıyor...")}
                      />
                      <InputGroup 
                        label="İskonto" 
                        value={iskonto} 
                        onChange={(e: any) => setIskonto(e.target.value)}
                        hasIcons 
                        onClear={() => setIskonto("0,00")}
                        onSearch={() => setIsIskontoModalOpen(true)}
                      />
                      <InputGroup 
                        label="Tevkifat" 
                        value={tevkifat} 
                        onChange={(e: any) => setTevkifat(e.target.value)}
                        hasIcons 
                        onClear={() => setTevkifat("0,00")}
                        onSearch={() => setIsTevkifatOranModalOpen(true)}
                      />
                      <InputGroup 
                        label="Tevkifat Tipi" 
                        value={tevkifatTipi}
                        onChange={(e: any) => setTevkifatTipi(e.target.value)}
                        hasSearch 
                        onSearch={() => setIsTevkifatTipModalOpen(true)} 
                      />
                      <InputGroup label="Öiv" value="0,00" />
                      <InputGroup label="Ter.Ed.Ötv" value="0,00" />
                      <InputGroup label="Açıklama" />
                    </div>
                    <div className="space-y-2">
                      <div className="grid grid-cols-12 items-center gap-2 relative">
                        <label className="col-span-6 text-[11px] font-bold text-red-800 uppercase leading-tight">Kart</label>
                        <div className="col-span-6 relative">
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
                              className="flex-1 px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" 
                            />
                            <button 
                              type="button"
                              onClick={() => setShowCardList(true)}
                              className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600 hover:bg-blue-50"
                            >
                              <Search size={12} />
                            </button>
                            <button 
                              type="button"
                              onClick={() => setCardSearch("")}
                              className="p-1 bg-red-50 border border-slate-300 rounded text-red-600 hover:bg-red-100"
                            >
                              <X size={12} />
                            </button>
                            <button type="button" className="p-1 bg-orange-50 border border-slate-300 rounded text-orange-600"><Database size={12} /></button>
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
                      <InputGroup 
                        label="Birim" 
                        value={olcuBirim}
                        onChange={(e: any) => setOlcuBirim(e.target.value)}
                        hasIcons 
                        onClear={() => setOlcuBirim("")}
                        onSearch={() => alert("Birim listesi...")}
                      />
                      <div className="grid grid-cols-2 gap-2">
                         <InputGroup label="İsk. Tut" value="0,00" />
                         <InputGroup 
                           label="Kdv" 
                           value={kdv} 
                           onChange={(e: any) => setKdv(e.target.value)}
                           hasIcons 
                           onClear={() => setKdv("0")}
                           onSearch={() => alert("Kdv oranları...")}
                         />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                         <InputGroup label="Tev. Tut" value="0,00" />
                         <InputGroup label="Ötv" value="0" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                         <InputGroup label="Öiv Tut" value="0,00" />
                         <InputGroup label="Stopaj" value="0" />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                         <InputGroup label="Satır Top" value="0,00" />
                         <InputGroup label="Lot No" />
                      </div>
                    </div>
                    <div className="lg:col-span-1 flex flex-col gap-2">
                        <InputGroup 
                          label="Tutar" 
                          value={tutar} 
                          onChange={(e: any) => setTutar(e.target.value)}
                          hasIcons 
                          onClear={() => setTutar("0,00")}
                          onSearch={() => setIsTutarDetailsModalOpen(true)}
                        />
                        <InputGroup label="Kdv Tut" value="0,00" />
                        <InputGroup label="Ötv Tut" value="0,00" />
                        <InputGroup label="Stp. Tut" value="0,00" />
                     </div>
                  </div>

                  {/* Entry Actions */}
                  <div className="mt-4 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <input type="checkbox" id="auto-save" className="w-4 h-4 rounded border-slate-300 text-orange-600 focus:ring-orange-500" />
                      <label htmlFor="auto-save" className="text-xs font-bold text-orange-600">Otomatik Kaydet</label>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      <button className="flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-white bg-red-600 rounded hover:bg-red-700"><X size={12} /> Toplu Sil</button>
                      <button className="flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-white bg-green-600 rounded hover:bg-green-700"><Save size={12} /> Kaydet</button>
                      <button onClick={addItem} className="flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-white bg-green-600 rounded hover:bg-green-700"><Plus size={12} /> Yeni</button>
                      <button className="flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-white bg-red-600 rounded hover:bg-red-700"><X size={12} /> Sil</button>
                      <button className="flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-white bg-blue-500 rounded hover:bg-blue-600"><Copy size={12} /> Kopyala</button>
                      <button onClick={() => setIsInstallmentModalOpen(true)} className="flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-white bg-indigo-600 rounded hover:bg-indigo-700"><Calculator size={12} /> Taksitlendirme</button>
                      <button className="flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-white bg-teal-600 rounded hover:bg-teal-700"><Database size={12} /> Aktarım</button>
                      <button className="flex items-center gap-1 px-3 py-1 text-[11px] font-bold text-white bg-orange-600 rounded hover:bg-orange-700"><Database size={12} /> Aktarım Bilgisi</button>
                    </div>
                  </div>
                </div>

                {/* Table */}
                <div className="bg-white border border-slate-200 rounded overflow-hidden">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-[#4a5568] text-white">
                        <th className="px-2 py-1 text-[11px] font-bold border-r border-slate-600 w-8">#</th>
                        <th className="px-2 py-1 text-[11px] font-bold border-r border-slate-600">Kart</th>
                        <th className="px-2 py-1 text-[11px] font-bold border-r border-slate-600">Depo</th>
                        <th className="px-2 py-1 text-[11px] font-bold border-r border-slate-600">Miktar</th>
                        <th className="px-2 py-1 text-[11px] font-bold border-r border-slate-600">Ölçü Birim</th>
                        <th className="px-2 py-1 text-[11px] font-bold border-r border-slate-600">Tutar</th>
                        <th className="px-2 py-1 text-[11px] font-bold border-r border-slate-600">Satır Top.</th>
                        <th className="px-2 py-1 text-[11px] font-bold">Açıklama</th>
                      </tr>
                    </thead>
                    <tbody className="bg-[#edf2f7]">
                      {items.map((item, index) => (
                        <tr key={item.id} className="border-b border-slate-300 last:border-0 hover:bg-slate-200 transition-colors h-7">
                          <td className="px-2 py-0.5 text-[11px] border-r border-slate-300 text-center">{index + 1}</td>
                          <td className="px-2 py-0.5 text-[11px] border-r border-slate-300"></td>
                          <td className="px-2 py-0.5 text-[11px] border-r border-slate-300"></td>
                          <td className="px-2 py-0.5 text-[11px] border-r border-slate-300"></td>
                          <td className="px-2 py-0.5 text-[11px] border-r border-slate-300"></td>
                          <td className="px-2 py-0.5 text-[11px] border-r border-slate-300"></td>
                          <td className="px-2 py-0.5 text-[11px] border-r border-slate-300"></td>
                          <td className="px-2 py-0.5 text-[11px]"></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Totals Footer */}
                <div className="bg-[#f8f9fa] border-t border-slate-200 p-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
                    <div className="space-y-1">
                      <TotalRow label="Tutar" value="0,00" />
                      <TotalRow label="Kdv Tutar" value="0,00" />
                    </div>
                    <div className="space-y-1">
                      <TotalRow label="İskonto Tutar" value="0,00" hasIcons />
                      <TotalRow label="Ötv Tutarı" value="0,00" hasPie />
                    </div>
                    <div className="space-y-1">
                      <TotalRow label="Toplu İskonto" value="0,00" />
                      <TotalRow label="Tevkifat Tutar" value="0,00" />
                    </div>
                    <div className="space-y-1">
                      <TotalRow label="İskonto Sonrası Tutar" value="0,00" />
                      <TotalRow label="Genel Toplam" value="0,00" isBold />
                    </div>
                  </div>
                </div>
             </div>
          </div>
        </div>
      </div>

      {/* Modals */}
      {isContactModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <ContactForm 
              onClose={() => setIsContactModalOpen(false)}
              onSuccess={() => fetchData()}
              initialData={contactFormInitialData}
            />
          </div>
        </div>
      )}

      {isStockModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-6xl max-h-[90vh] overflow-hidden">
            <StockCardForm 
              onClose={() => setIsStockModalOpen(false)}
              onSuccess={() => fetchData()}
            />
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

      {isTutarDetailsModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/20 backdrop-blur-[1px]">
          <div className="bg-[#fcfdf2] border border-slate-400 shadow-2xl rounded p-4 w-[400px]">
            <div className="space-y-3">
              <div className="grid grid-cols-12 items-center gap-2">
                <label className="col-span-5 text-[11px] font-bold text-slate-700">Alış Tutar</label>
                <input 
                  type="text" 
                  value={alisTutar}
                  onChange={(e) => setAlisTutar(e.target.value)}
                  className="col-span-7 px-2 py-1 bg-white border border-slate-300 rounded text-xs outline-none h-7" 
                />
              </div>
              <div className="grid grid-cols-12 items-center gap-2">
                <label className="col-span-5 text-[11px] font-bold text-slate-700">Özel Matrah Tutar</label>
                <input 
                  type="text" 
                  value={ozelMatrahTutar}
                  onChange={(e) => setOzelMatrahTutar(e.target.value)}
                  className="col-span-7 px-2 py-1 bg-white border border-slate-300 rounded text-xs outline-none h-7" 
                />
              </div>
              <div className="grid grid-cols-12 items-center gap-2">
                <label className="col-span-5 text-[11px] font-bold text-slate-700">E-Belge Özel Matrah</label>
                <div className="col-span-7 flex gap-1 items-center">
                  <input 
                    type="text" 
                    value={eBelgeOzelMatrah}
                    readOnly
                    className="flex-1 px-2 py-1 bg-[#e9ecef] border border-slate-300 rounded text-[11px] outline-none h-7" 
                  />
                  <button 
                    onClick={() => setIsOzelMatrahListOpen(true)}
                    className="p-1 bg-white border border-slate-300 rounded shadow-sm hover:bg-slate-50"
                  >
                    <LayoutGrid size={16} className="text-blue-600" />
                  </button>
                  <button 
                    onClick={() => setEBelgeOzelMatrah("")}
                    className="p-0.5 bg-white border border-slate-300 rounded shadow-sm hover:bg-slate-50"
                  >
                    <div className="w-5 h-5 flex items-center justify-center bg-red-600 rounded text-white font-bold text-xs">X</div>
                  </button>
                </div>
              </div>
            </div>
            <div className="mt-6 flex justify-end gap-2 border-t pt-3">
              <button 
                onClick={() => {
                  setAlisTutar("0,00");
                  setOzelMatrahTutar("0,00");
                  setEBelgeOzelMatrah("");
                }}
                className="px-4 py-1 text-xs font-bold border border-slate-400 rounded hover:bg-slate-100 transition-colors"
              >
                Temizle
              </button>
              <button 
                onClick={() => setIsTutarDetailsModalOpen(false)}
                className="px-4 py-1 text-xs font-bold border border-slate-400 rounded hover:bg-slate-100 transition-colors"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}

      {isOzelMatrahListOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/20">
          <div className="bg-white border-2 border-[#4a5568] shadow-2xl rounded-sm w-[500px] overflow-hidden">
            <div className="bg-[#4a5568] text-white px-3 py-1.5 flex justify-between items-center">
              <span className="text-xs font-bold">Değer Listesi</span>
              <button onClick={() => setIsOzelMatrahListOpen(false)} className="hover:text-red-400 transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="p-2">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#4a5568] text-white">
                    <th className="border border-slate-600 px-2 py-1 text-xs font-bold w-12">No</th>
                    <th className="border border-slate-600 px-2 py-1 text-xs font-bold">E-Fatura Özel Matrah</th>
                  </tr>
                </thead>
                <tbody>
                  {ozelMatrahList.map((item, index) => (
                    <tr 
                      key={item.code} 
                      className="hover:bg-blue-50 cursor-pointer transition-colors border-b last:border-0"
                      onClick={() => {
                        setEBelgeOzelMatrah(`${item.code} - ${item.name}`);
                        setIsOzelMatrahListOpen(false);
                      }}
                    >
                      <td className="border border-slate-300 px-2 py-1 text-xs text-center">{index + 1}</td>
                      <td className="border border-slate-300 px-2 py-1 text-xs font-medium text-slate-800">{item.code} - {item.name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
      {isIskontoModalOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/20 backdrop-blur-[1px]">
          <div className="bg-white border-2 border-[#4a5568] shadow-2xl rounded-sm w-[600px] overflow-hidden">
            <div className="bg-[#4a5568] text-white px-3 py-1 flex justify-between items-center">
              <span className="text-xs font-bold">İskonto Oranları</span>
              <button onClick={() => setIsIskontoModalOpen(false)} className="hover:text-red-400 transition-colors">
                <X size={16} strokeWidth={3} />
              </button>
            </div>
            
            <div className="p-4 space-y-4">
              <div className="grid grid-cols-2 gap-x-8 gap-y-2">
                {/* Left Column - Oranlar */}
                <div className="space-y-1">
                  {[
                    { label: "2. İskonto", key: "oran2" },
                    { label: "3. İskonto", key: "oran3" },
                    { label: "4. İskonto", key: "oran4" },
                    { label: "5. İskonto", key: "oran5" },
                    { label: "Cari İskonto", key: "cOran" },
                    { label: "Cari İskonto 2", key: "cOran2" },
                    { label: "Cari İskonto 3", key: "cOran3" },
                    { label: "Cari İskonto 4", key: "cOran4" },
                    { label: "Cari İskonto 5", key: "cOran5" },
                  ].map((item) => (
                    <div key={item.key} className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-5 text-[11px] font-bold text-slate-900">{item.label}</label>
                      <input 
                        type="text" 
                        value={iskontoOranlari[item.key as keyof typeof iskontoOranlari]}
                        onChange={(e) => setIskontoOranlari({...iskontoOranlari, [item.key]: e.target.value})}
                        className="col-span-7 px-2 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-6" 
                      />
                    </div>
                  ))}
                  <div className="pt-2">
                    <label className="text-[11px] font-bold text-slate-900">Toplu İskonto Toplamı</label>
                  </div>
                  <div className="pt-1">
                    <label className="text-[11px] font-bold text-slate-900">Toplam İskonto Toplamı</label>
                  </div>
                </div>

                {/* Right Column - Tutarlar */}
                <div className="space-y-1 text-right">
                  {[
                    { label: "2. İsk. Tut.", key: "tut2" },
                    { label: "3. İsk. Tut.", key: "tut3" },
                    { label: "4. İsk. Tut.", key: "tut4" },
                    { label: "5. İsk. Tut.", key: "tut5" },
                    { label: "Cari İsk. Tut.", key: "cTut" },
                    { label: "Cari İsk. 2 Tut.", key: "cTut2" },
                    { label: "Cari İsk. 3 Tut.", key: "cTut3" },
                    { label: "Cari İsk. 4 Tut.", key: "cTut4" },
                    { label: "Cari İsk. 5 Tut.", key: "cTut5" },
                  ].map((item) => (
                    <div key={item.key} className="grid grid-cols-12 items-center gap-2">
                      <label className="col-span-5 text-[11px] font-bold text-slate-900">{item.label}</label>
                      <input 
                        type="text" 
                        value={iskontoTutarlari[item.key as keyof typeof iskontoTutarlari]}
                        onChange={(e) => setIskontoTutarlari({...iskontoTutarlari, [item.key]: e.target.value})}
                        className="col-span-7 px-2 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-xs outline-none h-6 text-right" 
                      />
                    </div>
                  ))}
                  <div className="pt-2">
                    <input 
                      type="text" 
                      value={topluIskontoToplami}
                      readOnly
                      className="w-full px-2 py-0.5 bg-[#e9ecef] border border-slate-300 rounded text-xs outline-none h-6 text-right" 
                    />
                  </div>
                  <div className="pt-1">
                    <input 
                      type="text" 
                      value={toplamIskontoToplami}
                      readOnly
                      className="w-full px-2 py-0.5 bg-[#e9ecef] border border-slate-300 rounded text-xs outline-none h-6 text-right font-bold text-red-600" 
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {isConditionsModalOpen && selectedContact && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="w-full max-w-4xl max-h-[90vh] overflow-hidden">
            <ContactForm 
              onClose={() => setIsConditionsModalOpen(false)}
              onSuccess={() => {
                fetchData();
                setIsConditionsModalOpen(false);
              }}
              editingContact={selectedContact}
              initialData={selectedContact}
              initialTab="conditions"
            />
          </div>
        </div>
      )}

      {/* Tevkifat Oran Modal */}
      {isTevkifatOranModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md overflow-hidden border border-slate-300">
            <div className="bg-[#4a6174] px-4 py-2 flex justify-between items-center">
              <h3 className="text-white text-sm font-bold">Tevkifat Oranları</h3>
              <button onClick={() => setIsTevkifatOranModalOpen(false)} className="text-white hover:text-slate-200">
                <X size={18} />
              </button>
            </div>
            <div className="p-0">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#4a6174] text-white text-[11px] font-bold">
                    <th className="border border-slate-400 px-2 py-1 w-12 text-center">No</th>
                    <th className="border border-slate-400 px-2 py-1 text-left">Tevkifat Oran</th>
                  </tr>
                </thead>
                <tbody>
                  {tevkifatOranlari.map((item) => (
                    <tr 
                      key={item.id} 
                      className="hover:bg-blue-50 cursor-pointer border-b border-slate-200 transition-colors"
                      onClick={() => {
                        setTevkifat(item.oran);
                        setIsTevkifatOranModalOpen(false);
                      }}
                    >
                      <td className="border-x border-slate-300 px-2 py-1.5 text-[11px] text-center font-bold text-slate-700">{item.id}</td>
                      <td className="border-x border-slate-300 px-2 py-1.5 text-[11px] font-medium text-slate-800">{item.oran}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Tevkifat Tip Modal */}
      {isTevkifatTipModalOpen && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl overflow-hidden border border-slate-300">
            <div className="bg-[#4a6174] px-4 py-2 flex justify-between items-center">
              <h3 className="text-white text-sm font-bold">Tevkifat Tipleri</h3>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input 
                    type="text" 
                    placeholder="Ara..." 
                    value={tevkifatTipSearch}
                    onChange={(e) => setTevkifatTipSearch(e.target.value)}
                    className="pl-7 pr-2 py-0.5 bg-white/10 border border-white/20 rounded text-white text-xs outline-none focus:bg-white/20 transition-all w-32"
                  />
                  <Search size={12} className="absolute left-2 top-1.5 text-white/50" />
                </div>
                <button onClick={() => setIsTevkifatTipModalOpen(false)} className="text-white hover:text-slate-200">
                  <X size={18} />
                </button>
              </div>
            </div>
            <div className="p-0 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <table className="w-full border-collapse sticky top-0">
                <thead>
                  <tr className="bg-[#4a6174] text-white text-[11px] font-bold">
                    <th className="border border-slate-400 px-2 py-1 w-12 text-center">No</th>
                    <th className="border border-slate-400 px-2 py-1 text-left">Tevkifat Tip</th>
                  </tr>
                </thead>
                <tbody>
                  {tevkifatTipleri
                    .filter(item => item.tip.toLowerCase().includes(tevkifatTipSearch.toLowerCase()) || item.code?.toLowerCase().includes(tevkifatTipSearch.toLowerCase()))
                    .map((item, index) => (
                    <tr 
                      key={item.id} 
                      className="hover:bg-blue-50 cursor-pointer border-b border-slate-200 transition-colors"
                      onClick={() => {
                        setTevkifatTipi(`${item.code ? item.code + ' - ' : ''}${item.tip}`);
                        setIsTevkifatTipModalOpen(false);
                      }}
                    >
                      <td className="border-x border-slate-300 px-2 py-1.5 text-[11px] text-center font-bold text-slate-700">{index + 1}</td>
                      <td className="border-x border-slate-300 px-2 py-1.5 text-[11px] font-medium text-slate-800">
                        {item.code && <span className="text-blue-600 font-mono mr-2">[{item.code}]</span>}
                        {item.tip}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="bg-[#4a6174] px-4 py-2 flex justify-between items-center text-white text-[11px]">
              <div className="flex gap-1">
                <button 
                  onClick={() => fetchData()}
                  className="p-1 hover:bg-white/10 rounded"
                >
                  <RefreshCcw size={14} />
                </button>
                <button className="p-1 hover:bg-white/10 rounded">«</button>
                <button className="p-1 hover:bg-white/10 rounded">‹</button>
                <button className="p-1 hover:bg-white/10 rounded">›</button>
                <button className="p-1 hover:bg-white/10 rounded">»</button>
              </div>
              <div>{tevkifatTipleri.length} kayıt bulundu.</div>
              <button 
                onClick={() => setIsTevkifatTipModalOpen(false)}
                className="px-4 py-1 bg-slate-200 text-slate-800 font-bold rounded hover:bg-white transition-colors text-[10px]"
              >
                Kapat
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InputGroup({ label, value, type = "text", options, hasPlus, hasSearch, hasX, hasIcons, hasDatabase, onChange, onClear, onSearch }: any) {
  const dateInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleClear = () => {
    if (inputRef.current) {
      inputRef.current.value = "";
      if (onChange) {
        const event = { target: { value: "" } } as any;
        onChange(event);
      }
    }
    if (onClear) onClear();
  };

  return (
    <div className="grid grid-cols-12 items-center gap-2">
      <label className="col-span-6 text-[11px] font-bold text-red-800 uppercase leading-tight">{label}</label>
      <div className="col-span-6 flex gap-1">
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
              ref={dateInputRef}
              type="date" 
              value={value} 
              onChange={onChange}
              className="w-full px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" 
            />
            <button 
              type="button"
              onClick={() => dateInputRef.current?.showPicker()}
              className="absolute right-1 top-1 text-blue-400"
            >
              <Calendar size={12} />
            </button>
          </div>
        ) : (
          <input 
            ref={inputRef}
            type="text" 
            value={value} 
            onChange={onChange}
            className="w-full px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" 
          />
        )}
        {hasPlus && <button type="button" className="p-1 bg-green-50 border border-slate-300 rounded text-green-600"><Plus size={12} /></button>}
        {hasIcons && (
          <>
            <button 
              type="button" 
              onClick={onSearch}
              className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600 hover:bg-blue-50"
            >
              <Search size={12} />
            </button>
            <button 
              type="button" 
              onClick={handleClear}
              className="p-1 bg-red-50 border border-slate-300 rounded text-red-600 hover:bg-red-100"
            >
              <X size={12} />
            </button>
          </>
        )}
        {hasSearch && (
          <button 
            type="button" 
            onClick={onSearch}
            className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600 hover:bg-blue-50"
          >
            <Search size={12} />
          </button>
        )}
        {hasX && (
          <button 
            type="button" 
            onClick={handleClear}
            className="p-1 bg-red-50 border border-slate-300 rounded text-red-600 hover:bg-red-100"
          >
            <X size={12} />
          </button>
        )}
        {hasDatabase && <button type="button" className="p-1 bg-orange-50 border border-slate-300 rounded text-orange-600"><Database size={12} /></button>}
        {label === "Belge Seri" && <button type="button" className="p-1 bg-slate-100 border border-slate-300 rounded text-blue-600"><Book size={12} /></button>}
        {label === "Belge Seri" && <button type="button" className="p-1 bg-slate-100 border border-slate-300 rounded text-green-600"><BookOpen size={12} /></button>}
      </div>
    </div>
  );
}

function SidebarInput({ label, value, type = "text", hasIcons, onChange, onClear, onSearch }: any) {
  const dateInputRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  
  const handleClear = () => {
    if (inputRef.current) {
      inputRef.current.value = "";
      if (onChange) {
        const event = { target: { value: "" } } as any;
        onChange(event);
      }
    }
    if (onClear) onClear();
  };

  return (
    <div className="grid grid-cols-12 gap-2 items-center">
      <label className="col-span-6 text-[10px] font-bold text-red-800 uppercase leading-tight">{label}</label>
      <div className="col-span-6 flex gap-1">
        <div className="flex-1 relative">
          {type === "date" ? (
            <div className="flex-1 relative">
              <input 
                ref={dateInputRef}
                type="date" 
                value={value} 
                onChange={onChange}
                className="w-full px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" 
              />
              <button 
                type="button"
                onClick={() => dateInputRef.current?.showPicker()}
                className="absolute right-1 top-1 text-blue-400"
              >
                <Calendar size={12} />
              </button>
            </div>
          ) : (
            <input 
              ref={inputRef}
              type="text" 
              value={value} 
              onChange={onChange}
              className="w-full px-1 py-0.5 bg-[#fcfdf2] border border-slate-300 rounded text-[11px] outline-none h-6" 
            />
          )}
        </div>
        {hasIcons && (
          <div className="flex gap-0.5">
            <button 
              type="button"
              onClick={onSearch}
              className="p-0.5 bg-slate-100 border border-slate-300 rounded text-blue-600 hover:bg-blue-50"
            >
              <Search size={10} />
            </button>
            <button 
              type="button"
              onClick={handleClear}
              className="p-0.5 bg-red-50 border border-slate-300 rounded text-red-600 hover:bg-red-100"
            >
              <X size={10} />
            </button>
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
      <span className="text-[11px] font-bold text-slate-500">{label}</span>
      <div className="flex items-center gap-2">
        {hasPie && <div className="w-3 h-3 rounded-full bg-blue-500 border border-slate-300" />}
        <span className={cn("text-[11px] font-bold", isBold ? "text-slate-900" : "text-slate-700")}>{value}</span>
        {hasIcons && <button className="text-blue-500"><LayoutGrid size={12} /></button>}
      </div>
    </div>
  );
}
