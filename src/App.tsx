import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Barcode,
  Camera,
  Crown,
  History,
  Home,
  Info,
  Languages,
  Layers,
  Library,
  Minus,
  Moon,
  Printer,
  QrCode,
  ScanLine,
  Search,
  Settings,
  Square,
  Sun,
  X,
} from 'lucide-react';
import { AppProvider, useApp } from './store';
import { t, fmtNum } from './i18n';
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
  { id: 'studio', icon: <Home size={18} />, key: 'navHome' },
  { id: 'scanner', icon: <ScanLine size={18} />, key: 'navScanner' },
  { id: 'library', icon: <Library size={18} />, key: 'navLibrary' },
  { id: 'batch', icon: <Layers size={18} />, key: 'navBatch' },
  { id: 'settings', icon: <Settings size={18} />, key: 'navSettings' },
  { id: 'about', icon: <Info size={18} />, key: 'navAbout' },
];

function Logo({ size = 44 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden>
      <rect x="1" y="1" width="46" height="46" rx="13" fill="url(#g)" />
      <rect x="1" y="1" width="46" height="46" rx="13" stroke="rgba(255,255,255,.35)" strokeWidth="1" />
      <g fill="#191307">
        <rect x="11" y="11" width="8" height="8" rx="2.2" />
        <rect x="29" y="11" width="8" height="8" rx="2.2" />
        <rect x="11" y="29" width="8" height="8" rx="2.2" />
        <rect x="23" y="23" width="5" height="5" rx="1.4" />
        <rect x="30" y="29" width="7" height="7" rx="2" />
        <rect x="23" y="34" width="5" height="3" rx="1.2" />
      </g>
      <defs>
        <linearGradient id="g" x1="0" y1="0" x2="48" y2="48" gradientUnits="userSpaceOnUse">
          <stop stopColor="#F2D18A" />
          <stop offset="0.45" stopColor="#D6A84F" />
          <stop offset="1" stopColor="#A97C33" />
        </linearGradient>
      </defs>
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
        <Minus size={15} />
      </button>
      <button className="win-btn" onClick={() => cc?.toggleMaximize().then(setMax)} aria-label="maximize">
        {max ? <Layers size={13} /> : <Square size={13} />}
      </button>
      <button className="win-btn win-close" onClick={() => cc?.close()} aria-label="close">
        <X size={16} />
      </button>
    </div>
  );
}

function Sidebar({ route, go }: { route: Route; go: (r: Route) => void }) {
  return (
    <aside className="sidebar">
      <div className="brand">
        <span className="brand-mark">
          <Logo size={30} />
        </span>
        <span className="brand-text">
          <b>CODECRAFT</b>
          <span>{t('appSub')}</span>
        </span>
      </div>

      <nav className="nav">
        {NAV.map((item, i) => (
          <React.Fragment key={item.id}>
            {i === 4 && <div className="nav-sep" />}
            <button
              className={`nav-item ${route === item.id ? 'is-active' : ''}`}
              onClick={() => go(item.id)}
              title={t(item.key)}
            >
              {item.icon}
              <span>{t(item.key)}</span>
            </button>
          </React.Fragment>
        ))}
      </nav>

      <div className="side-promo">
        <div className="crown">
          <Crown size={18} />
        </div>
        <h4>{t('upgradePro')}</h4>
        <p>{t('upgradeProText')}</p>
        <button className="btn btn-primary btn-sm" onClick={() => go('about')}>
          {t('freeBadge')}
        </button>
      </div>

      <div className="side-foot">
        <span className="row">
          <i className="dot-live" /> {t('simulateOffline')}
        </span>
        <span className="tiny">v1.0.0</span>
      </div>
    </aside>
  );
}

function HistoryPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lang } = useApp();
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
          <div className="muted tiny" style={{ marginBottom: 8 }}>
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
          <div className="muted tiny" style={{ marginBottom: 8 }}>
            {t('kindScan')}
          </div>
          <div className="mini-list">
            {scans.slice(0, 8).map((s) => (
              <div className="mini-row" key={s.id}>
                <span className="badge badge-muted">{s.format}</span>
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

const TITLES: Record<Route, [string, string]> = {
  studio: ['pageStudioTitle', 'pageStudioSub'],
  scanner: ['pageScannerTitle', 'pageScannerSub'],
  library: ['pageLibraryTitle', 'pageLibrarySub'],
  batch: ['pageBatchTitle', 'pageBatchSub'],
  settings: ['pageSettingsTitle', 'pageSettingsSub'],
  about: ['pageAboutTitle', 'pageAboutSub'],
};

function Shell() {
  const { lang, theme, patchSettings, toasts, confirmState, resolveConfirm, appInfo } = useApp();
  const [route, setRoute] = useState<Route>('studio');
  const [historyOpen, setHistoryOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [seed, setSeed] = useState<StudioSeed | null>(null);
  const [libQuery, setLibQuery] = useState<{ q: string; nonce: number }>({ q: '', nonce: 0 });

  const go = useCallback((r: Route) => setRoute(r), []);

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

  const [titleKey, subKey] = TITLES[route];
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

  return (
    <div className="app">
      <Sidebar route={route} go={go} />
      <div className="main">
        <header className="topbar">
          <WindowControls />

          <div className="page-head">
            <div className="topbar-title">{t(titleKey)}</div>
            <div className="topbar-sub">{t(subKey)}</div>
          </div>

          <div className="search-wrap">
            <Search size={16} />
            <input
              className="search-input"
              placeholder={t('searchPlaceholder')}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setLibQuery({ q: search, nonce: Date.now() });
                  setRoute('library');
                }
              }}
            />
          </div>

          <button className="btn btn-outline" onClick={() => setHistoryOpen(true)}>
            <History size={16} />
            <span className="nowrap">{t('history')}</span>
          </button>

          <IconButton label={t('settingsLanguage')} onClick={toggleLang}>
            <Languages size={17} />
          </IconButton>
          <IconButton label={theme === 'dark' ? t('settingsLight') : t('settingsDark')} onClick={toggleTheme}>
            {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
          </IconButton>
        </header>

        <div className="content page-enter" key={route}>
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

      <span style={{ display: 'none' }}>{appInfo?.version}</span>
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
