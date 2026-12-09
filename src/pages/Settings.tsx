import React, { useEffect, useState } from 'react';
import {
  Archive,
  Database,
  FolderOpen,
  HardDrive,
  Languages,
  Moon,
  RotateCcw,
  ScanLine,
  ShieldCheck,
  Sun,
  Trash2,
  Palette,
} from '../components/icons';
import { Badge, Button, Card, Field, Select, Switch } from '../components/ui';
import { useApp } from '../store';
import { t } from '../i18n';
import * as db from '../lib/db';
import { bytesLabel } from '../lib/format';
import { base64ToBytes, bytesToBase64, cc, isElectron, saveBlob } from '../lib/platform';
import type { Accent, AppSettings, Lang, Theme } from '../types';

const ACCENTS: { id: Accent; key: string; hi: string; base: string; deep: string }[] = [
  { id: 'coral', key: 'accentCoral', hi: '#FF9B78', base: '#FF6A3D', deep: '#C2441D' },
  { id: 'teal', key: 'accentTeal', hi: '#5EEAD4', base: '#14B8A6', deep: '#0F766E' },
  { id: 'amber', key: 'accentAmber', hi: '#FCD34D', base: '#F59E0B', deep: '#B45309' },
  { id: 'sky', key: 'accentSky', hi: '#7DD3FC', base: '#38BDF8', deep: '#0369A1' },
];

