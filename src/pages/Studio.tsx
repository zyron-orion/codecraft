import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCodeStyling from 'qr-code-styling';
import {
  Barcode,
  Calendar,
  Check,
  ChevronDown,
  Contact,
  Copy,
  Download,
  Grid3x3,
  Image as ImageIcon,
  Link2,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Play,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  Send,
  Share2,
  Sparkles,
  Trash2,
  Type,
  Upload,
  Wifi,
  X,
} from '../components/icons';
import { useApp } from '../store';
import { t } from '../i18n';
import { buildQrPayload, emptyForm, QR_TYPES, SOCIAL_NETWORKS } from '../lib/payloads';
import { barcodeCanvas, makeThumb, qrOptions } from '../lib/render';
import { barcodeFullText, BARCODE_FORMATS, getFormat, validateBarcode } from '../lib/barcode';
import { BUILTIN_TEMPLATES, cloneStyle, DEFAULT_STYLE } from '../lib/templates';
import * as db from '../lib/db';
import { formatDate, relativeDay, truncate, uid } from '../lib/format';
import { copyTarget, printSingle, type ExportFormat, type ExportTarget } from '../lib/export';
import type { CodeKind, DotType, QrForm, SavedCode, StyleConfig } from '../types';
import {
  Button,
  ColorField,
  Field,
  IconButton,
  Modal,
  Select,
  Slider,
  Switch,
  TextArea,
  TextInput,
} from '../components/ui';
import { ExportModal } from '../components/ExportModal';

export interface StudioSeed {
  form?: QrForm;
  style?: StyleConfig;
  kind?: CodeKind;
  formatId?: string;
  barcodeText?: string;
  name?: string;
  nonce?: number;
}

const PREVIEW = 760;

const TYPE_ICONS: Record<string, React.ReactNode> = {
  url: <Link2 size={15} />,
  text: <Type size={15} />,
  wifi: <Wifi size={15} />,
  phone: <Phone size={15} />,
  sms: <MessageSquare size={15} />,
  email: <Mail size={15} />,
  vcard: <Contact size={15} />,
  geo: <MapPin size={15} />,
  event: <Calendar size={15} />,
  social: <Share2 size={15} />,
  telegram: <Send size={15} />,
};

const DOT_ICONS: { id: DotType; icon: React.ReactNode }[] = [
  { id: 'square', icon: <rect x="2.5" y="2.5" width="11" height="11" rx="1" /> },
  { id: 'rounded', icon: <rect x="2.5" y="2.5" width="11" height="11" rx="3.5" /> },
  { id: 'extra-rounded', icon: <circle cx="8" cy="8" r="5.4" /> },
  {
    id: 'dots',
    icon: (
      <g>
        <circle cx="5" cy="5" r="2.2" />
        <circle cx="11" cy="5" r="2.2" />
        <circle cx="5" cy="11" r="2.2" />
        <circle cx="11" cy="11" r="2.2" />
      </g>
    ),
  },
  {
    id: 'classy',
    icon: (
      <g>
        <path d="M2.5 8h11v5.5h-11z" />
        <path d="M2.5 2.5h5.5V8H2.5z" />
      </g>
    ),
  },
  {
    id: 'classy-rounded',
    icon: (
      <g>
        <path d="M2.5 8.5h11v5h-5.5a5.5 5.5 0 0 1-5.5-5z" />
        <circle cx="5.2" cy="5.2" r="2.6" />
      </g>
    ),
  },
];

