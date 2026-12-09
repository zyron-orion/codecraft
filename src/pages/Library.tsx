import React, { useEffect, useMemo, useState } from 'react';
import {
  Copy,
  Download,
  Layers,
  Library as LibraryIcon,
  Pencil,
  Plus,
  QrCode,
  Search,
  Star,
  Trash2,
  Wand2,
} from '../components/icons';
import { Badge, Button, Card, EmptyState, Field, Modal, Select, TextInput } from '../components/ui';
import { ExportModal } from '../components/ExportModal';
import { useApp } from '../store';
import { t } from '../i18n';
import * as db from '../lib/db';
import { formatDate, relativeDay, truncate, uid } from '../lib/format';
import type { SavedCode } from '../types';
import type { ExportTarget } from '../lib/export';
import type { StudioSeed } from './Studio';
import { getFormat } from '../lib/barcode';

export function LibraryPage({
  onOpenStudio,
  initialQuery,
  queryNonce,
}: {
  onOpenStudio: (seed: StudioSeed) => void;
  initialQuery: string;
  queryNonce: number;
}) {
  const { settings, lang, toast, askConfirm, bumpData, dataVersion } = useApp();
  const [query, setQuery] = useState(initialQuery || '');
  const [kind, setKind] = useState<'all' | 'qr' | 'barcode'>('all');
  const [fav, setFav] = useState(false);
  const [sort, setSort] = useState<'newest' | 'oldest' | 'name'>('newest');
  const [limit, setLimit] = useState(60);
  const [codes, setCodes] = useState<SavedCode[]>([]);
  const [allCount, setAllCount] = useState(0);
  const [exportCode, setExportCode] = useState<SavedCode | null>(null);
  const [editCode, setEditCode] = useState<SavedCode | null>(null);
  const [editName, setEditName] = useState('');
  const [editTags, setEditTags] = useState('');

  useEffect(() => {
    if (queryNonce) setQuery(initialQuery || '');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queryNonce]);

  useEffect(() => {
    setCodes(db.listCodes({ search: query, kind, favorites: fav, sort, limit }));
    setAllCount(db.countCodes());
  }, [query, kind, fav, sort, limit, dataVersion]);

  const openSeed = (code: SavedCode) => {
    onOpenStudio({
      kind: code.kind,
      formatId: code.kind === 'barcode' ? code.format : undefined,
      barcodeText: code.barcodeText,
      form: code.payload || undefined,
      style: code.style,
      name: code.name,
    });
  };

  const toggleFav = (code: SavedCode) => {
    db.updateCode(code.id, { favorite: !code.favorite });
    bumpData();
  };

  const remove = async (code: SavedCode) => {
    if (settings.confirmDelete && !(await askConfirm(t('deleteConfirm'), code.name))) return;
    db.deleteCode(code.id);
    bumpData();
    toast(t('deleted'));
  };

  const duplicate = (code: SavedCode) => {
    const now = Date.now();
    db.insertCode({
      ...code,
      id: uid('code'),
      name: `${code.name} (${t('duplicate')})`,
      createdAt: now,
      updatedAt: now,
    });
    bumpData();
    toast(t('saved'));
  };

  const saveEdit = () => {
    if (!editCode) return;
    db.updateCode(editCode.id, { name: editName.trim() || editCode.name, tags: editTags.trim() });
    setEditCode(null);
    bumpData();
    toast(t('saved'));
  };

  const target: ExportTarget | null = useMemo(() => {
    if (!exportCode) return null;
    return {
      kind: exportCode.kind,
      content: exportCode.content,
      style: exportCode.style,
      formatId: exportCode.kind === 'barcode' ? exportCode.format : undefined,
      showText: true,
      name: exportCode.name,
    };
  }, [exportCode]);

  return (
    <div>
      <div className="toolbar">
        <div className="search-wrap" style={{ flex: '1 1 280px', minWidth: 200 }}>
          <Search size={16} />
          <input
            className="search-input"
            placeholder={t('searchLibrary')}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
        {(['all', 'qr', 'barcode'] as const).map((k) => (
          <button key={k} className={`chip ${kind === k ? 'is-active' : ''}`} onClick={() => setKind(k)}>
            {k === 'all' ? t('all') : k === 'qr' ? 'QR' : 'Barcode'}
          </button>
        ))}
        <button className={`chip ${fav ? 'is-active' : ''}`} onClick={() => setFav((v) => !v)}>
          <Star size={12} style={{ verticalAlign: '-1px', marginInlineEnd: 4 }} />
          {t('favorites')}
        </button>
        <div style={{ minWidth: 150 }}>
          <Select value={sort} onChange={(e) => setSort(e.target.value as typeof sort)}>
            <option value="newest">{t('sortNewest')}</option>
            <option value="oldest">{t('sortOldest')}</option>
            <option value="name">{t('sortName')}</option>
          </Select>
        </div>
        <Badge tone="muted">
          {codes.length} / {allCount}
        </Badge>
      </div>

      {codes.length === 0 ? (
        <Card className="panel">
          <EmptyState
            icon={<LibraryIcon size={22} />}
            title={t('noCodes')}
            hint={t('noCodesHint')}
            action={
              <Button
                variant="primary"
                size="sm"
                icon={<Plus size={14} />}
                onClick={() => onOpenStudio({ nonce: Date.now() })}
              >
                {t('generate')}
              </Button>
            }
          />
        </Card>
      ) : (
        <div className="lib-grid">
          {codes.map((code) => (
            <div className="lib-card" key={code.id}>
              <div className="lib-thumb" onClick={() => openSeed(code)} style={{ cursor: 'pointer' }}>
                {code.thumb ? <img src={code.thumb} alt={code.name} /> : <QrCode size={28} />}
              </div>
              <div className="lib-title-row">
                <div className="lib-title" title={code.name}>
                  {code.name}
                </div>
                <button className={`star-btn ${code.favorite ? 'is-on' : ''}`} onClick={() => toggleFav(code)} aria-label="favourite">
                  <Star size={15} fill={code.favorite ? 'currentColor' : 'none'} />
                </button>
              </div>
              <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
                <Badge tone="gold">{code.kind === 'qr' ? 'QR' : getFormat(code.format).name}</Badge>
                <Badge tone="muted">{t(code.source === 'scan' ? 'kindScan' : code.source === 'batch' ? 'kindBatch' : 'kindManual')}</Badge>
              </div>
              <div className="lib-meta">
                <span>{formatDate(code.updatedAt, lang, settings.dateFormat)}</span>
                <span>{relativeDay(code.updatedAt, lang)}</span>
              </div>
              <div className="content-chip" style={{ maxHeight: 34, fontSize: 9.5 }}>
                {truncate(code.content, 80)}
              </div>
              <div className="lib-actions">
                <Button size="sm" variant="ghost" icon={<Wand2 size={13} />} onClick={() => openSeed(code)} title={t('openInStudio')}>
                  {t('edit')}
                </Button>
                <Button size="sm" variant="ghost" icon={<Download size={13} />} onClick={() => setExportCode(code)}>
                  {t('download')}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Copy size={13} />}
                  onClick={() => duplicate(code)}
                  title={t('duplicate')}
                  aria-label={`${t('duplicate')}: ${code.name}`}
                >
                  {''}
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<Pencil size={13} />}
                  onClick={() => {
                    setEditCode(code);
                    setEditName(code.name);
                    setEditTags(code.tags);
                  }}
                  title={t('rename')}
                >
                  {''}
                </Button>
                <Button size="sm" variant="ghost" icon={<Trash2 size={13} />} onClick={() => remove(code)}>
                  {''}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {codes.length >= limit && (
        <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
          <Button variant="outline" icon={<Layers size={14} />} onClick={() => setLimit((l) => l + 60)}>
            {t('total')}: {codes.length} — {t('next')}
          </Button>
        </div>
      )}

      <ExportModal
        open={!!exportCode}
        onClose={() => setExportCode(null)}
        target={target}
        defaultName={exportCode?.name || 'codecraft'}
      />

      <Modal
        open={!!editCode}
        title={t('edit')}
        onClose={() => setEditCode(null)}
        width={400}
        footer={
          <>
            <Button variant="ghost" onClick={() => setEditCode(null)}>
              {t('cancel')}
            </Button>
            <Button variant="primary" onClick={saveEdit}>
              {t('save')}
            </Button>
          </>
        }
      >
        <Field label={t('name')}>
          <TextInput value={editName} onChange={(e) => setEditName(e.target.value)} autoFocus />
        </Field>
        <Field label={t('description')} hint={t('optional')}>
          <TextInput value={editTags} onChange={(e) => setEditTags(e.target.value)} placeholder="tag1, tag2" />
        </Field>
      </Modal>
    </div>
  );
}
