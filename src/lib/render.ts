import QRCodeStyling, { type Options as QrOptions } from 'qr-code-styling';
import bwipjs from 'bwip-js/browser';
import { getFormat } from './barcode';
import type { CodeKind, StyleConfig } from '../types';

const hex = (c: string) => (c || '#000000').replace('#', '').slice(0, 6).toUpperCase();

export function qrOptions(data: string, style: StyleConfig, size: number): QrOptions {
  const gradient = style.gradient
    ? {
        type: style.gradientType as 'linear' | 'radial',
        rotation: (style.gradientRotation * Math.PI) / 180,
        colorStops: [
          { offset: 0, color: style.fg },
          { offset: 1, color: style.fg2 },
        ],
      }
    : undefined;

  return {
    width: size,
    height: size,
    type: 'canvas',
    data,
    margin: style.margin,
    image: style.logo ?? undefined,
    qrOptions: { errorCorrectionLevel: style.ecl },
    imageOptions: {
      hideBackgroundDots: true,
      imageSize: style.logoSize,
      margin: style.logoMargin,
      crossOrigin: 'anonymous',
    },
    dotsOptions: { color: style.fg, type: style.dotsType, gradient },
    backgroundOptions: { color: style.transparent ? '#00000000' : style.bg },
    cornersSquareOptions: { color: style.fg, type: style.cornerSquare },
    cornersDotOptions: { color: style.fg, type: style.cornerDot },
  };
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export async function blobToText(blob: Blob): Promise<string> {
  return await blob.text();
}

export async function qrBlob(data: string, style: StyleConfig, size: number, format: 'png' | 'svg' | 'jpeg'): Promise<Blob> {
  const qr = new QRCodeStyling(qrOptions(data, style, size));
  const raw = await qr.getRawData(format);
  if (!raw) throw new Error('qr-render-failed');
  if (raw instanceof Blob) return raw;
  return new Blob([raw], { type: format === 'svg' ? 'image/svg+xml' : `image/${format}` });
}

export async function qrDataUrl(data: string, style: StyleConfig, size: number, format: 'png' | 'jpeg' = 'png'): Promise<string> {
  const blob = await qrBlob(data, style, size, format);
  return blobToDataUrl(blob);
}

/* ------------------------------------------------------------------ *
 * Barcode rendering (bwip-js)
 * ------------------------------------------------------------------ */

interface BarcodeRenderOpts {
  formatId: string;
  text: string;
  style: StyleConfig;
  showText: boolean;
  scale?: number;
  height?: number;
}

function bwipOpts({ formatId, text, style, showText, scale = 3, height = 14 }: BarcodeRenderOpts) {
  const fmt = getFormat(formatId);
  const is2d = formatId === 'pdf417' || formatId === 'datamatrix';
  const base: Record<string, unknown> = {
    bcid: fmt.bcid,
    text,
    scale,
    barcolor: hex(style.fg),
    backgroundcolor: style.transparent ? 'transparent' : hex(style.bg),
    paddingwidth: 4,
    paddingheight: 4,
  };
  if (is2d) {
    base.scale = Math.max(2, Math.round(scale * 0.9));
    if (formatId === 'pdf417') {
      base.columns = 4;
      base.eclevel = 2;
    }
  } else {
    base.height = height;
    base.includetext = showText;
    base.textxalign = 'center';
    base.textcolor = hex(style.fg);
    base.font = 'Inconsolata';
    base.fontsize = 10;
  }
  return base;
}

export function barcodeCanvas(opts: BarcodeRenderOpts): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  bwipjs.toCanvas(canvas, bwipOpts(opts) as never);
  if (opts.style.transparent) makeTransparent(canvas);
  return canvas;
}

function makeTransparent(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    if (d[i] > 248 && d[i + 1] > 248 && d[i + 2] > 248) d[i + 3] = 0;
  }
  ctx.putImageData(img, 0, 0);
}

export function barcodeSvgString(opts: BarcodeRenderOpts): string {
  return bwipjs.toSVG(bwipOpts(opts) as never);
}

export async function barcodeBlob(
  opts: BarcodeRenderOpts,
  format: 'png' | 'svg' | 'jpeg',
): Promise<Blob> {
  if (format === 'svg') {
    const svg = barcodeSvgString(opts);
    let out = svg;
    if (opts.style.transparent) out = out.replace(/<rect[^>]*fill="#FFFFFF"[^>]*\/>/gi, '');
    return new Blob([out], { type: 'image/svg+xml' });
  }
  const canvas = barcodeCanvas(opts);
  const mime = format === 'jpeg' ? 'image/jpeg' : 'image/png';
  return new Promise((resolve, reject) => {
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('barcode-render-failed'))), mime, 0.95);
  });
}

/* ------------------------------------------------------------------ *
 * Thumbnails for library / template cards
 * ------------------------------------------------------------------ */

export async function makeThumb(
  kind: CodeKind,
  content: string,
  style: StyleConfig,
  extra: { formatId?: string; showText?: boolean } = {},
): Promise<string> {
  try {
    if (kind === 'barcode' && extra.formatId) {
      const canvas = barcodeCanvas({
        formatId: extra.formatId,
        text: content,
        style,
        showText: false,
        scale: 2,
        height: 14,
      });
      const scaled = document.createElement('canvas');
      const target = 168;
      const ratio = Math.min(target / canvas.width, target / canvas.height);
      scaled.width = Math.max(1, Math.round(canvas.width * ratio));
      scaled.height = Math.max(1, Math.round(canvas.height * ratio));
      const ctx = scaled.getContext('2d')!;
      if (!style.transparent) {
        ctx.fillStyle = style.bg;
        ctx.fillRect(0, 0, scaled.width, scaled.height);
      }
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(canvas, 0, 0, scaled.width, scaled.height);
      return scaled.toDataURL('image/png');
    }
    return await qrDataUrl(content, style, 168, 'png');
  } catch {
    return '';
  }
}
