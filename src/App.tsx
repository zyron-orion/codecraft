import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  History,
  Languages,
  Minus,
  Moon,
  Search,
  Square,
  Sun,
  X,
} from './components/icons';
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
import { SolidIcon, type SolidKind } from './components/icons';
import type { Lang } from './types';

export type Route = 'studio' | 'scanner' | 'library' | 'batch' | 'settings' | 'about';

const NAV: { id: Route; icon: SolidKind; key: string }[] = [
  { id: 'studio', icon: 'home', key: 'navHome' },
  { id: 'scanner', icon: 'scan', key: 'navScanner' },
  { id: 'library', icon: 'books', key: 'navLibrary' },
  { id: 'batch', icon: 'batch', key: 'navBatch' },
  { id: 'settings', icon: 'gear', key: 'navSettings' },
  { id: 'about', icon: 'info', key: 'navAbout' },
];

interface PaletteAction {
  id: string;
  label: string;
  hint?: string;
  run: () => void;
}

function CommandPalette({ open, onClose, actions }: { open: boolean; onClose: () => void; actions: PaletteAction[] }) {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return actions;
    return actions.filter((a) => `${a.label} ${a.hint || ''}`.toLowerCase().includes(q));
  }, [query, actions]);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActive(0);
    const id = setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActive((v) => (filtered.length ? (v + 1) % filtered.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActive((v) => (filtered.length ? (v - 1 + filtered.length) % filtered.length : 0));
      } else if (e.key === 'Enter') {
        const action = filtered[active];
        if (action) {
          e.preventDefault();
          onClose();
          action.run();
        }
      }
    };
    document.addEventListener('keydown', onKey);
    return () => {
      clearTimeout(id);
      document.removeEventListener('keydown', onKey);
    };
  }, [open, onClose, filtered, active]);

  if (!open) return null;
  return (
    <div className="palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label={t('commandPlaceholder')}>
        <div className="palette-search">
          <Search size={17} aria-hidden />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            placeholder={t('commandPlaceholder')}
            aria-label={t('commandPlaceholder')}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
          />
          <kbd>Esc</kbd>
        </div>
        {filtered.length ? (
          <div className="palette-list" id="palette-list" role="listbox">
            {filtered.map((action, i) => (
              <button
                key={action.id}
                type="button"
                role="option"
                aria-selected={i === active}
                className={`palette-item ${i === active ? 'is-active' : ''}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => {
                  onClose();
                  action.run();
                }}
              >
                <span className="palette-item-label">{action.label}</span>
                {action.hint && <span className="palette-item-hint">{action.hint}</span>}
              </button>
            ))}
          </div>
        ) : (
          <div className="palette-empty">
            <span>{t('commandEmpty')}</span>
            <button type="button" className="btn btn-outline btn-sm" onClick={() => setQuery('')}>
              {t('searchPlaceholder')}
            </button>
          </div>
        )}
        <div className="palette-foot">{t('commandHint')}</div>
      </div>
    </div>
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
        {max ? <Copy size={11} /> : <Square size={12} />}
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
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" style={{ width: 520 }} role="dialog" aria-modal="true" aria-label={t('historyTitle')}>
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
  const [paletteOpen, setPaletteOpen] = useState(false);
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
      if (e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setPaletteOpen((v) => !v);
        return;
      }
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

  const paletteActions: PaletteAction[] = [
    ...NAV.map((item, i) => ({
      id: `go-${item.id}`,
      label: t(item.key),
      hint: i < 5 ? `Ctrl+${i + 1}` : undefined,
      run: () => setRoute(item.id),
    })),
    {
      id: 'go-library-search',
      label: t('searchPlaceholder'),
      run: () => {
        setLibQuery({ q: '', nonce: Date.now() });
        setRoute('library');
      },
    },
    { id: 'open-history', label: t('history'), run: () => setHistoryOpen(true) },
    {
      id: 'toggle-theme',
      label: theme === 'dark' ? t('settingsLight') : t('settingsDark'),
      run: toggleTheme,
    },
    {
      id: 'toggle-lang',
      label: `${t('settingsLanguage')}: ${lang === 'fa' ? 'English' : 'فارسی'}`,
      run: toggleLang,
    },
  ];

  return (
    <div className="app">
      <aside className="rail">
        <div className="brand">
          <span className="emblem-3d">
            <SolidIcon kind="qr" size={26} />
          </span>
          <span className="wordmark">
            <b>CODECRAFT</b>
            <span>qr · barcode studio</span>
          </span>
        </div>

        <nav className="nav" aria-label="CODECRAFT">
          {NAV.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item ${route === item.id ? 'is-active' : ''}`}
              onClick={() => setRoute(item.id)}
              title={t(item.key)}
              aria-label={t(item.key)}
              aria-current={route === item.id ? 'page' : undefined}
            >
              <SolidIcon kind={item.icon} size={25} />
              <span>{t(item.key)}</span>
            </button>
          ))}
        </nav>

        <div className="rail-foot">
          <span className="rail-tagline">{t('appTagline')}</span>
        </div>
      </aside>

      <div className="main-col">
        <header className="topbar">
          <button
            type="button"
            className="command-trigger"
            onClick={() => setPaletteOpen(true)}
            title={t('commandPlaceholder')}
            aria-label={t('commandPlaceholder')}
          >
            <Search size={15} aria-hidden />
            <span className="command-trigger-text">{t('commandPlaceholder')}</span>
            <kbd>Ctrl K</kbd>
          </button>
          <div className="mast-actions">
            <button className="ghost-btn" onClick={() => setHistoryOpen(true)} title={t('history')} aria-label={t('history')}>
              <History size={15} aria-hidden />
              <span className="nowrap">{t('history')}</span>
            </button>
            <button
              className="ghost-btn"
              onClick={toggleLang}
              title={t('settingsLanguage')}
              aria-label={t('settingsLanguage')}
            >
              <Languages size={15} aria-hidden />
              <span>{lang === 'fa' ? 'FA' : 'EN'}</span>
            </button>
            <button
              className="ghost-btn"
              onClick={toggleTheme}
              title={theme === 'dark' ? t('settingsLight') : t('settingsDark')}
              aria-label={theme === 'dark' ? t('settingsLight') : t('settingsDark')}
            >
              {theme === 'dark' ? <Sun size={16} aria-hidden /> : <Moon size={16} aria-hidden />}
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
            </div>
            {content}
          </div>
        </div>
      </div>

      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} actions={paletteActions} />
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
