import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import ExcelJS from 'exceljs';
import { saveAs } from 'file-saver';

/**
 * Generates a downloadable PDF report with a title, generated-on timestamp,
 * and a data table. Used across Sales / Customers / Products / Inventory reports.
 */
export function exportToPdf({ title, columns, rows, filename }) {
  const doc = new jsPDF();

  doc.setFontSize(16);
  doc.setTextColor(40, 62, 176);
  doc.text('NexaCommerce', 14, 18);

  doc.setFontSize(12);
  doc.setTextColor(30, 30, 30);
  doc.text(title, 14, 27);

  doc.setFontSize(9);
  doc.setTextColor(120, 120, 120);
  doc.text(`Generated on ${new Date().toLocaleString()}`, 14, 33);

  autoTable(doc, {
    startY: 38,
    head: [columns.map((c) => c.label)],
    body: rows.map((row) => columns.map((c) => (c.render ? c.render(row) : row[c.key]))),
    styles: { fontSize: 8, cellPadding: 3 },
    headStyles: { fillColor: [61, 99, 224], textColor: 255 },
    alternateRowStyles: { fillColor: [245, 247, 251] },
  });

  doc.save(`${filename}.pdf`);
}

/**
 * Generates a downloadable Excel (.xlsx) report using ExcelJS,
 * with a styled header row and auto-sized columns.
 */
export async function exportToExcel({ title, columns, rows, filename }) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'NexaCommerce';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet(title.slice(0, 30));

  sheet.columns = columns.map((c) => ({ header: c.label, key: c.key, width: 20 }));

  rows.forEach((row) => {
    const values = {};
    columns.forEach((c) => { values[c.key] = c.render ? c.render(row) : row[c.key]; });
    sheet.addRow(values);
  });

  sheet.getRow(1).eachCell((cell) => {
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF3D63E0' } };
    cell.alignment = { vertical: 'middle', horizontal: 'left' };
  });

  const buffer = await workbook.xlsx.writeBuffer();
  saveAs(new Blob([buffer], { type: 'application/octet-stream' }), `${filename}.xlsx`);
}

/** Plain CSV export — lightest-weight option, no library dependency needed for parsing. */
export function exportToCsv({ columns, rows, filename }) {
  const header = columns.map((c) => `"${c.label}"`).join(',');
  const body = rows
    .map((row) => columns.map((c) => `"${String(c.render ? c.render(row) : row[c.key] ?? '').replace(/"/g, '""')}"`).join(','))
    .join('\n');
  const csv = `${header}\n${body}`;
  saveAs(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`);
}
