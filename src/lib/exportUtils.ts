import { LOCAL_LOGO_PATH, OFFICIAL_WEBSITE, PRODUCT_NAME } from '@/lib/utils';

export async function exportBrandedPDF(options: {
  title: string;
  subtitle?: string;
  reference?: string;
  filename: string;
  headers: string[];
  rows: (string | number)[][];
  summaryLines?: { label: string; value: string }[];
}) {
  const [{ default: jsPDF }, { default: autoTable }] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
  ]);

  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Attempt to embed official local logo cleanly without modifying proportions
  try {
    const res = await fetch(LOCAL_LOGO_PATH);
    if (res.ok) {
      const blob = await res.blob();
      const dataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.readAsDataURL(blob);
      });
      doc.addImage(dataUrl, 'PNG', 40, 28, 42, 42);
    }
  } catch {
    // Fallback cleanly without blocking PDF generation
  }

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(57, 44, 53);
  doc.text('LEO Weddings & Celebrations — Demo', 92, 44);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(117, 102, 114);
  doc.text(PRODUCT_NAME, 92, 58);

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.setTextColor(138, 73, 97);
  doc.text(options.title, 40, 96);

  if (options.subtitle || options.reference) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(90, 80, 90);
    doc.text(
      [options.reference ? `Ref: ${options.reference}` : '', options.subtitle || '', `Generated: ${new Date().toLocaleDateString('en-IN')}`]
        .filter(Boolean)
        .join('   |   '),
      40,
      111,
    );
  }

  // Subtle demo watermark
  doc.setFontSize(34);
  doc.setTextColor(235, 224, 229);
  doc.text('DEMONSTRATION COPY', pageWidth / 2, 420, { align: 'center', angle: 35 });

  autoTable(doc, {
    startY: 126,
    head: [options.headers],
    body: options.rows,
    styles: { fontSize: 8.5, cellPadding: 5, textColor: [48, 39, 48] },
    headStyles: { fillColor: [138, 73, 97], textColor: [255, 255, 255], fontStyle: 'bold' },
    alternateRowStyles: { fillColor: [248, 245, 243] },
    margin: { left: 40, right: 40 },
  });

  if (options.summaryLines?.length) {
    const finalY = (doc as any).lastAutoTable?.finalY ?? 220;
    let y = finalY + 24;
    doc.setFontSize(9.5);
    doc.setTextColor(48, 39, 48);
    options.summaryLines.forEach((line) => {
      doc.setFont('helvetica', 'bold');
      doc.text(line.label, pageWidth - 220, y);
      doc.setFont('helvetica', 'normal');
      doc.text(line.value, pageWidth - 40, y, { align: 'right' });
      y += 16;
    });
  }

  // Footer attribution
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(130, 118, 128);
    doc.text(
      `Demonstration document — fictional records only | Powered by Legendary One (${OFFICIAL_WEBSITE})`,
      40,
      doc.internal.pageSize.getHeight() - 24,
    );
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - 40, doc.internal.pageSize.getHeight() - 24, {
      align: 'right',
    });
  }

  doc.save(options.filename.endsWith('.pdf') ? options.filename : `${options.filename}.pdf`);
}

export async function exportToExcel(options: {
  filename: string;
  sheetName: string;
  headers: string[];
  rows: (string | number)[][];
}) {
  const ExcelJS = await import('exceljs');
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(options.sheetName.slice(0, 31));
  ws.addRow(options.headers);
  const headerRow = ws.getRow(1);
  headerRow.font = { bold: true, color: { argb: 'FFFFFFFF' } };
  headerRow.fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FF8A4961' },
  };
  options.rows.forEach((r) => ws.addRow(r));
  ws.columns.forEach((col) => {
    col.width = 20;
  });
  const buf = await wb.xlsx.writeBuffer();
  const blob = new Blob([buf], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = options.filename.endsWith('.xlsx') ? options.filename : `${options.filename}.xlsx`;
  a.click();
  URL.revokeObjectURL(url);
}