export function SettingsPage() {
  const { settings, patchSettings, resetAllSettings, toast, askConfirm, appInfo, bumpData, dataVersion, reloadTemplates } = useApp();
  const [stats, setStats] = useState({ codes: 0, scans: 0, templates: 0, bytes: 0 });
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setStats(db.stats());
  }, [dataVersion, settings]);

  const chooseDir = async () => {
    if (!cc) return;
    const dir = await cc.openDirDialog({ title: t('settingsOutputDir'), defaultPath: settings.outputDir || appInfo?.pictures });
    if (dir) patchSettings({ outputDir: dir });
  };

  const doBackup = async () => {
    setBusy(true);
    try {
      const bytes = db.exportDbBytes();
      const payload = JSON.stringify({
        app: 'CODECRAFT',
        format: 1,
        createdAt: new Date().toISOString(),
        db: bytesToBase64(bytes),
      });
      const blob = new Blob([payload], { type: 'application/json' });
      const stamp = new Date().toISOString().slice(0, 10);
      if (cc) {
        await cc.backupCreate(await blob.arrayBuffer().then((b) => bytesToBase64(new Uint8Array(b))), `CODECRAFT-backup-${stamp}.ccbackup`);
      } else {
        await saveBlob(blob, `CODECRAFT-backup-${stamp}.ccbackup`, [{ name: 'backup', extensions: ['ccbackup'] }]);
      }
      toast(t('saved'));
    } catch {
      toast(t('exportFailed'), 'err');
    } finally {
      setBusy(false);
    }
  };

  const doRestore = async () => {
    if (!cc) return;
    const file = await cc.backupRestore();
    if (!file) return;
    const ok = await askConfirm(t('settingsRestoreConfirm'), t('irreversible'));
    if (!ok) return;
    setBusy(true);
    try {
      const read = await cc.readText(file);
      if (!read.ok || !read.text) throw new Error('read');
      const parsed = JSON.parse(read.text) as { app?: string; db?: string };
      if (parsed.app !== 'CODECRAFT' || !parsed.db) throw new Error('format');
      await db.replaceDb(base64ToBytes(parsed.db));
      reloadTemplates();
      bumpData();
      toast(t('settingsRestoreOk'));
    } catch {
      toast(t('settingsRestoreFail'), 'err');
    } finally {
      setBusy(false);
    }
  };

  const clearData = async () => {
    const ok = await askConfirm(t('deleteConfirm'), t('irreversible'));
    if (!ok) return;
    db.clearCodes();
    db.clearScans();
    bumpData();
    toast(t('deleted'));
  };

  return (
    <div className="settings-grid">
      <Card className="panel">
        <div className="card-title" style={{ marginBottom: 6 }}>
          <Palette size={15} /> {t('settingsAppearance')}
        </div>

        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">{t('settingsDark')} / {t('settingsLight')}</span>
            <span className="hint">{t('settingsAppearance')}</span>
          </div>
          <div className="row" style={{ gap: 6 }}>
            <Button
              size="sm"
              variant={settings.theme === 'dark' ? 'primary' : 'outline'}
              icon={<Moon size={14} />}
              onClick={() => patchSettings({ theme: 'dark' as Theme })}
            >
              {t('settingsDark')}
            </Button>
            <Button
              size="sm"
              variant={settings.theme === 'light' ? 'primary' : 'outline'}
              icon={<Sun size={14} />}
              onClick={() => patchSettings({ theme: 'light' as Theme })}
            >
              {t('settingsLight')}
            </Button>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">{t('accent')}</span>
            <span className="hint">{t('accentCoral')} / {t('accentTeal')} / {t('accentAmber')} / {t('accentSky')}</span>
          </div>
          <div className="row" style={{ gap: 8 }}>
            {ACCENTS.map((a) => (
              <button
                key={a.id}
                type="button"
                className={`accent-swatch ${settings.accent === a.id ? 'is-active' : ''}`}
                style={{ ['--tile-hi' as string]: a.hi, ['--tile-base' as string]: a.base, ['--tile-deep' as string]: a.deep }}
                onClick={() => patchSettings({ accent: a.id })}
                aria-pressed={settings.accent === a.id}
                aria-label={t(a.key)}
                title={t(a.key)}
              />
            ))}
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">
              <Languages size={13} style={{ verticalAlign: '-2px' }} /> {t('settingsLanguage')}
            </span>
            <span className="hint">{t('settingsFarsi')} / {t('settingsEnglish')}</span>
          </div>
          <div style={{ minWidth: 150 }}>
            <Select value={settings.lang} onChange={(e) => patchSettings({ lang: e.target.value as Lang })}>
              <option value="fa">{t('settingsFarsi')}</option>
              <option value="en">{t('settingsEnglish')}</option>
            </Select>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">{t('settingsDateFormat')}</span>
          </div>
          <div style={{ minWidth: 150 }}>
            <Select
              value={settings.dateFormat}
              onChange={(e) => patchSettings({ dateFormat: e.target.value as AppSettings['dateFormat'] })}
            >
              <option value="jalali">{t('jalali')}</option>
              <option value="gregorian">{t('gregorian')}</option>
            </Select>
          </div>
        </div>
      </Card>

      <Card className="panel">
        <div className="card-title" style={{ marginBottom: 6 }}>
          <FolderOpen size={15} /> {t('settingsOutput')}
        </div>

        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">{t('settingsOutputDir')}</span>
            <div className="path-box">{settings.outputDir || appInfo?.pictures || '—'}</div>
          </div>
          <Button size="sm" variant="outline" onClick={chooseDir} disabled={!isElectron}>
            {t('settingsOpenFolder')}
          </Button>
        </div>

        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">{t('settingsDefaultSize')}</span>
          </div>
          <div style={{ minWidth: 150 }}>
            <Select value={settings.defaultSize} onChange={(e) => patchSettings({ defaultSize: Number(e.target.value) })}>
              {[256, 512, 768, 1024, 2048].map((v) => (
                <option key={v} value={v}>
                  {v} px
                </option>
              ))}
            </Select>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">{t('settingsDefaultFormat')}</span>
          </div>
          <div style={{ minWidth: 150 }}>
            <Select
              value={settings.defaultFormat}
              onChange={(e) => patchSettings({ defaultFormat: e.target.value as AppSettings['defaultFormat'] })}
            >
              <option value="png">PNG</option>
              <option value="svg">SVG</option>
              <option value="jpeg">JPEG</option>
              <option value="pdf">PDF</option>
            </Select>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">{t('settingsConfirmDelete')}</span>
          </div>
          <Switch checked={settings.confirmDelete} onChange={(v) => patchSettings({ confirmDelete: v })} />
        </div>
      </Card>

      <Card className="panel">
        <div className="card-title" style={{ marginBottom: 6 }}>
          <ScanLine size={15} /> {t('settingsScanner')}
        </div>
        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">{t('settingsTryHarder')}</span>
            <span className="hint">TR Y_HARDER</span>
          </div>
          <Switch checked={settings.scanTryHarder} onChange={(v) => patchSettings({ scanTryHarder: v })} />
        </div>
        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">{t('settingsAutoSave')}</span>
          </div>
          <Switch checked={settings.autoSave} onChange={(v) => patchSettings({ autoSave: v })} />
        </div>
        <div className="field-hint" style={{ marginTop: 10, lineHeight: 1.9 }}>
          <ShieldCheck size={13} style={{ verticalAlign: '-2px' }} /> {t('settingsDataNote')}
        </div>
      </Card>

      <Card className="panel">
        <div className="card-title" style={{ marginBottom: 6 }}>
          <Database size={15} /> {t('settingsData')}
        </div>

        <div className="stat-row" style={{ marginBottom: 12 }}>
          <div className="stat">
            <b>{stats.codes}</b>
            <span>{t('navLibrary')}</span>
          </div>
          <div className="stat">
            <b>{stats.scans}</b>
            <span>{t('kindScan')}</span>
          </div>
          <div className="stat">
            <b>{bytesLabel(stats.bytes)}</b>
            <span>{t('settingsDbSize')}</span>
          </div>
        </div>

        <div className="setting-row">
          <div className="setting-col">
            <span className="lbl">{t('settingsDataDir')}</span>
            <div className="path-box">{appInfo?.dataDir || 'browser storage'}</div>
          </div>
          <Button
            size="sm"
            variant="outline"
            icon={<HardDrive size={13} />}
            onClick={() => appInfo && cc?.openPath(appInfo.dataDir)}
            disabled={!isElectron}
          >
            {t('settingsOpenFolder')}
          </Button>
        </div>

        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          <Button variant="outline" icon={<Archive size={14} />} onClick={doBackup} disabled={busy}>
            {t('settingsBackupBtn')}
          </Button>
          <Button variant="outline" icon={<RotateCcw size={14} />} onClick={doRestore} disabled={busy || !isElectron}>
            {t('settingsRestoreBtn')}
          </Button>
          <Button
            variant="ghost"
            icon={<RotateCcw size={14} />}
            onClick={async () => {
              if (await askConfirm(t('settingsResetConfirm'))) {
                resetAllSettings();
                toast(t('done'));
              }
            }}
          >
            {t('settingsReset')}
          </Button>
          <Button variant="danger" icon={<Trash2 size={14} />} onClick={clearData}>
            {t('delete')}
          </Button>
        </div>

        <div className="hr" />
        <div className="field-hint" style={{ lineHeight: 1.9 }}>
          {t('aboutPrivacyText')}
        </div>
        <Badge tone="muted">{t('aboutBuiltFor')}</Badge>
      </Card>
    </div>
  );
}
