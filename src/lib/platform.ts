export interface FileFilter {
  name: string;
  extensions: string[];
}

export interface ElectronBridge {
  isElectron: boolean;
  info(): Promise<AppInfo>;
  openPath(p: string): Promise<boolean>;
  openExternal(url: string): Promise<boolean>;
  minimize(): Promise<void>;
  toggleMaximize(): Promise<boolean>;
  close(): Promise<void>;
  isMaximized(): Promise<boolean>;
  onWindowState(cb: (max: boolean) => void): () => void;
  saveFileDialog(opts: { title?: string; defaultPath?: string; filters?: FileFilter[] }): Promise<string | null>;
  openFileDialog(opts: { title?: string; filters?: FileFilter[]; multiple?: boolean }): Promise<string | null>;
  openDirDialog(opts: { title?: string; defaultPath?: string }): Promise<string>;
  writeBinary(path: string, base64: string): Promise<{ ok: boolean; path?: string; error?: string }>;
  readBinary(path: string): Promise<{ ok: boolean; base64?: string; error?: string }>;
  readText(path: string): Promise<{ ok: boolean; text?: string; error?: string }>;
  dbLoad(): Promise<string | null>;
  dbSave(base64: string): Promise<{ ok: boolean; error?: string }>;
  dbSize(): Promise<number>;
  copyImage(dataUrl: string): Promise<boolean>;
  printHtml(html: string, opts?: Record<string, unknown>): Promise<{ ok: boolean; error?: string }>;
  backupCreate(base64: string, name: string): Promise<string | null>;
  backupRestore(): Promise<string | null>;
}

export interface AppInfo {
  version: string;
  electron: string;
  chrome: string;
  node: string;
  platform: string;
  arch: string;
  userData: string;
  dataDir: string;
  dbPath: string;
  downloads: string;
  pictures: string;
  documents: string;
}

declare global {
  interface Window {
    cc?: ElectronBridge;
  }
}

export const cc: ElectronBridge | undefined = typeof window !== 'undefined' ? window.cc : undefined;
export const isElectron = !!cc;

export async function getInfo(): Promise<AppInfo | null> {
  if (!cc) return null;
  try {
    return await cc.info();
  } catch {
    return null;
  }
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, Array.from(bytes.subarray(i, i + chunk)));
  }
  return btoa(binary);
}

export function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
  return out;
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buf = new Uint8Array(await blob.arrayBuffer());
  return bytesToBase64(buf);
}

/** Save a blob through the native dialog (Electron) or a download (browser/dev). */
export async function saveBlob(
  blob: Blob,
  defaultPath: string,
  filters: FileFilter[],
  title = 'Save',
): Promise<string | null> {
  if (cc) {
    const target = await cc.saveFileDialog({ title, defaultPath, filters });
    if (!target) return null;
    const res = await cc.writeBinary(target, await blobToBase64(blob));
    if (!res.ok) throw new Error(res.error || 'write-failed');
    return target;
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = defaultPath.split(/[\\/]/).pop() || 'codecraft';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return a.download;
}

export async function copyImageBlob(blob: Blob): Promise<boolean> {
  if (cc) {
    const dataUrl = await new Promise<string>((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.readAsDataURL(blob);
    });
    return cc.copyImage(dataUrl);
  }
  try {
    await navigator.clipboard.write([new ClipboardItem({ [blob.type]: blob })]);
    return true;
  } catch {
    return false;
  }
}

export async function printHtml(html: string, opts?: Record<string, unknown>): Promise<boolean> {
  if (cc) {
    const res = await cc.printHtml(html, opts);
    return res.ok;
  }
  const w = window.open('', '_blank', 'width=900,height=700');
  if (!w) return false;
  w.document.write(html);
  w.document.close();
  setTimeout(() => w.print(), 300);
  return true;
}

export async function pickFile(accept: string, multiple = false): Promise<File[] | null> {
  if (cc) {
    const filters = [{ name: 'Data', extensions: accept.replace(/\./g, '').split(',').filter(Boolean) }];
    const res = await cc.openFileDialog({ filters, multiple });
    if (!res) return null;
    const list = Array.isArray(res) ? res : [res];
    const files: File[] = [];
    for (const p of list) {
      const bin = await cc.readBinary(p);
      if (!bin.ok || !bin.base64) continue;
      const bytes = base64ToBytes(bin.base64);
      const name = p.split(/[\\/]/).pop() || 'file';
      files.push(new File([bytes], name));
    }
    return files.length ? files : null;
  }
  return new Promise((resolve) => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = accept;
    input.multiple = multiple;
    input.onchange = () => resolve(input.files ? Array.from(input.files) : null);
    input.oncancel = () => resolve(null);
    input.click();
  });
}

export async function downloadText(text: string, name: string, mime = 'text/plain') {
  await saveBlob(new Blob([text], { type: mime }), name, [{ name: mime, extensions: [name.split('.').pop() || 'txt'] }]);
}
