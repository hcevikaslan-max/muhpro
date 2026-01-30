import { NextResponse } from "next/server";
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import prisma from "@/lib/prisma";
import PizZip from "pizzip";
import Docxtemplater from "docxtemplater";
import { PDFDocument, rgb, StandardFonts } from "pdf-lib";
import mammoth from "mammoth";
import { jsPDF } from "jspdf";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || !session.user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { id } = await params;
    const { searchParams } = new URL(req.url);
    const type = searchParams.get("type") as "personnel" | "kep";
    const format = searchParams.get("format") || "pdf";

    if (!type || (type !== "personnel" && type !== "kep")) {
      return NextResponse.json({ error: "Geçersiz sözleşme tipi." }, { status: 400 });
    }

    // Get personnel data
    const personnel = await prisma.personnel.findUnique({
      where: { id },
      include: {
        company: {
          include: {
            branches: true
          }
        }
      }
    });

    if (!personnel) {
      return NextResponse.json({ error: "Personel bulunamadı." }, { status: 404 });
    }

    // Find the template (Priority: Global Template > Branch URL)
    let templateUrl = null;
    let mimeType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
    let buffer: Buffer | null = null;

    // 1. Try Global Templates
    const templateName = type === "personnel" ? "Personel İş Sözleşmesi" : "KEP Başvuru Formu";
    const globalTemplate = await prisma.documentTemplate.findFirst({
      where: { name: templateName, companyId: null }
    });

    if (globalTemplate) {
      templateUrl = globalTemplate.content;
      const base64Data = templateUrl.includes(",") ? templateUrl.split(",")[1] : templateUrl;
      mimeType = templateUrl.includes(";") ? templateUrl.split(";")[0].split(":")[1] : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
      buffer = Buffer.from(base64Data, "base64");
    } else {
      // 2. Try Branch Templates (Legacy)
      const branches = personnel.company.branches;
      if (branches && branches.length > 0) {
        const branch = branches.find(b => b.branchCode === personnel.branchCode) || branches[0];
        templateUrl = type === "personnel" ? branch.personnelContractUrl : branch.kepContractUrl;
        
        if (templateUrl) {
          const base64Data = templateUrl.includes(",") ? templateUrl.split(",")[1] : templateUrl;
          mimeType = templateUrl.includes(";") ? templateUrl.split(";")[0].split(":")[1] : "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
          buffer = Buffer.from(base64Data, "base64");
        }
      }
    }

    if (!buffer) {
      return NextResponse.json({ error: "Sözleşme taslağı bulunamadı. Lütfen önce şablon yükleyin." }, { status: 404 });
    }

    // Data for placeholders - matching the parameter guide
    const data = {
      // Personel Bilgileri
      personnel_name: personnel.name || "",
      personnel_tc: personnel.tcNo || "",
      phone: personnel.phone || "",
      address: personnel.address || "",
      iban: personnel.iban || "",
      startdate: personnel.startDate ? new Date(personnel.startDate).toLocaleDateString("tr-TR") : "",
      salary: personnel.salary?.toLocaleString("tr-TR") + " TL" || "",
      position: personnel.position || "",
      department: personnel.department || "",
      father_name: personnel.fatherName || "",
      birth_place: personnel.birthPlace || "",
      birth_date: "", // Veritabanında yok
      education: personnel.education || "",
      gender: personnel.gender || "",
      marital_status: personnel.maritalStatus || "",
      contract_date: personnel.contractDate ? new Date(personnel.contractDate).toLocaleDateString("tr-TR") : "",
      
      // Firma Bilgileri
      company_name: personnel.company.name || "",
      company_tax_no: personnel.company.taxNumber || "", // Assuming taxNumber exists
      company_address: personnel.company.address || "",
      branch_name: personnel.company.branches.find(b => b.branchCode === personnel.branchCode)?.name || "",
      branch_address: personnel.company.branches.find(b => b.branchCode === personnel.branchCode)?.address || "",
      branch_phone: "", // Veritabanında yok
      
      // Diğer
      today: new Date().toLocaleDateString("tr-TR"),
      
      // Legacy support (keeping old field names for backward compatibility)
      name: personnel.name || "",
      tcNo: personnel.tcNo || "",
      startDate: personnel.startDate ? new Date(personnel.startDate).toLocaleDateString("tr-TR") : "",
    };

    // Check for missing critical fields
    const missingFields = [];
    if (!personnel.name) missingFields.push("Ad Soyad");
    if (!personnel.tcNo) missingFields.push("TC Kimlik No");
    if (!personnel.startDate) missingFields.push("Giriş Tarihi");
    if (!personnel.salary) missingFields.push("Maaş");
    
    // We don't block generation, but we could provide this info if needed.
    // However, if the user wants to "define errors", they might want to know why a contract might be incomplete.

    // Support uppercase versions
    const templateData: any = { ...data };
    Object.keys(data).forEach(key => {
      templateData[key.toUpperCase()] = data[key as keyof typeof data];
    });

    // Add metadata about missing fields to template data just in case
    templateData.MISSING_FIELDS = missingFields.join(", ");

    let outputBuffer: Buffer;
    let contentType: string;
    let extension: string;

    if (mimeType.includes("wordprocessingml.document") || mimeType.includes("msword")) {
      // Process Word template
      let doc;
      try {
        const zip = new PizZip(buffer);
        doc = new Docxtemplater(zip, {
          paragraphLoop: true,
          linebreaks: true,
          delimiters: {
            start: "[",
            end: "]",
          },
        });
      } catch (zipError) {
        console.error("Word template zip error:", zipError);
        const isLegacyDoc = mimeType.includes("msword") || (templateUrl && templateUrl.toLowerCase().includes(".doc") && !templateUrl.toLowerCase().includes(".docx"));
        return NextResponse.json({ 
          error: isLegacyDoc 
            ? "Word dosyası okunamadı. .doc (eski format) dosyaları doğrudan işlenemeyebilir. Lütfen taslağı Word'de açıp 'Farklı Kaydet' diyerek .docx olarak kaydedin ve tekrar yükleyin."
            : "Word dosyası okunamadı. Taslağın geçerli bir .docx veya .doc dosyası olduğundan emin olun.",
          details: zipError instanceof Error ? zipError.message : "Zip error"
        }, { status: 400 });
      }

      try {
        doc.render(templateData);
      } catch (renderError: any) {
        console.error("Word template render error:", renderError);
        const errorDetails = renderError.properties?.errors?.map((e: any) => e.message).join(", ") || renderError.message;
        return NextResponse.json({ 
          error: "Sözleşme taslağı işlenirken hata oluştu. Taslak içindeki kodları (örn: [NAME]) kontrol edin.",
          details: errorDetails
        }, { status: 400 });
      }

      const docxBuffer = doc.getZip().generate({
        type: "nodebuffer",
        compression: "DEFLATE",
      });

      if (format === "pdf") {
        // Convert docx to PDF using mammoth and jspdf (simplified)
        const { value: html } = await mammoth.convertToHtml({ buffer: docxBuffer });
        
        const doc = new jsPDF();
        
        // Add Company Logo if available
        if (personnel.company.stampUrl) {
          try {
            let logoData = personnel.company.stampUrl;
            // If it's a remote URL, fetch it and convert to base64
            if (!logoData.startsWith("data:")) {
              try {
                // Determine if it's a relative path or absolute URL
                const fetchUrl = logoData.startsWith("http") 
                  ? logoData 
                  : `${req.headers.get("origin") || "http://localhost:3000"}${logoData}`;
                
                const response = await fetch(fetchUrl);
                if (response.ok) {
                  const arrayBuffer = await response.arrayBuffer();
                  const buffer = Buffer.from(arrayBuffer);
                  const mimeType = logoData.toLowerCase().endsWith(".png") ? "image/png" : "image/jpeg";
                  logoData = `data:${mimeType};base64,${buffer.toString("base64")}`;
                  
                  // Add image to PDF (Top Left)
                  doc.addImage(logoData, mimeType === "image/png" ? "PNG" : "JPEG", 15, 10, 30, 15);
                }
              } catch (fetchErr) {
                console.error("Logo fetch error:", fetchErr);
              }
            } else {
               // Already base64
               doc.addImage(logoData, "PNG", 15, 10, 30, 15);
            }
          } catch (e) {
            console.error("Failed to add logo to PDF:", e);
          }
        }

        // Remove HTML tags for a simple text PDF
        const plainText = html.replace(/<[^>]*>/g, " ").replace(/\s\s+/g, " ").trim();
        
        // Split text to fit page width
        const splitText = doc.splitTextToSize(plainText, 180);
        
        // Basic multi-page support
        let cursorY = personnel.company.stampUrl ? 35 : 20; // Start lower if logo exists
        const pageHeight = doc.internal.pageSize.getHeight();
        
        splitText.forEach((line: string) => {
          if (cursorY > pageHeight - 20) {
            doc.addPage();
            cursorY = 20;
          }
          doc.text(line, 15, cursorY);
          cursorY += 7; // Line height
        });
        
        outputBuffer = Buffer.from(doc.output("arraybuffer"));
        contentType = "application/pdf";
        extension = "pdf";
      } else {
        outputBuffer = docxBuffer;
        contentType = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";
        extension = "docx";
      }
    } else if (mimeType.includes("pdf")) {
      // Process PDF template (overlay text)
      try {
        const pdfDoc = await PDFDocument.load(buffer);
        const pages = pdfDoc.getPages();
        const firstPage = pages[0];
        const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
        
        // Note: This is a very basic replacement. For PDF, we usually need form fields.
        // If the PDF doesn't have form fields, we can't easily find and replace text.
        // For now, we'll just return the original PDF if it's not easily fillable.
        
        outputBuffer = Buffer.from(await pdfDoc.save());
        contentType = "application/pdf";
        extension = "pdf";
      } catch (pdfError) {
        console.error("PDF template load error:", pdfError);
        return NextResponse.json({ 
          error: "PDF dosyası okunamadı. Taslağın geçerli ve şifresiz bir PDF olduğundan emin olun.",
          details: pdfError instanceof Error ? pdfError.message : "PDF error"
        }, { status: 400 });
      }
    } else {
      return NextResponse.json({ error: "Desteklenmeyen dosya formatı." }, { status: 400 });
    }

    const filename = `${personnel.name.replace(/\s+/g, "_")}_${type === "personnel" ? "Sozlesme" : "KEP"}.${extension}`;

    return new Response(outputBuffer, {
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `attachment; filename="${filename}"`,
      },
    });

  } catch (error) {
    console.error("Generate contract error:", error);
    return NextResponse.json({ 
      error: "Sözleşme oluşturulurken bir hata oluştu.",
      details: error instanceof Error ? error.message : "Bilinmeyen hata"
    }, { status: 500 });
  }
}
