"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { Check, X, Upload, FileText, Download, ShieldCheck, AlertCircle, Printer, FileDown, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { generateReconciliationPDF } from "@/lib/pdf-utils";

export default function ReconciliationPortal() {
  const { token } = useParams();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [action, setAction] = useState<"VIEW" | "APPROVE" | "REJECT">("VIEW");
  const [note, setNote] = useState("");
  const [resultReason, setResultReason] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [files, setFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [showIntegrationUpload, setShowIntegrationUpload] = useState(false);

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files?.length) return;
    
    setUploading(true);
    const formData = new FormData();
    formData.append("file", e.target.files[0]);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      if (res.ok) {
        const data = await res.json();
        setAttachments(prev => [...prev, data]);
        toast.success("Dosya yüklendi");
      } else {
        toast.error("Dosya yüklenemedi");
      }
    } catch (error) {
      toast.error("Yükleme hatası");
    } finally {
      setUploading(false);
    }
  };

  const removeAttachment = (index: number) => {
    setAttachments(prev => prev.filter((_, i) => i !== index));
  };

  const fetchData = async () => {
    try {
      const res = await fetch(`/api/portal/reconciliation/${token}`);
      if (res.ok) {
        const json = await res.json();
        setData(json);
      } else {
        toast.error("Veri alınamadı");
      }
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleResponse = async (responseAction: "APPROVE" | "REJECT") => {
    setSubmitting(true);
    try {
        const res = await fetch(`/api/portal/reconciliation/${token}`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
                action: responseAction,
                note: note,
                resultReason: resultReason,
                attachments: attachments
            })
        });
        if (res.ok) {
            toast.success("Yanıtınız başarıyla kaydedildi.");
            fetchData();
            setAction("VIEW");
        } else {
            const err = await res.json();
            toast.error(err.error || "Hata oluştu");
        }
    } catch (e) {
        toast.error("Bir hata oluştu");
    } finally {
        setSubmitting(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!data) return;
    try {
      toast.loading("PDF hazırlanıyor...", { id: "pdf-gen" });
      await generateReconciliationPDF(data);
      toast.dismiss("pdf-gen");
      toast.success("PDF indirildi");
    } catch (e) {
      toast.dismiss("pdf-gen");
      toast.error("PDF oluşturulurken hata oluştu");
      console.error(e);
    }
  };

  const REASONS = [
    "Mutabıkız.",
    "Telefonda Mutabakat yapıldı. Mutabıkız.",
    "Farklar Belirlendi. Mutabıkız.",
    "Farklar Belirlendi. Mutabık değiliz.",
    "Mutabık değiliz.",
    "Karşı firmaya ulaşılamıyor.",
    "Karşı firma mutabakata cevap vermiyor.",
    "Karşı firma ekstresini göndermiyor.",
    "Karşı firmanın kabul etmediği faturalarımız var.",
    "Bizim kabul etmediğimiz faturalar var.",
    "Bu firma ile mutabakat yapılmayacak.",
    "Mutabakat çalışması devam ediyor.",
    "Fark tolerans limiti içerisinde.",
    "Diğer."
  ];

  const deadline = data ? new Date(new Date(data.createdAt).getTime() + 7 * 24 * 60 * 60 * 1000) : null;

  if (loading) return <div className="flex h-screen items-center justify-center text-slate-500">Yükleniyor...</div>;
  if (!data) return <div className="flex h-screen items-center justify-center text-slate-500">Mutabakat bulunamadı veya link geçersiz.</div>;

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-slate-900 py-8 px-4 sm:px-6 lg:px-8 print:bg-white print:p-0">
      <div className="max-w-[210mm] mx-auto space-y-6 print:max-w-none">
        
        {/* Actions Bar (Hidden in Print) */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-4 print:hidden">
          <div className="text-sm text-slate-500">
            <span className="font-semibold text-slate-700 dark:text-slate-300">İşlem ID:</span> {data.id.slice(0, 8)}
          </div>
          <button 
            onClick={handleDownloadPDF}
            className="flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm"
          >
            <FileDown size={18} />
            Mektubu İndir
          </button>
        </div>

        {/* A4 Paper Container */}
        <div className="bg-white text-slate-900 shadow-2xl print:shadow-none p-[20mm] min-h-[297mm] relative flex flex-col">
          
          {/* Status Watermark/Banner */}
          {data.status !== "PENDING" && (
            <div className={`absolute top-0 right-0 left-0 p-4 text-center font-bold text-white uppercase tracking-widest ${
              data.status === "APPROVED" ? "bg-green-600/90" : "bg-red-600/90"
            } print:hidden`}>
              {data.status === "APPROVED" ? "MUTABIKIZ" : "MUTABIK DEĞİLİZ"}
              <div className="text-xs font-normal normal-case opacity-90 mt-1">
                İşlem Tarihi: {data.respondedAt ? new Date(data.respondedAt).toLocaleString("tr-TR") : "-"}
              </div>
            </div>
          )}

          {/* Header */}
          <div className="flex justify-between items-start mb-12 pt-8">
            <div className="w-1/2">
              {data.sender.stampUrl ? (
                <img src={data.sender.stampUrl} alt="Logo" className="h-20 object-contain mb-4" />
              ) : (
                <h1 className="text-2xl font-bold text-slate-900 mb-2">{data.sender.name}</h1>
              )}
              <div className="text-sm text-slate-600 space-y-1">
                <p>{data.sender.address}</p>
                <div className="flex gap-4">
                  <p>Vergi Dairesi: {data.sender.taxOffice || "-"}</p>
                  <p>VKN: {data.sender.taxNumber}</p>
                </div>
                {(data.sender.phone || data.sender.email || data.sender.web) && (
                  <div className="flex gap-4 flex-wrap">
                    {data.sender.phone && <p>Tel: {data.sender.phone}</p>}
                    {data.sender.email && <p>E-posta: {data.sender.email}</p>}
                    {data.sender.web && <p>Web: {data.sender.web}</p>}
                  </div>
                )}
              </div>
            </div>
            <div className="text-right">
              <h2 className="text-xl font-bold text-slate-900 mb-2">MUTABAKAT MEKTUBU</h2>
              <p className="text-sm text-slate-600">Tarih: {new Date(data.createdAt).toLocaleDateString("tr-TR")}</p>
              <p className="text-sm text-slate-600">Dönem: {data.period}</p>
              {deadline && (
                 <p className="text-sm font-bold text-red-600 mt-2">
                    Son Geçerlilik: {deadline.toLocaleDateString("tr-TR")}
                 </p>
              )}
            </div>
          </div>

          {/* Receiver Info */}
          <div className="mb-8 bg-slate-50 p-6 rounded-lg border border-slate-200">
            <h3 className="text-sm font-bold text-slate-500 uppercase tracking-wider mb-2">SAYIN MUHATAP</h3>
            <h2 className="text-lg font-bold text-slate-900 mb-1">{data.receiver.name}</h2>
            <p className="text-sm text-slate-600">VKN: {data.receiver.taxNumber}</p>
            {data.receiver.taxOffice && <p className="text-sm text-slate-600">Vergi Dairesi: {data.receiver.taxOffice}</p>}
          </div>

          {/* Letter Body */}
          <div className="mb-8 text-slate-800 leading-relaxed">
            <p className="mb-6">
              {data.type === "BAKIYESIZ" ? (
                <span>
                  Şirketimiz kayıtlarına göre <strong>{data.period}</strong> tarihi itibariyle bakiyeniz bulunmamaktadır.
                </span>
              ) : (
                <span>
                  Şirketimiz kayıtlarına göre <strong>{data.period}</strong> tarihi itibariyle cari hesap bakiyeniz aşağıda belirtilmiştir.
                </span>
              )}
            </p>
            <p>
              Mutabakat durumunuzu aşağıdaki tablonun altında yer alan butonlar aracılığıyla bildirmenizi rica ederiz.
            </p>
          </div>

          {/* Statement Table */}
          <div className="mb-8">
            <table className="w-full border-collapse text-sm">
              <thead>
                <tr className="bg-slate-100 border-b-2 border-slate-200">
                  <th className="py-2 px-4 text-left font-semibold text-slate-700">Açıklama</th>
                  <th className="py-2 px-4 text-left font-semibold text-slate-700">Dönem</th>
                  <th className="py-2 px-4 text-right font-semibold text-slate-700">Tutar</th>
                  <th className="py-2 px-4 text-center font-semibold text-slate-700">Para Birimi</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-b border-slate-100">
                  <td className="py-3 px-4 text-slate-700">
                    {data.type === "BAKIYESIZ" ? "Bakiyesiz Mutabakat" : `${data.type} Bakiyesi`}
                  </td>
                  <td className="py-3 px-4 text-slate-700">{data.period}</td>
                  <td className="py-3 px-4 text-right font-mono font-bold text-slate-900 text-lg">
                    {new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2 }).format(data.amount)}
                  </td>
                  <td className="py-3 px-4 text-center text-slate-700">{data.currency}</td>
                </tr>
              </tbody>
              <tfoot>
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={2} className="py-3 px-4 text-slate-900 text-right">TOPLAM BAKİYE:</td>
                  <td className="py-3 px-4 text-right text-slate-900 text-xl">
                    {new Intl.NumberFormat('tr-TR', { style: 'currency', currency: data.currency }).format(data.amount)}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>

          {/* Notes */}
          {data.notes && (
            <div className="mb-8 p-4 bg-yellow-50 border border-yellow-100 rounded text-sm text-yellow-800">
              <strong>Not:</strong> {data.notes}
            </div>
          )}

          {/* Signature Area */}
          <div className="mt-auto flex justify-between pt-12 border-t border-slate-200">
            <div className="text-center w-1/3 flex flex-col items-center">
              <p className="font-bold text-slate-900 mb-4">DÜZENLEYEN</p>
              <div className="h-24 flex items-center justify-center mb-4">
                {data.sender.signatureUrl && (
                  <img src={data.sender.signatureUrl} alt="Signature" className="max-h-full object-contain" />
                )}
              </div>
              <p className="text-sm text-slate-600">{data.sender.name}</p>
              <p className="text-xs text-slate-400">İmza / Kaşe</p>
            </div>
            <div className="text-center w-1/3">
              <p className="font-bold text-slate-900 mb-12">MUTABIKIZ / MUTABIK DEĞİLİZ</p>
              <p className="text-sm text-slate-600">{data.receiver.name}</p>
              <p className="text-xs text-slate-400">İmza / Kaşe</p>
            </div>
          </div>

          {/* Response Section (Inside Paper but interactive) */}
          <div className="mt-12 pt-8 border-t-2 border-dashed border-slate-300 print:hidden">
             {/* Response Status Display */}
             {(data.status !== "PENDING" || data.resultReason) && (
                <div className="bg-slate-50 p-4 rounded-lg border border-slate-200 text-sm mb-6">
                    <div className="flex justify-between items-start mb-2">
                        <strong className="text-slate-700">İşlem Özeti:</strong>
                        {data.viewedByAdminAt && (
                            <span className="flex items-center gap-1 text-[10px] font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">
                                <ShieldCheck size={10} /> Firma Tarafından Görüldü
                            </span>
                        )}
                    </div>
                    <div className="flex flex-col gap-1">
                        <span className="text-slate-900 font-bold">{data.resultReason || (data.status === "APPROVED" ? "Mutabıkız." : "Mutabık değiliz.")}</span>
                        {data.responseNote && <span className="text-slate-600 italic">"{data.responseNote}"</span>}
                    </div>
                </div>
            )}

            {data.status === "PENDING" && action === "VIEW" && (
                <div className="flex flex-col gap-8 items-center py-8">
                    <h3 className="text-xl font-bold text-slate-800">Lütfen Mutabakat Durumunuzu Seçin</h3>
                    
                    {data.allowCustomerUploads && (
                        <div className="w-full max-w-md mb-4 p-4 bg-blue-50/50 rounded-xl border border-blue-100 border-dashed">
                            <p className="text-sm text-blue-700 mb-3 flex items-center justify-center gap-2 font-medium">
                                <FileText size={16} />
                                Karşılaştırma için mizan/ekstrenizi yükleyebilirsiniz
                            </p>
                            <div className="flex flex-col gap-3">
                                <label className="cursor-pointer">
                                    <div className="flex items-center justify-center gap-2 py-3 px-4 bg-white border-2 border-dashed border-blue-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-all text-blue-600">
                                        <Upload size={20} />
                                        <span className="font-bold">{uploading ? "Yükleniyor..." : "Dosya Yükle (Excel/PDF)"}</span>
                                    </div>
                                    <input 
                                        type="file" 
                                        className="hidden" 
                                        accept=".xlsx,.xls,.pdf,.csv"
                                        onChange={handleFileUpload}
                                        disabled={uploading}
                                    />
                                </label>
                                {attachments.length > 0 && (
                                    <div className="space-y-2">
                                        {attachments.map((file, i) => (
                                            <div key={i} className="flex items-center justify-between p-2 bg-white rounded text-xs border border-blue-100 shadow-sm">
                                                <span className="truncate max-w-[250px] font-medium text-slate-700">{file.name}</span>
                                                <button onClick={() => removeAttachment(i)} className="text-red-500 hover:text-red-700 p-1">
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    <div className="flex gap-8">
                        <button 
                            onClick={() => {
                                setResultReason("Mutabıkız.");
                                setAction("APPROVE");
                            }}
                            className="group flex flex-col items-center gap-4 transition-all hover:scale-105"
                        >
                            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-green-500 to-green-600 shadow-xl flex items-center justify-center group-hover:shadow-green-500/30 transition-shadow">
                                <Check size={64} className="text-white" strokeWidth={3} />
                            </div>
                            <span className="text-2xl font-bold text-green-600">Mutabıkız</span>
                        </button>

                        <button 
                            onClick={() => {
                                setResultReason("Mutabık Değiliz.");
                                setAction("REJECT");
                            }}
                            className="group flex flex-col items-center gap-4 transition-all hover:scale-105"
                        >
                            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-red-500 to-red-600 shadow-xl flex items-center justify-center group-hover:shadow-red-500/30 transition-shadow">
                                <X size={64} className="text-white" strokeWidth={3} />
                            </div>
                            <span className="text-2xl font-bold text-red-600">Mutabık Değiliz</span>
                        </button>
                    </div>
                </div>
            )}

            {/* Approve Form (Confirmation) */}
            {action === "APPROVE" && (
                 <div className="bg-green-50 p-6 rounded-xl border border-green-100 max-w-2xl mx-auto text-center">
                    <div className="mb-6">
                        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                            <Check size={32} className="text-green-600" />
                        </div>
                        <h3 className="text-lg font-bold text-green-800">Mutabık olduğunuzu onaylıyor musunuz?</h3>
                        <p className="text-green-600 text-sm mt-2">Bu işlem geri alınamaz.</p>
                    </div>
                    <div className="flex gap-3 justify-center">
                        <button
                            onClick={() => handleResponse("APPROVE")}
                            disabled={submitting}
                            className="px-8 py-3 bg-green-600 text-white rounded-lg font-bold hover:bg-green-700 disabled:opacity-50 transition-colors shadow-lg shadow-green-600/20"
                        >
                            {submitting ? "İşleniyor..." : "Evet, Onaylıyorum"}
                        </button>
                        <button
                            onClick={() => setAction("VIEW")}
                            className="px-6 py-3 bg-white border border-green-200 rounded-lg font-medium hover:bg-green-50 text-green-700 transition-colors"
                        >
                            Vazgeç
                        </button>
                    </div>
                 </div>
            )}

            {/* Reject Form */}
            {action === "REJECT" && (
                <div className="bg-red-50 p-6 rounded-xl border border-red-100 max-w-2xl mx-auto">
                    <div className="flex justify-between items-center mb-6">
                        <h3 className="font-bold text-red-700 flex items-center gap-2 text-lg">
                            <AlertCircle size={24} />
                            Mutabakatsızlık Bildirimi
                        </h3>
                        <button onClick={() => setAction("VIEW")} className="text-red-500 hover:text-red-700 font-bold text-sm">
                            DEĞİŞTİR
                        </button>
                    </div>

                    <div className="space-y-4 mb-6">
                         <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Red Nedeni</label>
                            <select 
                                value={resultReason} 
                                onChange={(e) => setResultReason(e.target.value)}
                                className="w-full p-3 rounded-lg border border-red-200 bg-white text-slate-900 focus:ring-2 focus:ring-red-500 outline-none"
                            >
                                {REASONS.filter(r => !r.includes("Mutabıkız")).map(r => (
                                    <option key={r} value={r}>{r}</option>
                                ))}
                            </select>
                         </div>

                         <div>
                            <label className="block text-sm font-semibold text-slate-700 mb-2">Açıklama / Notunuz</label>
                            <textarea
                                value={note}
                                onChange={(e) => setNote(e.target.value)}
                                placeholder="Lütfen bakiyenizdeki farkın sebebini ve kendi kayıtlarınızdaki bakiyeyi belirtiniz..."
                                className="w-full p-3 rounded-lg border border-red-200 bg-white min-h-[100px] text-slate-900 focus:ring-2 focus:ring-red-500 outline-none"
                            />
                         </div>

                         {data.allowCustomerUploads && (
                            <div className="p-4 bg-white rounded-lg border border-red-100 border-dashed">
                                <p className="text-sm text-slate-600 mb-3 flex items-center gap-2">
                                    <FileText size={16} className="text-blue-500" />
                                    Karşılaştırma için kendi mizan/ekstrenizi yükleyebilirsiniz:
                                </p>
                                <div className="flex items-center gap-3">
                                    <label className="flex-1 cursor-pointer">
                                        <div className="flex items-center justify-center gap-2 py-2 px-4 border-2 border-dashed border-slate-200 rounded-lg hover:border-blue-400 hover:bg-blue-50 transition-all text-slate-500 hover:text-blue-600">
                                            <Upload size={18} />
                                            <span className="text-sm font-medium">{uploading ? "Yükleniyor..." : "Dosya Seç (Excel/PDF)"}</span>
                                        </div>
                                        <input 
                                            type="file" 
                                            className="hidden" 
                                            accept=".xlsx,.xls,.pdf,.csv"
                                            onChange={handleFileUpload}
                                            disabled={uploading}
                                        />
                                    </label>
                                </div>
                                {attachments.length > 0 && (
                                    <div className="mt-3 space-y-2">
                                        {attachments.map((file, i) => (
                                            <div key={i} className="flex items-center justify-between p-2 bg-slate-50 rounded text-xs border border-slate-100">
                                                <span className="truncate max-w-[200px]">{file.name}</span>
                                                <button onClick={() => removeAttachment(i)} className="text-red-500 hover:text-red-700">
                                                    <X size={14} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                         )}
                    </div>

                    <div className="flex gap-3">
                        <button
                            onClick={() => handleResponse("REJECT")}
                            disabled={!note || submitting}
                            className="flex-1 bg-red-600 text-white py-3 rounded-lg font-bold hover:bg-red-700 disabled:opacity-50 transition-colors shadow-lg shadow-red-600/20"
                        >
                            {submitting ? "Gönderiliyor..." : "Red Bildirimini Gönder"}
                        </button>
                        <button
                            onClick={() => setAction("VIEW")}
                            className="px-6 py-3 bg-white border border-slate-200 rounded-lg font-medium hover:bg-slate-50 text-slate-700 transition-colors"
                        >
                            İptal
                        </button>
                    </div>
                </div>
            )}
          </div>

        </div>

        {/* Footer Info */}
        <div className="text-center text-xs text-slate-400 pb-8 print:hidden">
            <div className="flex items-center justify-center gap-2 mb-2">
                <ShieldCheck size={14} />
                Bu işlem 256-bit SSL ile şifrelenmektedir.
            </div>
            <p>IP Adresiniz ve işlem zamanı kayıt altına alınmaktadır.</p>
        </div>
      </div>
    </div>
  );
}
