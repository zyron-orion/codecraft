import initSqlJs from 'sql.js/dist/sql-asm.js';
import type { Database } from 'sql.js';
import { base64ToBytes, bytesToBase64, cc } from './platform';
import type { AppSettings, QrForm, QrTemplate, SavedCode, ScanRecord, StyleConfig } from '../types';

const LS_KEY = 'codecraft.db.v1';

let SQL: Awaited<ReturnType<typeof initSqlJs>> | null = null;
let db: Database | null = null;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let pendingSave = false;

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  accent: 'coral',
  lang: 'fa',
  outputDir: '',
  defaultSize: 512,
  defaultFormat: 'png',
  scanTryHarder: true,
  autoSave: true,
  confirmDelete: true,
  dateFormat: 'jalali',
};

function all<T = Record<string, unknown>>(sql: string, params: unknown[] = []): T[] {
  if (!db) return [];
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params as never);
    const rows: T[] = [];
    while (stmt.step()) rows.push(stmt.getAsObject() as T);
    return rows;
  } finally {
    stmt.free();
  }
}

function run(sql: string, params: unknown[] = []) {
  if (!db) return;
  db.run(sql, params as never);
  schedulePersist();
}

function scalar<T = number>(sql: string, params: unknown[] = []): T {
  const rows = all<Record<string, T>>(sql, params);
  if (!rows.length) return 0 as unknown as T;
  return Object.values(rows[0])[0];
}

export async function initDb(): Promise<void> {
  if (db) return;
  SQL = await initSqlJs({});
  let bytes: Uint8Array | null = null;
  if (cc) {
    const b64 = await cc.dbLoad();
    if (b64) bytes = base64ToBytes(b64);
  } else {
    const b64 = localStorage.getItem(LS_KEY);
    if (b64) bytes = base64ToBytes(b64);
  }
  db = bytes && bytes.length ? new SQL.Database(bytes) : new SQL.Database();
  db.run(`
    PRAGMA journal_mode = MEMORY;
    CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS codes (
      id TEXT PRIMARY KEY,
      kind TEXT NOT NULL,
      format TEXT NOT NULL,
      name TEXT NOT NULL,
      content TEXT NOT NULL,
      payload TEXT,
      barcode_text TEXT,
      style TEXT NOT NULL,
      thumb TEXT,
      favorite INTEGER DEFAULT 0,
      tags TEXT DEFAULT '',
      source TEXT DEFAULT 'manual',
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS scans (
      id TEXT PRIMARY KEY,
      format TEXT NOT NULL,
      content TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS templates (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      style TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_codes_updated ON codes(updated_at DESC);
    CREATE INDEX IF NOT EXISTS idx_codes_kind ON codes(kind);
    CREATE INDEX IF NOT EXISTS idx_scans_created ON scans(created_at DESC);
  `);
  // make sure a fresh installation has a real database file on disk
  if (!bytes || !bytes.length) schedulePersist(30);
}

export function isReady(): boolean {
  return !!db;
}

export function schedulePersist(delay = 500) {
  pendingSave = true;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => {
    void flushDb();
  }, delay);
}

export async function flushDb(): Promise<void> {
  if (!db) return;
  pendingSave = false;
  if (saveTimer) {
    clearTimeout(saveTimer);
    saveTimer = null;
  }
  const data = db.export();
  const b64 = bytesToBase64(data);
  if (cc) await cc.dbSave(b64);
  else localStorage.setItem(LS_KEY, b64);
}

export function hasPendingSave() {
  return pendingSave;
}

export function exportDbBytes(): Uint8Array {
  if (!db) return new Uint8Array();
  return db.export();
}

export async function replaceDb(bytes: Uint8Array): Promise<void> {
  if (!SQL) return;
  db = new SQL.Database(bytes);
  await flushDb();
}

/* ------------------------------------------------------------------ *
 * Settings
 * ------------------------------------------------------------------ */
export function getSettings(): AppSettings {
  const rows = all<{ key: string; value: string }>('SELECT key, value FROM settings');
  const stored: Record<string, unknown> = {};
  for (const r of rows) {
    try {
      stored[r.key] = JSON.parse(r.value);
    } catch {
      stored[r.key] = r.value;
    }
  }
  return { ...DEFAULT_SETTINGS, ...(stored as Partial<AppSettings>) };
}

