import { jsPDF } from 'jspdf';
import JSZip from 'jszip';
import { barcodeBlob, qrBlob, blobToDataUrl } from './render';
import { copyImageBlob, printHtml, saveBlob } from './platform';
import type { CodeKind, StyleConfig } from '../types';
import { getFormat } from './barcode';

export type ExportFormat = 'png' | 'svg' | 'jpeg' | 'pdf';

export interface ExportTarget {
  kind: CodeKind;
  content: string;
  style: StyleConfig;
  formatId?: string;
  showText?: boolean;
  name?: string;
}

export interface SheetLayout {
  paper: 'a4' | 'a5' | 'letter';
  cols: number;
  rows: number;
  cellMm: number;
  gapMm: number;
  marginMm: number;
  showName: boolean;
}

export const DEFAULT_LAYOUT: SheetLayout = {
  paper: 'a4',
  cols: 4,
  rows: 6,
  cellMm: 40,
  gapMm: 4,
  marginMm: 12,
  showName: true,
};

const PAPER: Record<SheetLayout['paper'], [number, number]> = {
  a4: [210, 297],
  a5: [148, 210],
  letter: [215.9, 279.4],
};

function extOf(format: ExportFormat) {
  return format === 'jpeg' ? 'jpg' : format;
}

function mimeOf(format: ExportFormat) {
  return format === 'svg' ? 'image/svg+xml' : format === 'jpeg' ? 'image/jpeg' : 'image/png';
}

export function defaultFileName(target: ExportTarget, format: ExportFormat): string {
  const base = (target.name || 'codecraft')
    .replace(/[\\/:*?"<>|]+/g, '-')
    .replace(/\s+/g, '-')
    .slice(0, 60);
  return `${base}.${extOf(format)}`;
}

export async function renderTargetBlob(target: ExportTarget, format: 'png' | 'svg' | 'jpeg', size: number): Promise<Blob> {
  if (target.kind === 'barcode') {
    return barcodeBlob(
      {
        formatId: target.formatId || 'code128',
        text: target.content,
        style: target.style,
        showText: target.showText !== false,
        scale: Math.max(2, Math.round(size / 220)),
        height: 16,
      },
      format,
    );
  }
  return qrBlob(target.content, target.style, size, format);
}

export async function exportTarget(
  target: ExportTarget,
  format: ExportFormat,
  size: number,
  suggestedName: string,
): Promise<string | null> {
  if (format === 'pdf') {
    const png = await renderTargetBlob(target, 'png', Math.max(1024, size));
    return await exportPdf([{ name: target.name || 'codecraft', dataUrl: await blobToDataUrl(png) }], DEFAULT_LAYOUT, suggestedName);
  }
  const blob = await renderTargetBlob(target, format, size);
  const name = suggestedName || defaultFileName(target, format);
  const filters = [{ name: format.toUpperCase(), extensions: [extOf(format)] }];
  return saveBlob(blob, name, filters, format.toUpperCase());
}

export async function copyTarget(target: ExportTarget, size = 1024): Promise<boolean> {
  const blob = await renderTargetBlob(target, 'png', size);
  return copyImageBlob(blob);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('image-load-failed'));
    img.src = src;
  });
}

