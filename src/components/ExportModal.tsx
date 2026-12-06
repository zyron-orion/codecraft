import React, { useEffect, useMemo, useState } from 'react';
import { Copy, Download, FileText, Loader2, Printer } from 'lucide-react';
import { Button, Field, Modal, Select, Switch } from './ui';
import { blobToDataUrl } from '../lib/render';
import { copyTarget, exportPdf, exportTarget, printSingle, renderTargetBlob, type ExportFormat, type ExportTarget } from '../lib/export';
import { useApp } from '../store';
import { t } from '../i18n';

export function ExportModal({
  open,
  onClose,
  target,
  defaultName,
  initialFormat,
}: {
  open: boolean;
  onClose: () => void;
  target: ExportTarget | null;
  defaultName: string;
  initialFormat?: ExportFormat;
}) {
  const { settings, toast } = useApp();
  const [format, setFormat] = useState<ExportFormat>(settings.defaultFormat);
  const [size, setSize] = useState(settings.defaultSize);
  const [name, setName] = useState(defaultName);
  const [transparent, setTransparent] = useState(false);
  const [paper, setPaper] = useState<'a4' | 'a5' | 'letter'>('a4');
  const [codeMm, setCodeMm] = useState(60);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFormat(initialFormat ?? settings.defaultFormat);
    setSize(settings.defaultSize);
    setName(defaultName);
    setTransparent(false);
  }, [open, defaultName, settings.defaultFormat, settings.defaultSize, initialFormat]);

  const ext = format === 'jpeg' ? 'jpg' : format;
  const fileName = useMemo(() => {
    const base = (name || defaultName || 'codecraft').replace(/[\\/:*?"<>|]+/g, '-');
    return base.toLowerCase().endsWith(`.${ext}`) ? base : `${base}.${ext}`;
  }, [name, defaultName, ext]);

  const run = async () => {
    if (!target) return;
    setBusy(true);
    try {
      const style = transparent ? { ...target.style, transparent: true } : target.style;
      const tgt: ExportTarget = { ...target, style };
      if (format === 'pdf') {
        const png = await renderTargetBlob(tgt, 'png', Math.max(1024, size));
        const url = await blobToDataUrl(png);
        await exportPdf(
          [{ name: name || defaultName, dataUrl: url }],
          { paper, cols: 1, rows: 1, cellMm: codeMm, gapMm: 0, marginMm: 14, showName: false },
          fileName,
        );
      } else {
        await exportTarget(tgt, format, size, fileName);
      }
      toast(t('exported'));
      onClose();
    } catch (err) {
      toast(t('exportFailed'), 'err');
    } finally {
      setBusy(false);
    }
  };

  const doCopy = async () => {
    if (!target) return;
    const ok = await copyTarget({ ...target, style: transparent ? { ...target.style, transparent: true } : target.style }, 1024);
    toast(ok ? t('copied') : t('exportFailed'), ok ? 'ok' : 'err');
  };

  const doPrint = async () => {
    if (!target) return;
    await printSingle(target, codeMm);
  };

  return (
    <Modal
      open={open}
      title={t('download')}
      onClose={onClose}
      width={440}
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button variant="primary" onClick={run} disabled={busy} icon={busy ? <Loader2 size={15} className="spin" /> : <Download size={15} />}>
            {t('download')} {ext.toUpperCase()}
          </Button>
        </>
      }
    >
      <div className="row" style={{ gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
        {(['png', 'svg', 'jpeg', 'pdf'] as ExportFormat[]).map((f) => (
          <button key={f} className={`chip ${format === f ? 'is-active' : ''}`} onClick={() => setFormat(f)}>
            {f.toUpperCase()}
          </button>
        ))}
      </div>

      <Field label={t('name')}>
        <input className="input" value={name} onChange={(e) => setName(e.target.value)} />
      </Field>

      {format === 'pdf' ? (
        <div className="form-grid">
          <Field label={t('paperSize')}>
            <Select value={paper} onChange={(e) => setPaper(e.target.value as 'a4' | 'a5' | 'letter')}>
              <option value="a4">A4</option>
              <option value="a5">A5</option>
              <option value="letter">Letter</option>
            </Select>
          </Field>
          <Field label={t('batchCellSize')}>
            <Select value={codeMm} onChange={(e) => setCodeMm(Number(e.target.value))}>
              {[30, 40, 50, 60, 80, 100].map((v) => (
                <option key={v} value={v}>
                  {v} mm
                </option>
              ))}
            </Select>
          </Field>
        </div>
      ) : (
        <>
          <Field label={t('outputSize')}>
            <Select value={size} onChange={(e) => setSize(Number(e.target.value))}>
              {[256, 384, 512, 768, 1024, 2048].map((v) => (
                <option key={v} value={v}>
                  {v} × {v} px
                </option>
              ))}
            </Select>
          </Field>
          <div className="setting-row" style={{ borderTop: '1px solid var(--line)', marginTop: 6 }}>
            <span className="lbl">{t('transparentBg')}</span>
            <Switch checked={transparent} onChange={setTransparent} />
          </div>
        </>
      )}

      <div className="row" style={{ gap: 8, marginTop: 14 }}>
        <Button size="sm" variant="outline" icon={<Copy size={14} />} onClick={doCopy}>
          {t('copy')}
        </Button>
        <Button size="sm" variant="outline" icon={<Printer size={14} />} onClick={doPrint}>
          {t('print')}
        </Button>
      </div>
      <div className="field-hint" style={{ marginTop: 10 }}>
        <FileText size={12} style={{ verticalAlign: '-2px', marginInlineEnd: 4 }} />
        {format === 'svg' ? 'SVG — vector output' : `${ext.toUpperCase()} — ${format === 'pdf' ? 'PDF' : size + 'px'}`}
      </div>
    </Modal>
  );
}