export function setSetting<K extends keyof AppSettings>(key: K, value: AppSettings[K]) {
  run('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value', [
    key,
    JSON.stringify(value),
  ]);
}

export function resetSettings() {
  run('DELETE FROM settings');
}

/* ------------------------------------------------------------------ *
 * Codes
 * ------------------------------------------------------------------ */
interface CodeRow {
  id: string;
  kind: string;
  format: string;
  name: string;
  content: string;
  payload: string | null;
  barcode_text: string | null;
  style: string;
  thumb: string | null;
  favorite: number;
  tags: string;
  source: string;
  created_at: number;
  updated_at: number;
}

function rowToCode(r: CodeRow): SavedCode {
  let payload: QrForm | null = null;
  let style: StyleConfig | null = null;
  try {
    payload = r.payload ? (JSON.parse(r.payload) as QrForm) : null;
  } catch {
    payload = null;
  }
  try {
    style = JSON.parse(r.style) as StyleConfig;
  } catch {
    style = null;
  }
  return {
    id: r.id,
    kind: r.kind === 'barcode' ? 'barcode' : 'qr',
    format: r.format,
    name: r.name,
    content: r.content,
    payload,
    barcodeText: r.barcode_text || '',
    style: style as StyleConfig,
    thumb: r.thumb || '',
    favorite: !!r.favorite,
    tags: r.tags || '',
    source: (r.source as SavedCode['source']) || 'manual',
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function listCodes(opts: {
  search?: string;
  kind?: 'all' | 'qr' | 'barcode';
  favorites?: boolean;
  sort?: 'newest' | 'oldest' | 'name';
  limit?: number;
  offset?: number;
} = {}): SavedCode[] {
  const where: string[] = [];
  const params: unknown[] = [];
  if (opts.search && opts.search.trim()) {
    where.push('(name LIKE ? OR content LIKE ? OR tags LIKE ?)');
    const q = `%${opts.search.trim()}%`;
    params.push(q, q, q);
  }
  if (opts.kind && opts.kind !== 'all') {
    where.push('kind = ?');
    params.push(opts.kind);
  }
  if (opts.favorites) where.push('favorite = 1');
  const order =
    opts.sort === 'oldest' ? 'updated_at ASC' : opts.sort === 'name' ? 'name COLLATE NOCASE ASC' : 'updated_at DESC';
  const limit = opts.limit ?? 200;
  const offset = opts.offset ?? 0;
  const sql = `SELECT * FROM codes ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY ${order} LIMIT ${limit} OFFSET ${offset}`;
  return all<CodeRow>(sql, params).map(rowToCode);
}

export function countCodes(kind: 'all' | 'qr' | 'barcode' = 'all'): number {
  if (kind === 'all') return Number(scalar('SELECT COUNT(*) FROM codes'));
  return Number(scalar('SELECT COUNT(*) FROM codes WHERE kind = ?', [kind]));
}

export function getCode(id: string): SavedCode | null {
  const rows = all<CodeRow>('SELECT * FROM codes WHERE id = ?', [id]);
  return rows.length ? rowToCode(rows[0]) : null;
}

export function insertCode(code: SavedCode) {
  run(
    `INSERT INTO codes (id, kind, format, name, content, payload, barcode_text, style, thumb, favorite, tags, source, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      code.id,
      code.kind,
      code.format,
      code.name,
      code.content,
      code.payload ? JSON.stringify(code.payload) : null,
      code.barcodeText || null,
      JSON.stringify(code.style),
      code.thumb,
      code.favorite ? 1 : 0,
      code.tags,
      code.source,
      code.createdAt,
      code.updatedAt,
    ],
  );
}

export function insertCodesBulk(codes: SavedCode[]) {
  if (!db) return;
  for (const code of codes) {
    db.run(
      `INSERT OR REPLACE INTO codes (id, kind, format, name, content, payload, barcode_text, style, thumb, favorite, tags, source, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        code.id,
        code.kind,
        code.format,
        code.name,
        code.content,
        code.payload ? JSON.stringify(code.payload) : null,
        code.barcodeText || null,
        JSON.stringify(code.style),
        code.thumb,
        code.favorite ? 1 : 0,
        code.tags,
        code.source,
        code.createdAt,
        code.updatedAt,
      ] as never,
    );
  }
  schedulePersist();
}

export function updateCode(id: string, patch: Partial<Pick<SavedCode, 'name' | 'tags' | 'favorite' | 'thumb' | 'style' | 'updatedAt'>>) {
  const sets: string[] = [];
  const params: unknown[] = [];
  if (patch.name !== undefined) {
    sets.push('name = ?');
    params.push(patch.name);
  }
  if (patch.tags !== undefined) {
    sets.push('tags = ?');
    params.push(patch.tags);
  }
  if (patch.favorite !== undefined) {
    sets.push('favorite = ?');
    params.push(patch.favorite ? 1 : 0);
  }
  if (patch.thumb !== undefined) {
    sets.push('thumb = ?');
    params.push(patch.thumb);
  }
  if (patch.style !== undefined) {
    sets.push('style = ?');
    params.push(JSON.stringify(patch.style));
  }
  sets.push('updated_at = ?');
  params.push(patch.updatedAt ?? Date.now());
  params.push(id);
  run(`UPDATE codes SET ${sets.join(', ')} WHERE id = ?`, params);
}

export function deleteCode(id: string) {
  run('DELETE FROM codes WHERE id = ?', [id]);
}

export function clearCodes() {
  run('DELETE FROM codes');
}

/* ------------------------------------------------------------------ *
 * Scans
 * ------------------------------------------------------------------ */
export function addScan(scan: ScanRecord) {
  run('INSERT INTO scans (id, format, content, created_at) VALUES (?, ?, ?, ?)', [
    scan.id,
    scan.format,
    scan.content,
    scan.createdAt,
  ]);
}

export function listScans(limit = 100): ScanRecord[] {
  return all<{ id: string; format: string; content: string; created_at: number }>(
    'SELECT * FROM scans ORDER BY created_at DESC LIMIT ?',
    [limit],
  ).map((r) => ({ id: r.id, format: r.format, content: r.content, createdAt: r.created_at }));
}

export function deleteScan(id: string) {
  run('DELETE FROM scans WHERE id = ?', [id]);
}

export function clearScans() {
  run('DELETE FROM scans');
}

/* ------------------------------------------------------------------ *
 * Templates
 * ------------------------------------------------------------------ */
export function listCustomTemplates(): QrTemplate[] {
  return all<{ id: string; name: string; style: string }>('SELECT * FROM templates ORDER BY created_at DESC').map((r) => ({
    id: r.id,
    name: r.name,
    builtin: false,
    style: JSON.parse(r.style) as StyleConfig,
  }));
}

export function insertTemplate(tpl: QrTemplate) {
  run('INSERT INTO templates (id, name, style, created_at) VALUES (?, ?, ?, ?)', [
    tpl.id,
    tpl.name,
    JSON.stringify(tpl.style),
    Date.now(),
  ]);
}

export function renameTemplate(id: string, name: string) {
  run('UPDATE templates SET name = ? WHERE id = ?', [name, id]);
}

export function deleteTemplate(id: string) {
  run('DELETE FROM templates WHERE id = ?', [id]);
}

/* ------------------------------------------------------------------ *
 * Stats & maintenance
 * ------------------------------------------------------------------ */
export function stats() {
  const size = db ? db.export().length : 0;
  return {
    codes: Number(scalar('SELECT COUNT(*) FROM codes')),
    scans: Number(scalar('SELECT COUNT(*) FROM scans')),
    templates: Number(scalar('SELECT COUNT(*) FROM templates')),
    bytes: size,
  };
}

export async function vacuum(): Promise<void> {
  if (!db) return;
  db.run('VACUUM');
  await flushDb();
}

export function clearAllData() {
  run('DELETE FROM codes; DELETE FROM scans; DELETE FROM templates; DELETE FROM settings;');
}
