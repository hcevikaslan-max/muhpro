"use client";

import { useState, useEffect } from "react";
import { X, FileText, CheckCircle, XCircle, Clock, AlertCircle, ArrowLeftRight, Eye, Mail, MessageCircle } from "lucide-react";
import { formatCurrency } from "@/lib/utils";

interface ReconciliationDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  reconciliation: any;
  onUpdate?: () => void;
}

export default function ReconciliationDetailModal({ isOpen, onClose, reconciliation, onUpdate }: ReconciliationDetailModalProps) {
  const [data, setData] = useState<any>(reconciliation);

  useEffect(() => {
    if (isOpen && reconciliation?.id) {
      fetch(`/api/reconciliations/${reconciliation.id}`)
        .then(res => res.json())
        .then(json => {
          setData(json);
          if (onUpdate) onUpdate();
        });
    }
  }, [isOpen, reconciliation?.id]);

  if (!isOpen || !data) return null;

  const ledgerData = Array.isArray(data.ledgerData) ? data.ledgerData : [];
  const statementData = Array.isArray(data.statementData) ? data.statementData : [];
  const comparisonData = data.comparisonData || null;

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "APPROVED": return <CheckCircle size={16} className="text-emerald-500" />;
      case "REJECTED": return <XCircle size={16} className="text-red-500" />;
      default: return <Clock size={16} className="text-amber-500" />;
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case "APPROVED": return "Mutabık";
      case "REJECTED": return "Mutabık Değil";
      default: return "Cevap Bekliyor";
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-4">
            <div className={`p-3 rounded-xl bg-slate-100 dark:bg-slate-800`}>
              <FileText size={24} className="text-blue-600" />
            </div>
            <div>
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">
                {data.receiver?.name}
              </h3>
              <div className="flex items-center gap-2 mt-1">
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{data.type} MUTABAKATI</span>
                <span className="w-1 h-1 bg-slate-300 rounded-full" />
                <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">{data.period} DÖNEMİ</span>
              </div>
            </div>
          </div>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors text-slate-400">
            <X size={20} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8">
          {/* Summary Info */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Durum</p>
              <div className="flex items-center gap-2">
                {getStatusIcon(data.status)}
                <span className="font-bold text-sm">{getStatusText(data.status)}</span>
              </div>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-black text-slate-400 uppercase mb-1">Mutabakat Tutarı</p>
              <p className="font-black text-lg text-blue-600">{formatCurrency(data.amount)}</p>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-black text-slate-400 uppercase mb-1">VKN / TCKN</p>
              <p className="font-bold text-sm">{data.receiver?.taxNumber || "-"}</p>
            </div>
            <div className="p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-slate-100 dark:border-slate-800">
              <p className="text-[10px] font-black text-slate-400 uppercase mb-1">E-Posta</p>
              <p className="font-bold text-sm truncate">{data.receiverEmail || "-"}</p>
            </div>
          </div>

          {/* Communication Status */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black text-slate-400 uppercase">E-Posta Durumu</span>
                <Mail size={14} className={data.emailSentAt ? "text-blue-500" : "text-slate-300"} />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold">
                  {data.emailSentAt ? `Gönderildi: ${new Date(data.emailSentAt).toLocaleString("tr-TR")}` : "Gönderilmedi"}
                </p>
                {data.emailViewedAt && (
                  <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                    <Eye size={10} /> Okundu: {new Date(data.emailViewedAt).toLocaleString("tr-TR")}
                  </p>
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black text-slate-400 uppercase">WhatsApp Durumu</span>
                <MessageCircle size={14} className={data.whatsappSentAt ? "text-green-500" : "text-slate-300"} />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold">
                  {data.whatsappSentAt ? `Gönderildi: ${new Date(data.whatsappSentAt).toLocaleString("tr-TR")}` : "Gönderilmedi"}
                </p>
                {data.whatsappViewedAt && (
                  <p className="text-[10px] text-emerald-600 font-bold flex items-center gap-1">
                    <Eye size={10} /> Okundu: {new Date(data.whatsappViewedAt).toLocaleString("tr-TR")}
                  </p>
                )}
              </div>
            </div>

            <div className="p-4 rounded-2xl border border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black text-slate-400 uppercase">Portal Erişimi</span>
                <FileText size={14} className={data.portalViewedAt ? "text-purple-500" : "text-slate-300"} />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold">
                  {data.portalViewedAt ? `Görüntülendi: ${new Date(data.portalViewedAt).toLocaleString("tr-TR")}` : "Henüz Görüntülenmedi"}
                </p>
                {data.respondedAt && (
                  <p className="text-[10px] text-blue-600 font-bold flex items-center gap-1">
                    <CheckCircle size={10} /> Yanıtlandı: {new Date(data.respondedAt).toLocaleString("tr-TR")}
                  </p>
                )}
                {data.viewedByAdminAt && (
                  <p className="text-[10px] text-slate-500 font-bold flex items-center gap-1">
                    <Eye size={10} /> Sizin tarafınızdan görüldü: {new Date(data.viewedByAdminAt).toLocaleString("tr-TR")}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Excel Data Section */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="font-black text-sm text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-2">
                <ArrowLeftRight size={18} className="text-blue-500" />
                Yüklenen Excel Verileri
              </h4>
              {ledgerData.length === 0 && (
                <span className="text-[10px] font-bold text-slate-400 uppercase">Veri bulunamadı</span>
              )}
            </div>

            {ledgerData.length > 0 ? (
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm">
                <div className="max-h-60 overflow-y-auto">
                  <table className="w-full text-xs text-left">
                    <thead className="sticky top-0 bg-slate-50 dark:bg-slate-800 shadow-sm">
                      <tr>
                        {ledgerData[0] && Object.keys(ledgerData[0]).map((key) => (
                          <th key={key} className="p-3 font-black text-slate-500 uppercase tracking-widest">{key}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {ledgerData.map((row, i) => (
                        <tr key={i} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                          {row && Object.values(row).map((val: any, j) => (
                            <td key={j} className="p-3 font-medium text-slate-600 dark:text-slate-400">
                              {typeof val === 'number' ? val.toLocaleString('tr-TR') : String(val)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-50 dark:bg-slate-800/30 rounded-3xl border-2 border-dashed border-slate-200 dark:border-slate-800">
                <AlertCircle size={32} className="text-slate-300 mx-auto mb-2" />
                <p className="text-slate-500 font-medium">Bu mutabakat için detaylı ekstre verisi yüklenmemiş.</p>
              </div>
            )}
          </div>

          {/* Robot Comparison Result (If exists) */}
          {comparisonData && (
            <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <h4 className="font-black text-sm text-slate-900 dark:text-white uppercase tracking-widest flex items-center gap-2">
                <ArrowLeftRight size={18} className="text-emerald-500" />
                Akıllı Karşılaştırma Sonucu
              </h4>
              <div className="grid grid-cols-3 gap-4">
                <div className="p-4 bg-emerald-50 dark:bg-emerald-900/10 rounded-2xl border border-emerald-100 dark:border-emerald-800/30">
                  <p className="text-[10px] font-black text-emerald-600 uppercase mb-1">Eşleşen Satır</p>
                  <p className="text-2xl font-black text-emerald-700 dark:text-emerald-400">{comparisonData.matched?.length || 0}</p>
                </div>
                <div className="p-4 bg-red-50 dark:bg-red-900/10 rounded-2xl border border-red-100 dark:border-red-800/30">
                  <p className="text-[10px] font-black text-red-600 uppercase mb-1">Farklı Satır</p>
                  <p className="text-2xl font-black text-red-700 dark:text-red-400">{comparisonData.mismatched?.length || 0}</p>
                </div>
                <div className="p-4 bg-blue-50 dark:bg-blue-900/10 rounded-2xl border border-blue-100 dark:border-blue-800/30">
                  <p className="text-[10px] font-black text-blue-600 uppercase mb-1">Toplam Fark</p>
                  <p className="text-2xl font-black text-blue-700 dark:text-blue-400">{formatCurrency(comparisonData.summary?.difference || 0)}</p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/50 rounded-b-2xl flex justify-end">
          <button
            onClick={onClose}
            className="px-8 py-3 bg-slate-900 dark:bg-white dark:text-slate-900 text-white font-black rounded-2xl transition-all hover:scale-105 active:scale-95 shadow-xl"
          >
            KAPAT
          </button>
        </div>
      </div>
    </div>
  );
}
