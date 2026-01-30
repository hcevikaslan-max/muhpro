
import jsPDF from "jspdf";
import "jspdf-autotable";
import { UserOptions } from "jspdf-autotable";

interface jsPDFWithAutoTable extends jsPDF {
  autoTable: (options: UserOptions) => jsPDF;
  lastAutoTable: {
    finalY: number;
  };
}

interface ReconciliationData {
  id: string;
  type: string;
  period: string;
  amount: number;
  currency: string;
  status: string;
  createdAt: string | Date;
  notes?: string;
  template?: {
    shortName: string;
    intro: string;
    notes: string[];
  };
  sender: {
    name: string;
    taxNumber: string;
    taxOffice?: string | null;
    address?: string | null;
    tradeRegistryNo?: string | null;
    mersisNo?: string | null;
    phone?: string | null;
    email?: string | null;
    web?: string | null;
    logo?: string | null; // Base64 or URL
    stampUrl?: string | null;
    signatureUrl?: string | null;
  };
  receiver: {
    name: string;
    taxNumber: string;
    taxOffice?: string | null;
  };
}

export const generateReconciliationPDF = async (reconciliation: ReconciliationData) => {
  const doc = new jsPDF();
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();

  // Helper to fetch image
  const getImageData = async (url: string): Promise<string> => {
    try {
      const response = await fetch(url);
      const blob = await response.blob();
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    } catch (e) {
      console.error("Image load failed", e);
      return "";
    }
  };

  // Add Logo if exists (Common for both layouts)
  if (reconciliation.sender.logo) {
    const logoData = await getImageData(reconciliation.sender.logo);
    if (logoData) {
      doc.addImage(logoData, "PNG", 14, 10, 30, 15);
    }
  }

  // --- TEMPLATE LAYOUT (LETTER STYLE) ---
  if (reconciliation.template) {
    // Title Box
    doc.setDrawColor(0);
    doc.setLineWidth(0.5);
    doc.rect(pageWidth / 2 - 40, 15, 80, 20);
    
    doc.setFontSize(14);
    doc.setFont("helvetica", "bold");
    doc.text("MUTABAKAT MEKTUBU", pageWidth / 2, 25, { align: "center" });
    doc.setFontSize(10);
    doc.setFont("helvetica", "normal");
    doc.text(`Referans Kodu: ${reconciliation.id.substring(0, 8).toUpperCase()}`, pageWidth / 2, 32, { align: "center" });

    // QR Code Placeholder (Right)
    doc.rect(pageWidth - 30, 15, 20, 20);
    doc.setFontSize(8);
    doc.text("QR CODE", pageWidth - 20, 27, { align: "center" });

    let yPos = 50;

    // Date
    doc.setFontSize(10);
    doc.setFont("helvetica", "bold");
    const dateStr = new Date().toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
    doc.text(`TARİH: ${dateStr}`, pageWidth - 14, yPos, { align: "right" });

    // Receiver Name
    doc.text(`Sayın, ${reconciliation.receiver.name}`, 14, yPos);
    
    yPos += 15;

    // Intro Text
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    
    const currencyFormatter = new Intl.NumberFormat('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const amountStr = currencyFormatter.format(reconciliation.amount);
    
    let intro = reconciliation.template.intro || "";
    intro = intro
        .replace(/%DONEM%/g, reconciliation.period)
        .replace(/%TUTAR%/g, amountStr)
        .replace(/%PARABIRIMI%/g, reconciliation.currency || "TL")
        .replace(/%BORCALACAK%/g, "Bakiyesi"); // Default to Bakiyesi if generic

    const splitIntro = doc.splitTextToSize(intro, pageWidth - 28);
    doc.text(splitIntro, 14, yPos);
    
    yPos += (splitIntro.length * 5) + 10;

    // Notes Header
    doc.setFont("helvetica", "bold");
    doc.setFontSize(12);
    doc.setTextColor(30, 58, 138); // Blue
    doc.text("Mutabakat Notları", 14, yPos);
    doc.line(14, yPos + 2, 60, yPos + 2); // Underline
    doc.setTextColor(0, 0, 0); // Reset

    yPos += 10;

    // Notes List
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    if (reconciliation.template.notes && reconciliation.template.notes.length > 0) {
        reconciliation.template.notes.forEach((note, index) => {
            const noteText = `${index + 1}. ${note}`;
            const splitNote = doc.splitTextToSize(noteText, pageWidth - 28);
            
            // Check page break
            if (yPos + (splitNote.length * 5) > pageHeight - 40) {
              doc.addPage();
              yPos = 20;
            }

            doc.text(splitNote, 14, yPos);
            yPos += (splitNote.length * 5) + 2;
        });
    }

    // Footer (Signature & Company Info)
    // Ensure footer is at bottom or after content
    let footerY = Math.max(yPos + 20, pageHeight - 70);
    if (footerY > pageHeight - 40) {
      doc.addPage();
      footerY = 40;
    }
    
    // Line
    doc.setLineWidth(1);
    doc.line(14, footerY, pageWidth - 14, footerY);
    footerY += 10;

    // Signature Area
    doc.setFont("helvetica", "bold");
    doc.text(reconciliation.sender.name, 14, footerY);
    
    // Company Details
    doc.setFontSize(9);
    doc.setFont("helvetica", "normal");
    let detailsY = footerY + 15;
    
    if (reconciliation.sender.tradeRegistryNo) {
        doc.text(`Ticaret Sicil Numarası: ${reconciliation.sender.tradeRegistryNo}`, 14, detailsY);
        detailsY += 5;
    }
    if (reconciliation.sender.mersisNo) {
      doc.text(`Mersis No: ${reconciliation.sender.mersisNo}`, 14, detailsY);
      detailsY += 5;
    }
    if (reconciliation.sender.address) {
        const splitAddress = doc.splitTextToSize(`Adres: ${reconciliation.sender.address}`, pageWidth / 2);
        doc.text(splitAddress, 14, detailsY);
    }

  } 
  // --- DEFAULT TABLE LAYOUT (OLD) ---
  else {
    // Title
    doc.setFontSize(20);
    doc.setTextColor(40, 40, 40);
    doc.text("MUTABAKAT MEKTUBU", pageWidth / 2, 25, { align: "center" });

    // Company Info (Sender)
    doc.setFontSize(12);
    doc.setFont("helvetica", "bold");
    doc.text("GÖNDEREN BİLGİLERİ", 14, 40);
    doc.setFont("helvetica", "normal");
    doc.text(`Şirket: ${reconciliation.sender.name}`, 14, 48);
    doc.text(`VKN/TCKN: ${reconciliation.sender.taxNumber}`, 14, 54);
    doc.text(`Vergi Dairesi: ${reconciliation.sender.taxOffice || "-"}`, 14, 60);

    // Company Info (Receiver)
    doc.setFont("helvetica", "bold");
    doc.text("ALICI BİLGİLERİ", 14, 80);
    doc.setFont("helvetica", "normal");
    doc.text(`Şirket: ${reconciliation.receiver.name}`, 14, 88);
    doc.text(`VKN/TCKN: ${reconciliation.receiver.taxNumber}`, 14, 94);
    doc.text(`Vergi Dairesi: ${reconciliation.receiver.taxOffice || "-"}`, 14, 100);

    // Reconciliation Details Table
    (doc as unknown as jsPDFWithAutoTable).autoTable({
      startY: 120,
      head: [["Detay", "Bilgi"]],
      body: [
        ["Mutabakat Türü", `${reconciliation.type} Mutabakatı`],
        ["Dönem", reconciliation.period],
        ["Tutar", new Intl.NumberFormat('tr-TR', { style: 'currency', currency: 'TRY' }).format(reconciliation.amount)],
        ["Durum", reconciliation.status === "APPROVED" ? "Onaylandı" : reconciliation.status === "REJECTED" ? "Reddedildi" : "Bekliyor"],
        ["Oluşturulma Tarihi", new Date(reconciliation.createdAt).toLocaleDateString('tr-TR')],
      ],
      theme: "striped",
      headStyles: { fillColor: [59, 130, 246] },
    });

    const lastAutoTable = (doc as unknown as jsPDFWithAutoTable).lastAutoTable;

    // Notes section
    if (reconciliation.notes) {
      const finalY = lastAutoTable.finalY + 20;
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Notlar:", 14, finalY);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(10);
      doc.text(reconciliation.notes, 14, finalY + 7);
    }
  }

  doc.save(`mutabakat-${reconciliation.id}.pdf`);
};
