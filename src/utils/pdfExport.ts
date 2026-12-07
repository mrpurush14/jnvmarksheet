import { toPng } from 'html-to-image';
import { jsPDF } from 'jspdf';
import { MarksheetRecord } from '../types/marksheet';

export async function exportMarksheetPdf(
  element: HTMLElement,
  filename: string
): Promise<void> {
  const dataUrl = await toPng(element, {
    cacheBust: true,
    pixelRatio: 2.5,
    backgroundColor: '#ffffff',
  });

  const pdf = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
  });

  const pageWidth = pdf.internal.pageSize.getWidth();
  const pageHeight = pdf.internal.pageSize.getHeight();
  const margin = 5;
  const usableW = pageWidth - margin * 2;
  const usableH = pageHeight - margin * 2;

  const imgProps = pdf.getImageProperties(dataUrl);
  const ratio = Math.min(usableW / imgProps.width, usableH / imgProps.height);
  const renderW = imgProps.width * ratio;
  const renderH = imgProps.height * ratio;
  const offsetX = (pageWidth - renderW) / 2;
  const offsetY = margin;

  pdf.addImage(dataUrl, 'PNG', offsetX, offsetY, renderW, renderH, undefined, 'FAST');
  pdf.save(filename);
}

export function exportMarksheetsCsv(records: MarksheetRecord[]): void {
  const headers = [
    'Academic Session',
    'Class',
    'Section',
    'Roll No',
    'APAAR ID',
    'Student Name',
    'Father Name',
    'Mother Name',
    'DOB',
    'House',
    'Max Marks',
    'Obtained Marks',
    'Overall %',
    'Overall Grade',
    'Result',
    'Status',
  ];

  const escapeCsv = (v: unknown) => {
    const s = String(v ?? '');
    if (s.includes(',') || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  };

  const rows = records.map((r) => [
    r.academicSession,
    r.className,
    r.section,
    r.rollNo,
    r.apaarId,
    r.studentName,
    r.fatherName,
    r.motherName,
    r.dob,
    r.houseName,
    r.maxMarks,
    r.obtainedMarks,
    r.overallPercentage,
    r.overallGrade,
    r.resultText,
    r.status,
  ]);

  const csvContent = [headers, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `academic-ledger-export-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
