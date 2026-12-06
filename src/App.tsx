import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  History,
  Languages,
  Library,
  Minus,
  Moon,
  Search,
  Settings,
  Square,
  Sun,
  X,
  Home,
  Layers,
  ScanLine,
  Info,
} from 'lucide-react';
import { AppProvider, useApp } from './store';
import { t } from './i18n';
import * as db from './lib/db';
import { cc, isElectron } from './lib/platform';
import { Studio, type StudioSeed } from './pages/Studio';
import { ScannerPage } from './pages/Scanner';
import { LibraryPage } from './pages/Library';
import { BatchPage } from './pages/Batch';
import { SettingsPage } from './pages/Settings';
import { AboutPage } from './pages/About';
import { IconButton } from './components/ui';
import type { Lang } from './types';

export type Route = 'studio' | 'scanner' | 'library' | 'batch' | 'settings' | 'about';

const NAV: { id: Route; icon: React.ReactNode; key: string }[] = [
  { id: 'studio', icon: <Home size={14} />, key: 'navHome' },
  { id: 'scanner', icon: <ScanLine size={14} />, key: 'navScanner' },
  { id: 'library', icon: <Library size={14} />, key: 'navLibrary' },
  { id: 'batch', icon: <Layers size={14} />, key: 'navBatch' },
  { id: 'settings', icon: <Settings size={14} />, key: 'navSettings' },
  { id: 'about', icon: <Info size={14} />, key: 'navAbout' },
];

function Emblem({ size = 26 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      <g fill="currentColor">
        <rect x="4" y="4" width="13" height="13" rx="4" />
        <rect x="31" y="4" width="13" height="13" rx="4" />
        <rect x="4" y="31" width="13" height="13" rx="4" />
        <rect x="22" y="22" width="7" height="7" rx="2" />
        <rect x="33" y="31" width="11" height="11" rx="3.4" />
        <rect x="22" y="36" width="7" height="6" rx="2" />
      </g>
    </svg>
  );
}

function WindowControls() {
  const [max, setMax] = useState(false);
  useEffect(() => {
    if (!cc) return;
    cc.isMaximized().then(setMax);
    return cc.onWindowState(setMax);
  }, []);
  if (!isElectron) return null;
  return (
    <div className="win-controls">
      <button className="win-btn" onClick={() => cc?.minimize()} aria-label="minimize">
        <Minus size={14} />
      </button>
      <button className="win-btn" onClick={() => cc?.toggleMaximize().then(setMax)} aria-label="maximize">
        {max ? <Layers size={12} /> : <Square size={12} />}
      </button>
      <button className="win-btn win-close" onClick={() => cc?.close()} aria-label="close">
        <X size={15} />
      </button>
    </div>
  );
}

function HistoryPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [scans, setScans] = useState<ReturnType<typeof db.listScans>>([]);
  const [codes, setCodes] = useState<ReturnType<typeof db.listCodes>>([]);

  useEffect(() => {
    if (!open) return;
    setScans(db.listScans(30));
    setCodes(db.listCodes({ limit: 30 }));
  }, [open]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 520 }}>
        <header className="modal-head">
          <h3>{t('historyTitle')}</h3>
          <IconButton label={t('close')} onClick={onClose}>
            <X size={16} />
          </IconButton>
        </header>
        <div className="modal-body">
          <div className="micro" style={{ marginBottom: 8 }}>
            {t('navLibrary')}
          </div>
          <div className="mini-list">
            {codes.slice(0, 8).map((c) => (
              <div className="mini-row" key={c.id}>
                <img src={c.thumb} alt="" />
                <div className="txt">
                  <b>{c.name}</b>
                  <span>{c.content.slice(0, 64)}</span>
                </div>
              </div>
            ))}
            {!codes.length && <div className="muted tiny">{t('noCodes')}</div>}
          </div>
          <div className="hr" />
          <div className="micro" style={{ marginBottom: 8 }}>
            {t('kindScan')}
          </div>
          <div className="mini-list">
            {scans.slice(0, 8).map((s) => (
              <div className="mini-row" key={s.id}>
                <span className="badge">{s.format}</span>
                <div className="txt">
                  <span>{s.content.slice(0, 80)}</span>
                </div>
              </div>
            ))}
            {!scans.length && <div className="muted tiny">{t('noResultYet')}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}

const TITLES: Record<Route, { title: string; sub: string; eyebrow: string }> = {
  studio: { title: 'pageStudioTitle', sub: 'pageStudioSub', eyebrow: 'studio / compose' },
  scanner: { title: 'pageScannerTitle', sub: 'pageScannerSub', eyebrow: 'scanner / capture' },
  library: { title: 'pageLibraryTitle', sub: 'pageLibrarySub', eyebrow: 'library / archive' },
  batch: { title: 'pageBatchTitle', sub: 'pageBatchSub', eyebrow: 'batch / produce' },
  settings: { title: 'pageSettingsTitle', sub: 'pageSettingsSub', eyebrow: 'settings / preference' },
  about: { title: 'pageAboutTitle', sub: 'pageAboutSub', eyebrow: 'about / colophon' },
};