/** Multi-page / label-sheet PDF from pre-rendered PNG data URLs. */
export async function exportPdf(
  items: { name: string; dataUrl: string }[],
  layout: SheetLayout,
  fileName: string,
): Promise<string | null> {
  if (!items.length) return null;
  const [pw, ph] = PAPER[layout.paper];
  const doc = new jsPDF({ unit: 'mm', format: layout.paper === 'letter' ? 'letter' : layout.paper, orientation: 'portrait' });
  const perPage = Math.max(1, layout.cols * layout.rows);
  const gridW = layout.cols * layout.cellMm + (layout.cols - 1) * layout.gapMm;
  const gridH = layout.rows * layout.cellMm + (layout.rows - 1) * layout.gapMm;
  const offsetX = Math.max(layout.marginMm, (pw - gridW) / 2);
  const offsetY = Math.max(layout.marginMm, (ph - gridH) / 2);

  for (let i = 0; i < items.length; i++) {
    const idx = i % perPage;
    if (i > 0 && idx === 0) doc.addPage();
    const col = idx % layout.cols;
    const row = Math.floor(idx / layout.cols);
    const x = offsetX + col * (layout.cellMm + layout.gapMm);
    const y = offsetY + row * (layout.cellMm + layout.gapMm);
    const pad = 2;
    const labelH = layout.showName ? 6 : 0;
    const box = layout.cellMm - pad * 2 - labelH;
    try {
      doc.addImage(items[i].dataUrl, 'PNG', x + pad, y + pad, box, box, undefined, 'FAST');
    } catch {
      /* skip broken image */
    }
    if (layout.showName) {
      doc.setFontSize(6.5);
      doc.setTextColor(60, 60, 60);
      doc.text(items[i].name.slice(0, 40), x + layout.cellMm / 2, y + layout.cellMm - 1.6, { align: 'center' });
    }
  }

  const pages = doc.getNumberOfPages();
  const total = Math.ceil(items.length / perPage);
  if (total > pages) doc.insertPage(pages + 1);

  const blob = doc.output('blob');
  return saveBlob(blob, fileName, [{ name: 'PDF', extensions: ['pdf'] }], 'PDF');
}

export async function exportZip(
  files: { name: string; data: Blob }[],
  zipName: string,
): Promise<string | null> {
  const zip = new JSZip();
  for (const f of files) zip.file(f.name, f.data);
  const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 } });
  return saveBlob(blob, zipName, [{ name: 'ZIP', extensions: ['zip'] }], 'ZIP');
}

/* ------------------------------------------------------------------ *
 * Printing
 * ------------------------------------------------------------------ */

function printStyles(pageSize: string, orientation: 'portrait' | 'landscape') {
  return `@page { size: ${pageSize} ${orientation}; margin: 0 }
    * { box-sizing: border-box }
    body { margin: 0; font-family: 'Segoe UI', Arial, sans-serif; background: #fff }
    .sheet { display: flex; flex-wrap: wrap; gap: 0 }
    .cell { display: flex; flex-direction: column; align-items: center; justify-content: center; padding: 6mm; page-break-inside: avoid }
    .cell img { display: block; max-width: 100%; height: auto }
    .cap { font-size: 9pt; margin-top: 3mm; color: #222 }`;
}

export async function printSingle(target: ExportTarget, sizeMm = 60): Promise<boolean> {
  const png = await renderTargetBlob(target, 'png', 1024);
  const url = await blobToDataUrl(png);
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>CODECRAFT print</title>
    <style>${printStyles('A4', 'portrait')}
    body { display:flex; align-items:center; justify-content:center; height:100vh }
    img { width:${sizeMm}mm; height:${sizeMm}mm; object-fit:contain }
    </style></head><body><img src="${url}"></body></html>`;
  return printHtml(html, { pageSize: 'A4', printBackground: true });
}

export async function printSheet(
  items: { name: string; dataUrl: string }[],
  layout: SheetLayout,
): Promise<boolean> {
  const cells = items
    .map(
      (it) => `<div class="cell" style="width:${layout.cellMm}mm">
        <img src="${it.dataUrl}" style="width:${Math.max(10, layout.cellMm - 6)}mm;height:${Math.max(10, layout.cellMm - 6)}mm">
        ${layout.showName ? `<div class="cap">${escapeHtml(it.name)}</div>` : ''}
      </div>`,
    )
    .join('');
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>CODECRAFT sheet</title>
    <style>${printStyles(layout.paper, 'portrait')}
    body { padding:${layout.marginMm}mm }
    .sheet { gap:${layout.gapMm}mm; justify-content:flex-start }
    </style></head><body><div class="sheet">${cells}</div></body></html>`;
  return printHtml(html, { pageSize: layout.paper === 'letter' ? 'Letter' : layout.paper.toUpperCase(), printBackground: true });
}

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string);
}

export function formatDisplayName(kind: CodeKind, formatId: string | undefined, t: (k: string) => string): string {
  if (kind === 'qr') return 'QR Code';
  return formatId ? getFormat(formatId).name : 'Barcode';
}