const CORNER_SQ: { id: 'square' | 'dot' | 'extra-rounded'; icon: React.ReactNode }[] = [
  { id: 'square', icon: <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" /> },
  { id: 'extra-rounded', icon: <rect x="2.5" y="2.5" width="11" height="11" rx="4.5" /> },
  { id: 'dot', icon: <circle cx="8" cy="8" r="5.4" /> },
];

const CORNER_DOT: { id: 'square' | 'dot'; icon: React.ReactNode }[] = [
  { id: 'square', icon: <rect x="4" y="4" width="8" height="8" rx="1.2" /> },
  { id: 'dot', icon: <circle cx="8" cy="8" r="4" /> },
];

function IconChoice({
  icon,
  active,
  onClick,
  title,
}: {
  icon: React.ReactNode;
  active: boolean;
  onClick: () => void;
  title?: string;
}) {
  return (
    <button type="button" className={`choice ${active ? 'is-active' : ''}`} onClick={onClick} title={title}>
      <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
        {icon}
      </svg>
    </button>
  );
}

/* ------------------------------------------------------------------ *
 * Live preview (canvas for QR, canvas for barcodes)
 * ------------------------------------------------------------------ */
function LivePreview({
  mode,
  content,
  style,
  formatId,
  showText,
  valid,
  tilt,
  printNonce,
}: {
  mode: CodeKind;
  content: string;
  style: StyleConfig;
  formatId: string;
  showText: boolean;
  valid: boolean;
  tilt: boolean;
  printNonce: number;
}) {
  const qrHost = useRef<HTMLDivElement>(null);
  const bcHost = useRef<HTMLDivElement>(null);
  const qrRef = useRef<QRCodeStyling | null>(null);
  const [rot, setRot] = useState('');
  const [glare, setGlare] = useState<{ x: number; y: number; o: number }>({ x: 50, y: 50, o: 0 });

  const onTiltMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!tilt || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setRot(`rotateX(${(-py * 10).toFixed(2)}deg) rotateY(${(px * 12).toFixed(2)}deg) translateZ(0)`);
    setGlare({ x: (px + 0.5) * 100, y: (py + 0.5) * 100, o: 1 });
  };

  useEffect(() => {
    if (!qrHost.current) return;
    const qr = new QRCodeStyling(qrOptions('CODECRAFT', style, PREVIEW));
    qr.append(qrHost.current);
    qrRef.current = qr;
    return () => {
      qrRef.current = null;
      if (qrHost.current) qrHost.current.innerHTML = '';
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!qrRef.current) return;
    try {
      qrRef.current.update(qrOptions(valid && content ? content : ' ', style, PREVIEW));
    } catch {
      /* ignore invalid payloads while typing */
    }
  }, [content, style, valid, mode]);

  useEffect(() => {
    if (mode !== 'barcode' || !bcHost.current) return;
    bcHost.current.innerHTML = '';
    if (!valid || !content) return;
    try {
      const canvas = barcodeCanvas({ formatId, text: content, style, showText, scale: 3, height: 16 });
      canvas.style.maxWidth = '100%';
      canvas.style.height = 'auto';
      bcHost.current.appendChild(canvas);
    } catch {
      /* ignore */
    }
  }, [mode, content, style, formatId, showText, valid]);

  return (
    <div
      className={`plate ${style.transparent ? 'is-transparent' : ''}`}
      style={rot ? { transform: rot } : undefined}
      onMouseMove={onTiltMove}
      onMouseLeave={() => {
        setRot('');
        setGlare((g) => ({ ...g, o: 0 }));
      }}
    >
      <div className="print-sweep" key={printNonce} aria-hidden />
      <div
        className="plate-glare"
        aria-hidden
        style={{
          opacity: glare.o,
          background: `radial-gradient(330px circle at ${glare.x}% ${glare.y}%, rgba(255,255,255,0.3), transparent 62%)`,
        }}
      />
      <div ref={qrHost} style={{ display: mode === 'qr' ? 'block' : 'none', width: '100%', height: '100%' }} />
      <div
        ref={bcHost}
        style={{ display: mode === 'barcode' ? 'grid' : 'none', placeItems: 'center', width: '100%', height: '100%' }}
      />
      {(!valid || !content) && <div className="plate-empty">{t('errEmptyPreview')}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ *
 * Studio page
 * ------------------------------------------------------------------ */
export function Studio({ seed, onOpenLibrary }: { seed: StudioSeed | null; onOpenLibrary: () => void }) {
  const { settings, toast, bumpData, dataVersion, customTemplates, reloadTemplates, askConfirm, lang } = useApp();

  const [kindTab, setKindTab] = useState<'qr' | 'barcode' | 'matrix'>('qr');
  const [inspector, setInspector] = useState<'content' | 'design' | 'output'>('content');
  const [form, setForm] = useState<QrForm>(emptyForm);
  const [style, setStyle] = useState<StyleConfig>(cloneStyle(DEFAULT_STYLE));
  const [barcodeFormat, setBarcodeFormat] = useState('code128');
  const [barcodeText, setBarcodeText] = useState('CODECRAFT-2026');
  const [showText, setShowText] = useState(true);
  const [tilt3d, setTilt3d] = useState(true);
  const [printNonce, setPrintNonce] = useState(0);
  const [justCopied, setJustCopied] = useState(false);
  const [codeName, setCodeName] = useState('');
  const [exportFormat, setExportFormat] = useState<ExportFormat>('png');
  const [exportOpen, setExportOpen] = useState(false);
  const [tplModal, setTplModal] = useState(false);
  const [tplName, setTplName] = useState('');
  const [activeTpl, setActiveTpl] = useState<string>('classic-black');
  const [recent, setRecent] = useState<SavedCode[]>([]);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const logoInput = useRef<HTMLInputElement>(null);
  const lastSavedContent = useRef<string>('');

  const mode: CodeKind = kindTab === 'qr' ? 'qr' : 'barcode';
  const activeFormat = kindTab === 'matrix' ? 'datamatrix' : barcodeFormat;

  const qrPayload = useMemo(() => buildQrPayload(form), [form]);
  const bc = useMemo(() => validateBarcode(activeFormat, barcodeText), [activeFormat, barcodeText]);
  const valid = mode === 'qr' ? qrPayload.ok : bc.ok;
  const content = mode === 'qr' ? qrPayload.data : bc.value;
  const errors = qrPayload.errors;

  useEffect(() => {
    setRecent(db.listCodes({ limit: 8 }));
  }, [dataVersion]);

  useEffect(() => {
    if (!seed) return;
    if (seed.form) setForm(seed.form);
    if (seed.style) setStyle(cloneStyle(seed.style));
    if (seed.kind === 'qr') setKindTab('qr');
    if (seed.kind === 'barcode') {
      if (seed.formatId === 'datamatrix') setKindTab('matrix');
      else {
        setKindTab('barcode');
        if (seed.formatId) setBarcodeFormat(seed.formatId);
      }
      if (seed.barcodeText) setBarcodeText(seed.barcodeText);
    }
    if (seed.name) setCodeName(seed.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed?.nonce]);

  const set = <K extends keyof QrForm>(key: K, value: QrForm[K]) => setForm((prev) => ({ ...prev, [key]: value }));

  const patchStyle = (patch: Partial<StyleConfig>) => {
    setStyle((prev) => ({ ...prev, ...patch }));
    setActiveTpl('');
  };

  const defaultName = () =>
    mode === 'qr'
      ? `${t(QR_TYPES.find((x) => x.id === form.type)?.labelKey || 'tabQr')} — ${truncate(content, 22)}`
      : `${getFormat(activeFormat).name} — ${truncate(content, 22)}`;

  const target: ExportTarget = {
    kind: mode,
    content,
    style,
    formatId: activeFormat,
    showText,
    name: codeName.trim() || defaultName(),
  };

  const handleGenerate = async () => {
    if (!valid || !content) {
      toast(t('errEmptyPreview'), 'err');
      return null;
    }
    try {
      const thumb = await makeThumb(mode, content, style, { formatId: activeFormat, showText: false });
      const now = Date.now();
      const code: SavedCode = {
        id: uid('code'),
        kind: mode,
        format: mode === 'qr' ? form.type : activeFormat,
        name: codeName.trim() || defaultName(),
        content,
        payload: mode === 'qr' ? form : null,
        barcodeText: mode === 'barcode' ? barcodeText : '',
        style: cloneStyle(style),
        thumb,
        favorite: false,
        tags: '',
        createdAt: now,
        updatedAt: now,
        source: 'manual',
      };
      db.insertCode(code);
      bumpData();
      lastSavedContent.current = content;
      setPrintNonce((n) => n + 1);
      toast(t('saved'));
      return code;
    } catch {
      toast(t('exportFailed'), 'err');
      return null;
    }
  };

  useEffect(() => {
    const onSave = () => void handleGenerate();
    window.addEventListener('cc:save', onSave);
    return () => window.removeEventListener('cc:save', onSave);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mode, content, valid, codeName, style, activeFormat, barcodeText, form]);

  const openExport = async () => {
    if (settings.autoSave && valid && content && lastSavedContent.current !== content) {
      await handleGenerate();
    }
    setExportOpen(true);
  };

  const quickCopy = async () => {
    if (!valid) return;
    const ok = await copyTarget(target, 1024);
    toast(ok ? t('copied') : t('exportFailed'), ok ? 'ok' : 'err');
    if (ok) {
      setJustCopied(true);
      window.setTimeout(() => setJustCopied(false), 1400);
    }
  };

  const doPrint = async () => {
    if (!valid) return;
    await printSingle(target, 60);
  };

  const applyTemplate = (id: string, tplStyle: StyleConfig) => {
    setActiveTpl(id);
    setStyle({ ...cloneStyle(tplStyle), logo: style.logo, logoSize: style.logoSize, logoMargin: style.logoMargin });
  };

  const saveTemplate = () => {
    const name = tplName.trim();
    if (!name) return;
    db.insertTemplate({ id: uid('tpl'), name, builtin: false, style: cloneStyle(style) });
    reloadTemplates();
    setTplModal(false);
    setTplName('');
    toast(t('templateSaved'));
  };

  const deleteTemplate = async (id: string) => {
    if (settings.confirmDelete && !(await askConfirm(t('deleteConfirm'), t('irreversible')))) return;
    db.deleteTemplate(id);
    reloadTemplates();
    toast(t('deleted'));
  };

  const onLogoPicked = (file?: File | null) => {
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) {
      toast('Logo: max 3 MB', 'err');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => patchStyle({ logo: String(reader.result) });
    reader.readAsDataURL(file);
  };

  const loadCode = (code: SavedCode) => {
    setStyle(code.style ? cloneStyle(code.style) : cloneStyle(DEFAULT_STYLE));
    setCodeName(code.name);
    setActiveTpl('');
    if (code.kind === 'qr') {
      setKindTab('qr');
      if (code.payload) setForm(code.payload);
    } else {
      if (code.format === 'datamatrix') setKindTab('matrix');
      else {
        setKindTab('barcode');
        setBarcodeFormat(code.format);
      }
      setBarcodeText(code.barcodeText || code.content);
    }
    setInspector('content');
  };

  const removeCode = async (code: SavedCode) => {
    setMenuFor(null);
    if (settings.confirmDelete && !(await askConfirm(t('deleteConfirm'), code.name))) return;
    db.deleteCode(code.id);
    bumpData();
    toast(t('deleted'));
  };

  const bcFormat = getFormat(activeFormat);
  const bcFull = bc.ok ? barcodeFullText(activeFormat, bc.value) : '';
  const templates = [...BUILTIN_TEMPLATES, ...customTemplates];

  return (
    <div>
      <div className="studio">
        {/* ------------------------------ inspector ------------------------------ */}
        <section className="sheet inspector">
          <div className="inspector-head">
            <div className="kind-switch">
              <button className={kindTab === 'qr' ? 'is-active' : ''} onClick={() => setKindTab('qr')}>
                <QrCode size={13} /> QR
              </button>
              <button className={kindTab === 'barcode' ? 'is-active' : ''} onClick={() => setKindTab('barcode')}>
                <Barcode size={13} /> Barcode
              </button>
              <button className={kindTab === 'matrix' ? 'is-active' : ''} onClick={() => setKindTab('matrix')}>
                <Grid3x3 size={13} /> Matrix
              </button>
            </div>
          </div>

          <div className="inspector-tabs">
            <button className={`inspector-tab ${inspector === 'content' ? 'is-active' : ''}`} onClick={() => setInspector('content')}>
              {t('contentType')}
            </button>
            <button className={`inspector-tab ${inspector === 'design' ? 'is-active' : ''}`} onClick={() => setInspector('design')}>
              {t('designSettings')}
            </button>
            <button className={`inspector-tab ${inspector === 'output' ? 'is-active' : ''}`} onClick={() => setInspector('output')}>
              {t('batchOutput')}
            </button>
          </div>

          <div className="inspector-body">
            {inspector === 'content' && (
              <>
                {mode === 'qr' ? (
                  <>
                    <div className="type-grid">
                      {QR_TYPES.map((ty) => (
                        <button
                          key={ty.id}
                          className={`type-chip ${form.type === ty.id ? 'is-active' : ''}`}
                          onClick={() => set('type', ty.id)}
                          title={t(ty.labelKey)}
                        >
                          <span className="tone-tile" aria-hidden>
                            {TYPE_ICONS[ty.id]}
                          </span>
                          <span>{t(ty.labelKey)}</span>
                        </button>
                      ))}
                    </div>

                    {form.type === 'url' && (
                      <Field label={t('fieldUrl')} error={errors.url}>
                        <TextInput
                          className="mono"
                          placeholder="https://example.com"
                          value={form.url}
                          onChange={(e) => set('url', e.target.value)}
                          dir="ltr"
                        />
                      </Field>
                    )}

                    {form.type === 'text' && (
                      <Field label={t('fieldText')} error={errors.text}>
                        <TextArea value={form.text} onChange={(e) => set('text', e.target.value)} rows={4} />
                      </Field>
                    )}

                    {form.type === 'wifi' && (
                      <>
                        <Field label={t('fieldSsid')} error={errors.wifiSsid}>
                          <TextInput value={form.wifiSsid} onChange={(e) => set('wifiSsid', e.target.value)} placeholder="Home-WiFi" />
                        </Field>
                        <div className="form-grid">
                          <Field label={t('fieldPassword')} error={errors.wifiPassword}>
                            <TextInput
                              value={form.wifiPassword}
                              onChange={(e) => set('wifiPassword', e.target.value)}
                              disabled={form.wifiEnc === 'nopass'}
                              placeholder="••••••••"
                            />
                          </Field>
                          <Field label={t('fieldEncryption')}>
                            <Select value={form.wifiEnc} onChange={(e) => set('wifiEnc', e.target.value as QrForm['wifiEnc'])}>
                              <option value="WPA">WPA / WPA2</option>
                              <option value="WEP">WEP</option>
                              <option value="nopass">{t('freeBadge')}</option>
                            </Select>
                          </Field>
                        </div>
                        <div className="setting-row" style={{ border: 0, paddingTop: 0 }}>
                          <span className="lbl">{t('fieldHidden')}</span>
                          <Switch checked={form.wifiHidden} onChange={(v) => set('wifiHidden', v)} />
                        </div>
                      </>
                    )}

                    {form.type === 'phone' && (
                      <Field label={t('fieldPhone')} error={errors.phone}>
                        <TextInput
                          className="mono"
                          dir="ltr"
                          value={form.phone}
                          onChange={(e) => set('phone', e.target.value)}
                          placeholder="+98 21 1234 5678"
                        />
                      </Field>
                    )}

                    {form.type === 'sms' && (
                      <>
                        <Field label={t('fieldPhone')} error={errors.smsPhone}>
                          <TextInput className="mono" dir="ltr" value={form.smsPhone} onChange={(e) => set('smsPhone', e.target.value)} />
                        </Field>
                        <Field label={t('fieldMessage')}>
                          <TextArea value={form.smsMessage} onChange={(e) => set('smsMessage', e.target.value)} rows={3} />
                        </Field>
                      </>
                    )}

                    {form.type === 'email' && (
                      <>
                        <Field label={t('fieldEmail')} error={errors.emailTo}>
                          <TextInput
                            className="mono"
                            dir="ltr"
                            value={form.emailTo}
                            onChange={(e) => set('emailTo', e.target.value)}
                            placeholder="hello@codecraft.studio"
                          />
                        </Field>
                        <Field label={t('fieldSubject')}>
                          <TextInput value={form.emailSubject} onChange={(e) => set('emailSubject', e.target.value)} />
                        </Field>
                        <Field label={t('fieldBody')}>
                          <TextArea value={form.emailBody} onChange={(e) => set('emailBody', e.target.value)} rows={3} />
                        </Field>
                      </>
                    )}

                    {form.type === 'vcard' && (
                      <>
                        <div className="form-grid">
                          <Field label={t('fieldFirstName')} error={errors.vcFirst}>
                            <TextInput value={form.vcFirst} onChange={(e) => set('vcFirst', e.target.value)} />
                          </Field>
                          <Field label={t('fieldLastName')}>
                            <TextInput value={form.vcLast} onChange={(e) => set('vcLast', e.target.value)} />
                          </Field>
                          <Field label={t('fieldOrg')}>
                            <TextInput value={form.vcOrg} onChange={(e) => set('vcOrg', e.target.value)} />
                          </Field>
                          <Field label={t('fieldJobTitle')}>
                            <TextInput value={form.vcTitle} onChange={(e) => set('vcTitle', e.target.value)} />
                          </Field>
                          <Field label={t('fieldPhone')}>
                            <TextInput className="mono" dir="ltr" value={form.vcPhone} onChange={(e) => set('vcPhone', e.target.value)} />
                          </Field>
                          <Field label={t('fieldEmail')} error={errors.vcEmail}>
                            <TextInput className="mono" dir="ltr" value={form.vcEmail} onChange={(e) => set('vcEmail', e.target.value)} />
                          </Field>
                        </div>
                        <Field label={t('fieldWebsite')}>
                          <TextInput className="mono" dir="ltr" value={form.vcSite} onChange={(e) => set('vcSite', e.target.value)} />
                        </Field>
                        <Field label={t('fieldAddress')}>
                          <TextInput value={form.vcAddress} onChange={(e) => set('vcAddress', e.target.value)} />
                        </Field>
                      </>
                    )}

                    {form.type === 'geo' && (
                      <>
                        <div className="form-grid">
                          <Field label={t('fieldLat')} error={errors.geoLat}>
                            <TextInput className="mono" dir="ltr" value={form.geoLat} onChange={(e) => set('geoLat', e.target.value)} />
                          </Field>
                          <Field label={t('fieldLng')} error={errors.geoLng}>
                            <TextInput className="mono" dir="ltr" value={form.geoLng} onChange={(e) => set('geoLng', e.target.value)} />
                          </Field>
                        </div>
                        <Field label={t('fieldLabel')}>
                          <TextInput value={form.geoLabel} onChange={(e) => set('geoLabel', e.target.value)} />
                        </Field>
                      </>
                    )}

                    {form.type === 'event' && (
                      <>
                        <Field label={t('fieldEvTitle')} error={errors.evTitle}>
                          <TextInput value={form.evTitle} onChange={(e) => set('evTitle', e.target.value)} />
                        </Field>
                        <div className="form-grid">
                          <Field label={t('fieldEvStart')} error={errors.evStart}>
                            <TextInput type="datetime-local" value={form.evStart} onChange={(e) => set('evStart', e.target.value)} />
                          </Field>
                          <Field label={t('fieldEvEnd')} error={errors.evEnd}>
                            <TextInput type="datetime-local" value={form.evEnd} onChange={(e) => set('evEnd', e.target.value)} />
                          </Field>
                        </div>
                        <Field label={t('fieldEvLocation')}>
                          <TextInput value={form.evLocation} onChange={(e) => set('evLocation', e.target.value)} />
                        </Field>
                      </>
                    )}

                    {form.type === 'social' && (
                      <>
                        <Field label={t('fieldNetwork')}>
                          <Select value={form.social} onChange={(e) => set('social', e.target.value as QrForm['social'])}>
                            {SOCIAL_NETWORKS.map((n) => (
                              <option key={n.id} value={n.id}>
                                {n.name}
                              </option>
                            ))}
                          </Select>
                        </Field>
                        <Field label={t('fieldHandle')} error={errors.socialHandle}>
                          <TextInput
                            className="mono"
                            dir="ltr"
                            value={form.socialHandle}
                            onChange={(e) => set('socialHandle', e.target.value)}
                            placeholder="@username"
                          />
                        </Field>
                      </>
                    )}

                    {form.type === 'telegram' && (
                      <Field label={t('fieldTgUser')} error={errors.tgUser}>
                        <TextInput className="mono" dir="ltr" value={form.tgUser} onChange={(e) => set('tgUser', e.target.value)} placeholder="@username" />
                      </Field>
                    )}
                  </>
                ) : (
                  <>
                    <Field label={t('barcodeFormat')}>
                      <Select
                        value={activeFormat}
                        onChange={(e) => {
                          const v = e.target.value;
                          if (v === 'datamatrix') setKindTab('matrix');
                          else {
                            setKindTab('barcode');
                            setBarcodeFormat(v);
                          }
                        }}
                      >
                        {BARCODE_FORMATS.map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.name}
                          </option>
                        ))}
                      </Select>
                    </Field>
                    <Field
                      label={t('barcodeData')}
                      error={bc.error}
                      hint={`${bcFormat.usage[lang]} · ${t('checkDigit')}: ${bc.checkDigit ?? '—'}`}
                    >
                      <TextInput
                        className="mono"
                        dir="ltr"
                        value={barcodeText}
                        onChange={(e) => setBarcodeText(e.target.value)}
                        placeholder={activeFormat === 'codabar' ? 'A123456789B' : bcFormat.sample}
                      />
                    </Field>
                    <div className="setting-row" style={{ border: 0 }}>
                      <span className="lbl">{t('showText')}</span>
                      <Switch checked={showText} onChange={setShowText} />
                    </div>
                    {bc.ok && (
                      <div className="content-chip" style={{ marginTop: 8 }}>
                        {bcFull}
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {inspector === 'design' && (
              <>
                <div className="design-grid">
                  <ColorField label={t('mainColor')} value={style.fg} onChange={(v) => patchStyle({ fg: v })} />
                  <ColorField label={t('backColor')} value={style.bg} onChange={(v) => patchStyle({ bg: v })} />
                </div>

                <div className="setting-row">
                  <span className="lbl">{t('gradient')}</span>
                  <Switch checked={style.gradient} onChange={(v) => patchStyle({ gradient: v })} />
                </div>
                {style.gradient && (
                  <>
                    <div className="design-grid" style={{ marginTop: 6 }}>
                      <ColorField label={`${t('mainColor')} 2`} value={style.fg2} onChange={(v) => patchStyle({ fg2: v })} />
                      <Field label={t('gradient')}>
                        <Select
                          value={style.gradientType}
                          onChange={(e) => patchStyle({ gradientType: e.target.value as StyleConfig['gradientType'] })}
                        >
                          <option value="linear">{t('gradientLinear')}</option>
                          <option value="radial">{t('gradientRadial')}</option>
                        </Select>
                      </Field>
                    </div>
                    <Field label={`${t('outputSize')} · ${style.gradientRotation}°`}>
                      <Slider value={style.gradientRotation} min={0} max={360} onChange={(v) => patchStyle({ gradientRotation: v })} />
                    </Field>
                  </>
                )}

                {mode === 'qr' && (
                  <>
                    <Field label={t('dotShape')}>
                      <div className="choice-row">
                        {DOT_ICONS.map((d) => (
                          <IconChoice
                            key={d.id}
                            icon={d.icon}
                            active={style.dotsType === d.id}
                            onClick={() => patchStyle({ dotsType: d.id })}
                            title={d.id}
                          />
                        ))}
                      </div>
                    </Field>
                    <div className="form-grid">
                      <Field label={t('cornerShape')}>
                        <div className="choice-row">
                          {CORNER_SQ.map((d) => (
                            <IconChoice
                              key={d.id}
                              icon={d.icon}
                              active={style.cornerSquare === d.id}
                              onClick={() => patchStyle({ cornerSquare: d.id })}
                            />
                          ))}
                        </div>
                      </Field>
                      <Field label={t('cornerDotShape')}>
                        <div className="choice-row">
                          {CORNER_DOT.map((d) => (
                            <IconChoice
                              key={d.id}
                              icon={d.icon}
                              active={style.cornerDot === d.id}
                              onClick={() => patchStyle({ cornerDot: d.id })}
                            />
                          ))}
                        </div>
                      </Field>
                    </div>

                    <Field label={t('logoOptional')}>
                      <div className="logo-row">
                        <div className="logo-preview">{style.logo ? <img src={style.logo} alt="" /> : <ImageIcon size={15} />}</div>
                        <Button size="sm" variant="outline" icon={<Upload size={13} />} onClick={() => logoInput.current?.click()}>
                          {t('chooseImage')}
                        </Button>
                        {style.logo && (
                          <IconButton label={t('remove')} onClick={() => patchStyle({ logo: null })}>
                            <X size={14} />
                          </IconButton>
                        )}
                        <input
                          ref={logoInput}
                          type="file"
                          accept="image/png,image/jpeg,image/svg+xml,image/webp"
                          hidden
                          onChange={(e) => {
                            onLogoPicked(e.target.files?.[0]);
                            e.target.value = '';
                          }}
                        />
                      </div>
                    </Field>
                    {style.logo && (
                      <Field label={`${t('logoSize')} · ${Math.round(style.logoSize * 100)}%`}>
                        <Slider value={style.logoSize} min={0.15} max={0.5} step={0.01} onChange={(v) => patchStyle({ logoSize: v })} />
                      </Field>
                    )}
                  </>
                )}

                <div className="form-grid">
                  <Field label={t('errorCorrection')}>
                    <Select value={style.ecl} onChange={(e) => patchStyle({ ecl: e.target.value as StyleConfig['ecl'] })}>
                      <option value="L">L · 7%</option>
                      <option value="M">M · 15%</option>
                      <option value="Q">Q · 25%</option>
                      <option value="H">H · 30%</option>
                    </Select>
                  </Field>
                  <Field label={t('outputSize')}>
                    <Select value={style.size} onChange={(e) => patchStyle({ size: Number(e.target.value) })}>
                      {[256, 512, 768, 1024, 2048].map((v) => (
                        <option key={v} value={v}>
                          {v} px
                        </option>
                      ))}
                    </Select>
                  </Field>
                </div>

                <Field label={`${t('safetyMargin')} · ${style.margin}`}>
                  <Slider value={style.margin} min={0} max={32} onChange={(v) => patchStyle({ margin: v })} />
                </Field>

                <div className="setting-row">
                  <span className="lbl">{t('transparentBg')}</span>
                  <Switch checked={style.transparent} onChange={(v) => patchStyle({ transparent: v })} />
                </div>

                <div className="row" style={{ gap: 6, marginTop: 14, flexWrap: 'wrap' }}>
                  <Button
                    size="sm"
                    variant="ghost"
                    icon={<RefreshCw size={13} />}
                    onClick={() => {
                      setStyle(cloneStyle(DEFAULT_STYLE));
                      setActiveTpl('classic-black');
                    }}
                  >
                    {t('reset')}
                  </Button>
                  <Button size="sm" variant="ghost" icon={<Plus size={13} />} onClick={() => setTplModal(true)}>
                    {t('saveTemplate')}
                  </Button>
                </div>
              </>
            )}

            {inspector === 'output' && (
              <>
                <Field label={t('format')}>
                  <div className="type-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', marginBottom: 6 }}>
                    {(['png', 'svg', 'jpeg', 'pdf'] as ExportFormat[]).map((f) => (
                      <button
                        key={f}
                        className={`type-chip ${exportFormat === f ? 'is-active' : ''}`}
                        onClick={() => setExportFormat(f)}
                      >
                        <span className="mono" style={{ fontSize: 10, letterSpacing: '0.06em' }}>
                          {f.toUpperCase()}
                        </span>
                      </button>
                    ))}
                  </div>
                </Field>

                <Field label={t('size')}>
                  <Select value={style.size} onChange={(e) => patchStyle({ size: Number(e.target.value) })}>
                    {[256, 512, 768, 1024, 2048].map((v) => (
                      <option key={v} value={v}>
                        {v} × {v} px
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label={t('name')} hint={t('optional')}>
                  <TextInput value={codeName} onChange={(e) => setCodeName(e.target.value)} placeholder={defaultName()} />
                </Field>

                <div className="setting-row">
                  <span className="lbl">{t('transparentBg')}</span>
                  <Switch checked={style.transparent} onChange={(v) => patchStyle({ transparent: v })} />
                </div>

                <div className="row" style={{ gap: 6, marginTop: 16, flexWrap: 'wrap' }}>
                  <Button variant="primary" icon={<Download size={14} />} onClick={openExport} disabled={!valid}>
                    {t('download')}
                  </Button>
                  <Button variant="outline" icon={<Copy size={14} />} onClick={quickCopy} disabled={!valid}>
                    {t('copy')}
                  </Button>
                  <Button variant="ghost" icon={<Printer size={14} />} onClick={doPrint} disabled={!valid}>
                    {t('print')}
                  </Button>
                </div>
                <div className="field-hint" style={{ marginTop: 10 }}>
                  {exportFormat === 'svg' ? 'vector · true SVG' : exportFormat === 'pdf' ? 'PDF · A4 / A5 / Letter' : `${exportFormat.toUpperCase()} · ${style.size}px`}
                </div>
              </>
            )}
          </div>

          <div className="inspector-foot">
            <Button
              variant="primary"
              size="lg"
              block
              icon={<Play size={15} />}
              onClick={() => void handleGenerate()}
              disabled={!valid}
            >
              {t('generate')}
            </Button>
          </div>
        </section>

        {/* ------------------------------ stage ------------------------------ */}
        <div className="stage-col">
          <section className="stage">
            <div className="stage-head">
              <div className="stage-meta">
                <span className="micro">preview</span>
                <span className="badge">
                  {mode === 'qr' ? 'QR' : getFormat(activeFormat).name} · {style.size}px
                </span>
                <span className="badge">ECL {style.ecl}</span>
                <button
                  type="button"
                  className={`action ${tilt3d ? 'is-on' : ''}`}
                  aria-pressed={tilt3d}
                  onClick={() => setTilt3d((v) => !v)}
                  title={t('preview3d')}
                >
                  3D · {t('preview3d')}
                </button>
              </div>
              <div className="live">
                <i className="pulse" /> {t('livePreview')}
              </div>
            </div>

            <div className="stage-main">
              <div className="plate-wrap">
                <LivePreview mode={mode} content={content} style={style} formatId={activeFormat} showText={showText} valid={valid} tilt={tilt3d} printNonce={printNonce} />
                {printNonce > 0 && (
                  <div className="stamp" key={`stamp-${printNonce}`} aria-hidden>
                    {t('saved')}
                  </div>
                )}
              </div>

              <aside className="stage-side">
                <div className="spec">
                  <div className="spec-row">
                    <span>format</span>
                    <b>{mode === 'qr' ? 'QR Code' : getFormat(activeFormat).name}</b>
                  </div>
                  <div className="spec-row">
                    <span>size</span>
                    <b>
                      {style.size} × {style.size}
                    </b>
                  </div>
                  <div className="spec-row">
                    <span>ecl</span>
                    <b>{mode === 'qr' ? style.ecl : '—'}</b>
                  </div>
                  <div className="spec-row">
                    <span>quiet zone</span>
                    <b>{style.margin}</b>
                  </div>
                  <div className="spec-row">
                    <span>output</span>
                    <b>{exportFormat.toUpperCase()}</b>
                  </div>
                </div>

                <div className="content-chip" title={content}>
                  {content || '—'}
                </div>

                <div className="side-actions">
                  <button className={`action ${justCopied ? 'is-on' : ''}`} onClick={quickCopy} disabled={!valid} aria-live="polite">
                    {justCopied ? <Check size={12} /> : <Copy size={12} />} {justCopied ? t('copied') : t('copy')}
                  </button>
                  <button className="action" onClick={openExport} disabled={!valid}>
                    <Download size={12} /> {t('download')}
                  </button>
                  <button className="action" onClick={doPrint} disabled={!valid}>
                    <Printer size={12} /> {t('print')}
                  </button>
                </div>
              </aside>
            </div>
          </section>

          <section className="sheet film-block">
            <div className="film-head">
              <div className="card-title">
                <Sparkles size={13} /> {t('templates')}
              </div>
              <div className="row" style={{ gap: 6 }}>
                <button className="ghost-btn" onClick={() => setTplModal(true)} title={t('saveTemplate')}>
                  <Plus size={14} />
                </button>
                <button className="ghost-btn" onClick={onOpenLibrary} title={t('viewerAll')}>
                  {t('viewerAll')}
                </button>
              </div>
            </div>
            <div className="film">
              {templates.map((tpl) => (
                <button
                  key={tpl.id}
                  className={`film-item ${activeTpl === tpl.id ? 'is-active' : ''}`}
                  onClick={() => applyTemplate(tpl.id, tpl.style)}
                  title={tpl.name}
                >
                  <span className="film-thumb">
                    <FilmThumb tpl={tpl} />
                  </span>
                  <span className="film-cap">{tpl.name}</span>
                </button>
              ))}
            </div>

            {customTemplates.length > 0 && (
              <div className="mini-list" style={{ marginTop: 6 }}>
                {customTemplates.slice(0, 3).map((tpl) => (
                  <div className="mini-row" key={tpl.id}>
                    <span
                      style={{
                        width: 26,
                        height: 26,
                        borderRadius: 6,
                        background: tpl.style.bg,
                        border: '1px solid var(--line)',
                        flex: '0 0 26px',
                        display: 'grid',
                        placeItems: 'center',
                      }}
                    >
                      <span style={{ width: 10, height: 10, borderRadius: 2, background: tpl.style.fg }} />
                    </span>
                    <div className="txt" onClick={() => applyTemplate(tpl.id, tpl.style)} style={{ cursor: 'pointer' }}>
                      <b>{tpl.name}</b>
                      <span>{t('custom')}</span>
                    </div>
                    <IconButton label={t('delete')} onClick={() => deleteTemplate(tpl.id)}>
                      <Trash2 size={13} />
                    </IconButton>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* ------------------------------ shelf ------------------------------ */}
      <section className="shelf">
        <div className="shelf-head">
          <div className="card-title">
            <QrCode size={13} /> {t('savedCodes')}
          </div>
          <button className="ghost-btn" onClick={onOpenLibrary}>
            {t('viewerAll')}
          </button>
        </div>

        {recent.length === 0 ? (
          <div className="shelf-empty">
            {t('noCodes')} {t('noCodesHint')}
          </div>
        ) : (
          <div className="shelf-track">
            {recent.map((code) => (
              <div className="shelf-card" key={code.id} onClick={() => loadCode(code)}>
                <div className="shelf-thumb">{code.thumb ? <img src={code.thumb} alt={code.name} /> : <QrCode size={24} />}</div>
                <div className="row-between" style={{ gap: 4 }}>
                  <div style={{ minWidth: 0 }}>
                    <div className="shelf-name">{code.name}</div>
                    <div className="shelf-sub">
                      {formatDate(code.updatedAt, lang, settings.dateFormat)} · {relativeDay(code.updatedAt, lang)}
                    </div>
                  </div>
                  <IconButton
                    label={t('actions')}
                    onClick={(e) => {
                      e.stopPropagation();
                      setMenuFor((v) => (v === code.id ? null : code.id));
                    }}
                  >
                    <span style={{ letterSpacing: 1 }}>•••</span>
                  </IconButton>
                </div>
                {menuFor === code.id && (
                  <div
                    className="sheet"
                    style={{ position: 'absolute', insetInlineEnd: 8, top: 36, zIndex: 12, padding: 6, minWidth: 150 }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button className="btn btn-ghost btn-sm btn-block" style={{ justifyContent: 'flex-start' }} onClick={() => removeCode(code)}>
                      <Trash2 size={13} /> {t('delete')}
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      <ExportModal
        open={exportOpen}
        onClose={() => setExportOpen(false)}
        target={target}
        defaultName={defaultName()}
        initialFormat={exportFormat}
      />

      <Modal
        open={tplModal}
        title={t('saveTemplate')}
        onClose={() => setTplModal(false)}
        width={380}
        footer={
          <>
            <Button variant="ghost" onClick={() => setTplModal(false)}>
              {t('cancel')}
            </Button>
            <Button variant="primary" onClick={saveTemplate} disabled={!tplName.trim()}>
              {t('save')}
            </Button>
          </>
        }
      >
        <Field label={t('templateName')}>
          <TextInput value={tplName} onChange={(e) => setTplName(e.target.value)} placeholder="Champagne 2" autoFocus />
        </Field>
      </Modal>
    </div>
  );
}

function FilmThumb({ tpl }: { tpl: { id: string; style: StyleConfig } }) {
  const [thumb, setThumb] = useState('');
  useEffect(() => {
    let alive = true;
    makeThumb('qr', 'https://codecraft.studio', { ...tpl.style, transparent: false }, {}).then((url) => {
      if (alive) setThumb(url);
    });
    return () => {
      alive = false;
    };
  }, [tpl.id]);
  return thumb ? <img src={thumb} alt="" /> : <span className="spinner" />;
}