function Shell() {
  const { lang, theme, patchSettings, toasts, confirmState, resolveConfirm } = useApp();
  const [route, setRoute] = useState<Route>('studio');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [seed, setSeed] = useState<StudioSeed | null>(null);
  const [libQuery, setLibQuery] = useState<{ q: string; nonce: number }>({ q: '', nonce: 0 });

  const openInStudio = useCallback((s: StudioSeed) => {
    setSeed({ ...s, nonce: Date.now() });
    setRoute('studio');
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      const map: Record<string, Route> = { '1': 'studio', '2': 'scanner', '3': 'library', '4': 'batch', '5': 'settings' };
      if (map[e.key]) {
        e.preventDefault();
        setRoute(map[e.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const toggleLang = () => patchSettings({ lang: (lang === 'fa' ? 'en' : 'fa') as Lang });
  const toggleTheme = () => patchSettings({ theme: theme === 'dark' ? 'light' : 'dark' });

  const content = useMemo(() => {
    switch (route) {
      case 'studio':
        return <Studio seed={seed} onOpenLibrary={() => setRoute('library')} />;
      case 'scanner':
        return <ScannerPage onOpenStudio={openInStudio} />;
      case 'library':
        return <LibraryPage onOpenStudio={openInStudio} initialQuery={libQuery.q} queryNonce={libQuery.nonce} />;
      case 'batch':
        return <BatchPage />;
      case 'settings':
        return <SettingsPage />;
      case 'about':
        return <AboutPage />;
      default:
        return null;
    }
  }, [route, seed, openInStudio, libQuery]);

  const meta = TITLES[route];

  return (
    <div className="app">
      <header className="masthead">
        <div className="brand">
          <span className="emblem">
            <Emblem size={24} />
          </span>
          <span className="wordmark">
            <b>CODECRAFT</b>
            <span>qr · barcode studio</span>
          </span>
        </div>

        <div className="hairline" />

        <nav className="nav">
          {NAV.map((item) => (
            <button
              key={item.id}
              className={`nav-item ${route === item.id ? 'is-active' : ''}`}
              onClick={() => setRoute(item.id)}
              title={t(item.key)}
            >
              {item.icon}
              <span>{t(item.key)}</span>
            </button>
          ))}
        </nav>

        <div className="mast-actions">
          <button
            className="ghost-btn"
            title={t('searchPlaceholder')}
            onClick={() => {
              setLibQuery({ q: '', nonce: Date.now() });
              setRoute('library');
            }}
          >
            <Search size={15} />
          </button>
          <div className="hairline" />
          <button className="ghost-btn" onClick={() => setHistoryOpen(true)} title={t('history')}>
            <History size={15} />
            <span className="nowrap">{t('history')}</span>
          </button>
          <button className="ghost-btn" onClick={toggleLang} title={t('settingsLanguage')}>
            <Languages size={15} />
            <span>{lang === 'fa' ? 'FA' : 'EN'}</span>
          </button>
          <button
            className="ghost-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? t('settingsLight') : t('settingsDark')}
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>
          <WindowControls />
        </div>
      </header>

      <div className="content">
        <div className="page-inner" key={route}>
          <div className="page-intro">
            <div>
              <div className="eyebrow">{meta.eyebrow}</div>
              <h1>{t(meta.title)}</h1>
              <p>{t(meta.sub)}</p>
            </div>
            <div className="intro-mark" aria-hidden>
              CODECRAFT
            </div>
          </div>
          {content}
        </div>
      </div>

      <HistoryPanel open={historyOpen} onClose={() => setHistoryOpen(false)} />

      <div className="toasts">
        {toasts.map((toast) => (
          <div key={toast.id} className={`toast ${toast.kind}`}>
            <i />
            {toast.message}
          </div>
        ))}
      </div>

      {confirmState.open && (
        <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && resolveConfirm(false)}>
          <div className="modal" style={{ width: 400 }}>
            <header className="modal-head">
              <h3>{confirmState.message}</h3>
            </header>
            <div className="modal-body">
              <div className="muted tiny">{confirmState.detail || t('irreversible')}</div>
            </div>
            <footer className="modal-foot">
              <button className="btn btn-ghost" onClick={() => resolveConfirm(false)}>
                {t('cancel')}
              </button>
              <button className="btn btn-danger" onClick={() => resolveConfirm(true)} autoFocus>
                {t('confirm')}
              </button>
            </footer>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
