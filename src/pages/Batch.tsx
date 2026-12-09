import React, { useMemo, useRef, useState } from 'react';
import Papa from 'papaparse';
import * as XLSX from 'xlsx';
import { AlertTriangle, CheckCircle2, FileSpreadsheet, Layers, Loader2, Play, Square, Upload } from '../components/icons';
import { Badge, Button, Card, EmptyState, Field, Select, Switch, TextInput } from '../components/ui';
import { useApp } from '../store';
import { t } from '../i18n';
import { BARCODE_FORMATS, getFormat, validateBarcode } from '../lib/barcode';
import { DEFAULT_STYLE } from '../lib/templates';
import { blobToDataUrl } from '../lib/render';
import { exportPdf, exportZip, renderTargetBlob, type SheetLayout } from '../lib/export';
import { validateValue } from '../lib/validate';
import { safeFileName, uid } from '../lib/format';
import { pickFile } from '../lib/platform';
import * as db from '../lib/db';
import type { SavedCode } from '../types';

interface Parsed {
  fileName: string;
  headers: string[];
  rows: string[][];
}

interface BadRow {
  row: number;
  value: string;
  error: string;
}

const sleep = (ms = 0) => new Promise<void>((r) => setTimeout(r, ms));

export function BatchPage() {
  const { toast, settings, bumpData } = useApp();
  const [data, setData] = useState<Parsed | null>(null);
  const [hasHeader, setHasHeader] = useState(true);
  const [column, setColumn] = useState(0);
  const [nameColumn, setNameColumn] = useState(-1);
  const [kind, setKind] = useState<'qr' | 'barcode'>('qr');
  const [format, setFormat] = useState('code128');
  const [imageFormat, setImageFormat] = useState<'png' | 'svg'>('png');
  const [size, setSize] = useState(512);
  const [naming, setNaming] = useState('{index}-{value}');
  const [output, setOutput] = useState<'zip' | 'pdf'>('zip');
  const [saveToLib, setSaveToLib] = useState(false);
  const [layout, setLayout] = useState<SheetLayout>({
    paper: 'a4',
    cols: 4,
    rows: 6,
    cellMm: 40,
    gapMm: 4,
    marginMm: 12,
    showName: true,
  });
  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0, ok: 0, fail: 0 });
  const [badRows, setBadRows] = useState<BadRow[]>([]);
  const [fileName, setFileName] = useState('');
  const cancelRef = useRef(false);

  const columns = useMemo(() => {
    if (!data) return [];
    return data.headers.map((h, i) => ({ index: i, label: h || `${t('batchColumn')} ${i + 1}` }));
  }, [data, t]);

  const loadFile = async (file: File) => {
    try {
      const lower = file.name.toLowerCase();
      let aoa: string[][] = [];
      if (lower.endsWith('.csv') || lower.endsWith('.tsv') || lower.endsWith('.txt')) {
        const text = await file.text();
        const res = Papa.parse<string[]>(text, { skipEmptyLines: 'greedy' });
        aoa = (res.data as unknown as string[][]).map((r) => (r || []).map((c) => (c ?? '').toString()));
      } else if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
        const buf = await file.arrayBuffer();
        const wb = XLSX.read(buf, { type: 'array', cellFormula: false, cellHTML: false, cellStyles: false });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const raw = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, blankrows: false, raw: false });
        aoa = raw.map((r) => (r || []).map((c) => (c ?? '').toString()));
      } else {
        toast(t('batchCsvHint'), 'err');
        return;
      }
      if (!aoa.length) {
        toast(t('batchNoFile'), 'err');
        return;
      }
      const headerRow = hasHeader ? aoa[0].map((h, i) => h || `#${i + 1}`) : aoa[0].map((_, i) => `#${i + 1}`);
      const rows = hasHeader ? aoa.slice(1) : aoa;
      setData({ fileName: file.name, headers: headerRow, rows });
      setFileName(file.name);
      setColumn(0);
      setNameColumn(-1);
      setBadRows([]);
      setProgress({ done: 0, total: 0, ok: 0, fail: 0 });
    } catch {
      toast(t('batchNoFile'), 'err');
    }
  };

  const browse = async () => {
    const files = await pickFile('.csv,.xlsx,.xls,.tsv,.txt', false);
    if (files && files[0]) await loadFile(files[0]);
  };

  const onDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) await loadFile(file);
  };

  const start = async () => {
    if (!data || !data.rows.length) {
      toast(t('batchNoFile'), 'err');
      return;
    }
    setRunning(true);
    setBadRows([]);
    cancelRef.current = false;
    const total = data.rows.length;
    let ok = 0;
    let fail = 0;
    const bad: BadRow[] = [];
    const files: { name: string; data: Blob }[] = [];
    const pdfItems: { name: string; dataUrl: string }[] = [];
    const libraryRows: SavedCode[] = [];
    setProgress({ done: 0, total, ok: 0, fail: 0 });

    for (let i = 0; i < data.rows.length; i++) {
      if (cancelRef.current) break;
      const row = data.rows[i];
      const raw = (row[column] ?? '').toString();
      const label = nameColumn >= 0 ? (row[nameColumn] ?? '').toString() : '';
      const check = validateValue(kind, format, raw);
      if (!check.ok) {
        fail++;
        bad.push({ row: i + 2, value: raw, error: check.error || t('errBarcode') });
      } else {
        try {
          const blob = await renderTargetBlob(
            {
              kind,
              content: check.value,
              style: DEFAULT_STYLE,
              formatId: kind === 'barcode' ? format : undefined,
              showText: true,
              name: label || check.value,
            },
            imageFormat,
            size,
          );
          const base = (naming || '{index}-{value}')
            .replace(/\{index\}/g, String(i + 1).padStart(3, '0'))
            .replace(/\{name\}/g, label)
            .replace(/\{value\}/g, check.value)
            .replace(/\{format\}/g, kind === 'qr' ? 'qr' : getFormat(format).name);
          files.push({ name: `${safeFileName(base)}.${imageFormat === 'svg' ? 'svg' : 'png'}`, data: blob });
          if (output === 'pdf') {
            const png = await renderTargetBlob(
              { kind, content: check.value, style: DEFAULT_STYLE, formatId: kind === 'barcode' ? format : undefined, showText: true, name: label },
              'png',
              Math.max(512, size),
            );
            pdfItems.push({ name: label || check.value, dataUrl: await blobToDataUrl(png) });
          }
          if (saveToLib) {
            libraryRows.push({
              id: uid('code'),
              kind,
              format: kind === 'qr' ? 'text' : format,
              name: label || check.value.slice(0, 40),
              content: check.value,
              payload: null,
              barcodeText: kind === 'barcode' ? raw : '',
              style: DEFAULT_STYLE,
              thumb: '',
              favorite: false,
              tags: 'batch',
              createdAt: Date.now(),
              updatedAt: Date.now(),
              source: 'batch',
            });
          }
          ok++;
        } catch {
          fail++;
          bad.push({ row: i + 2, value: raw, error: t('errBarcode') });
        }
      }

      if (i % 6 === 0 || i === data.rows.length - 1) {
        setProgress({ done: i + 1, total, ok, fail });
        await sleep(0);
      }
    }

    setBadRows(bad);
    setRunning(false);

    if (libraryRows.length) {
      db.insertCodesBulk(libraryRows);
      bumpData();
    }

    const stamp = new Date().toISOString().slice(0, 10);
    try {
      if (files.length && output === 'zip') {
        await exportZip(files, `CODECRAFT-batch-${stamp}.zip`);
      } else if (pdfItems.length && output === 'pdf') {
        await exportPdf(pdfItems, layout, `CODECRAFT-labels-${stamp}.pdf`);
      }
      toast(`${t('batchFinished')} — ${ok}/${total}`);
    } catch {
      toast(t('exportFailed'), 'err');
    }
  };

  const preview = data ? data.rows.slice(0, 30) : [];
  const progressPct = progress.total ? Math.round((progress.done / progress.total) * 100) : 0;

  return (
    <div className="batch-grid">
      <Card className="panel">
        <div className="card-title" style={{ marginBottom: 10 }}>
          <Upload size={15} /> {t('batchImport')}
        </div>

        <div
          className="drop-zone"
          onClick={browse}
          onDragOver={(e) => {
            e.preventDefault();
            e.currentTarget.classList.add('is-over');
          }}
          onDragLeave={(e) => e.currentTarget.classList.remove('is-over')}
          onDrop={onDrop}
        >
          <FileSpreadsheet size={26} />
          <div style={{ fontWeight: 500, marginBottom: 2 }}>{fileName || 'CSV / XLSX'}</div>
          <div className="tiny">{t('batchCsvHint')}</div>
        </div>

        <div className="setting-row" style={{ marginTop: 8 }}>
          <span className="lbl">{t('batchHeader')}</span>
          <Switch checked={hasHeader} onChange={setHasHeader} />
        </div>

        {data && (
          <>
            <div className="hr" />
            <Field label={t('batchColumn')}>
              <Select value={column} onChange={(e) => setColumn(Number(e.target.value))}>
                {columns.map((c) => (
                  <option key={c.index} value={c.index}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('batchNameColumn')} hint={t('optional')}>
              <Select value={nameColumn} onChange={(e) => setNameColumn(Number(e.target.value))}>
                <option value={-1}>—</option>
                {columns.map((c) => (
                  <option key={c.index} value={c.index}>
                    {c.label}
                  </option>
                ))}
              </Select>
            </Field>
            <div className="form-grid">
              <Field label={t('batchCodeType')}>
                <Select
                  value={kind === 'qr' ? 'qr' : format}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === 'qr') setKind('qr');
                    else {
                      setKind('barcode');
                      setFormat(v);
                    }
                  }}
                >
                  <option value="qr">QR Code</option>
                  {BARCODE_FORMATS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label={t('format')}>
                <Select value={imageFormat} onChange={(e) => setImageFormat(e.target.value as 'png' | 'svg')}>
                  <option value="png">PNG</option>
                  <option value="svg">SVG</option>
                </Select>
              </Field>
            </div>
            <Field label={t('outputSize')}>
              <Select value={size} onChange={(e) => setSize(Number(e.target.value))}>
                {[256, 512, 1024].map((v) => (
                  <option key={v} value={v}>
                    {v} px
                  </option>
                ))}
              </Select>
            </Field>
            <Field label={t('batchNaming')} hint="{index} · {name} · {value} · {format}">
              <TextInput className="mono" dir="ltr" value={naming} onChange={(e) => setNaming(e.target.value)} />
            </Field>
            <Field label={t('batchOutput')}>
              <Select value={output} onChange={(e) => setOutput(e.target.value as 'zip' | 'pdf')}>
                <option value="zip">{t('batchZip')}</option>
                <option value="pdf">{t('batchLabelSheet')}</option>
              </Select>
            </Field>
            {output === 'pdf' && (
              <div className="form-grid">
                <Field label={t('batchColumnsCount')}>
                  <Select value={layout.cols} onChange={(e) => setLayout({ ...layout, cols: Number(e.target.value) })}>
                    {[2, 3, 4, 5, 6].map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t('batchRowsCount')}>
                  <Select value={layout.rows} onChange={(e) => setLayout({ ...layout, rows: Number(e.target.value) })}>
                    {[3, 4, 5, 6, 7, 8].map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t('batchCellSize')}>
                  <Select value={layout.cellMm} onChange={(e) => setLayout({ ...layout, cellMm: Number(e.target.value) })}>
                    {[25, 30, 35, 40, 45, 50].map((v) => (
                      <option key={v} value={v}>
                        {v} mm
                      </option>
                    ))}
                  </Select>
                </Field>
                <Field label={t('batchGap')}>
                  <Select value={layout.gapMm} onChange={(e) => setLayout({ ...layout, gapMm: Number(e.target.value) })}>
                    {[0, 2, 4, 6].map((v) => (
                      <option key={v} value={v}>
                        {v} mm
                      </option>
                    ))}
                  </Select>
                </Field>
              </div>
            )}
            <div className="setting-row">
              <span className="lbl">{t('saveInLibrary')}</span>
              <Switch checked={saveToLib} onChange={setSaveToLib} />
            </div>
          </>
        )}

        <div className="row" style={{ gap: 8, marginTop: 12 }}>
          {!running ? (
            <Button variant="primary" block icon={<Play size={15} />} onClick={start} disabled={!data}>
              {t('batchStart')}
            </Button>
          ) : (
            <Button variant="danger" block icon={<Square size={14} />} onClick={() => (cancelRef.current = true)}>
              {t('batchCancel')}
            </Button>
          )}
        </div>
      </Card>

      <div className="stack">
        <Card className="panel">
          <div className="row-between" style={{ marginBottom: 10 }}>
            <div className="card-title">
              <Layers size={15} /> {t('batchPreview')}
            </div>
            {running && <Loader2 size={15} className="spin" />}
          </div>

          {!data ? (
            <EmptyState
              icon={<FileSpreadsheet size={22} />}
              title={t('batchNothing')}
              hint={t('batchCsvHint')}
              action={
                <Button variant="outline" size="sm" icon={<Upload size={13} />} onClick={browse}>
                  {t('batchImport')}
                </Button>
              }
            />
          ) : (
            <>
              <div className="table-wrap">
                <table className="data">
                  <thead>
                    <tr>
                      <th>#</th>
                      {data.headers.map((h, i) => (
                        <th key={i} style={i === column ? { color: 'var(--gold)' } : undefined}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((r, ri) => {
                      const bad = badRows.find((b) => b.row === ri + 2);
                      return (
                        <tr key={ri} className={bad ? 'is-bad' : ''}>
                          <td className="muted">{ri + 2}</td>
                          {data.headers.map((_, ci) => (
                            <td key={ci} style={ci === column ? { color: 'var(--gold-light)' } : undefined}>
                              {(r[ci] ?? '').toString().slice(0, 80)}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              <div className="field-hint" style={{ marginTop: 8 }}>
                {t('batchRows')}: {data.rows.length} · {fileName}
              </div>
            </>
          )}
        </Card>

        {(running || progress.total > 0) && (
          <Card className="panel">
            <div className="row-between" style={{ marginBottom: 8 }}>
              <div className="card-title">{t('batchProgress')}</div>
              <Badge tone={running ? 'gold' : 'ok'}>{progressPct}%</Badge>
            </div>
            <div className={`progress ${running ? 'is-running' : ''}`}>
              <div style={{ width: `${progressPct}%` }} />
            </div>
            <div className="stat-row" style={{ marginTop: 12 }}>
              <div className="stat">
                <b>{progress.done}</b>
                <span>{t('total')} / {progress.total}</span>
              </div>
              <div className="stat">
                <b style={{ color: 'var(--ok)' }}>{progress.ok}</b>
                <span>{t('batchSuccess')}</span>
              </div>
              <div className="stat">
                <b style={{ color: 'var(--danger)' }}>{progress.fail}</b>
                <span>{t('batchFailed')}</span>
              </div>
            </div>
          </Card>
        )}

        {badRows.length > 0 && (
          <Card className="panel">
            <div className="card-title" style={{ marginBottom: 8 }}>
              <AlertTriangle size={14} /> {t('batchInvalidTitle')} ({badRows.length})
            </div>
            <div className="table-wrap" style={{ maxHeight: 200 }}>
              <table className="data">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>{t('barcodeData')}</th>
                    <th>{t('description')}</th>
                  </tr>
                </thead>
                <tbody>
                  {badRows.slice(0, 50).map((b) => (
                    <tr key={b.row} className="is-bad">
                      <td>{b.row}</td>
                      <td className="mono">{b.value.slice(0, 40)}</td>
                      <td>{b.error}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {badRows.length > 50 && <div className="field-hint">+{badRows.length - 50}</div>}
          </Card>
        )}

        {!running && progress.total > 0 && badRows.length === 0 && (
          <Card className="panel">
            <div className="row" style={{ color: 'var(--ok)' }}>
              <CheckCircle2 size={16} /> {t('batchFinished')}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
