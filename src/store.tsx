import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as db from './lib/db';
import { getInfo, cc, type AppInfo } from './lib/platform';
import { setI18nLang, t } from './i18n';
import type { AppSettings, Lang, QrTemplate, Theme } from './types';

export type ToastKind = 'ok' | 'err' | 'info';
export interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
}

interface AppContextValue {
  settings: AppSettings;
  patchSettings: (patch: Partial<AppSettings>) => void;
  resetAllSettings: () => void;
  lang: Lang;
  theme: Theme;
  appInfo: AppInfo | null;
  toasts: Toast[];
  toast: (message: string, kind?: ToastKind) => void;
  dismissToast: (id: number) => void;
  confirmState: { open: boolean; message: string; detail?: string };
  askConfirm: (message: string, detail?: string) => Promise<boolean>;
  resolveConfirm: (value: boolean) => void;
  customTemplates: QrTemplate[];
  reloadTemplates: () => void;
  dataVersion: number;
  bumpData: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(db.DEFAULT_SETTINGS);
  const [appInfo, setAppInfo] = useState<AppInfo | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [confirmState, setConfirmState] = useState<{ open: boolean; message: string; detail?: string }>({
    open: false,
    message: '',
  });
  const confirmResolver = useRef<((v: boolean) => void) | null>(null);
  const [customTemplates, setCustomTemplates] = useState<QrTemplate[]>([]);
  const [dataVersion, setDataVersion] = useState(0);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await db.initDb();
      const loaded = db.getSettings();
      if (!mounted) return;
      setSettings(loaded);
      setI18nLang(loaded.lang);
      setCustomTemplates(db.listCustomTemplates());
      setReady(true);
      const info = await getInfo();
      if (mounted) setAppInfo(info);
    })().catch(() => setReady(true));
    return () => {
      mounted = false;
    };
  }, []);

  const patchSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      (Object.keys(patch) as (keyof AppSettings)[]).forEach((k) => db.setSetting(k, next[k]));
      if (patch.lang) setI18nLang(patch.lang);
      return next;
    });
  }, []);

  const resetAllSettings = useCallback(() => {
    db.resetSettings();
    const def = { ...db.DEFAULT_SETTINGS };
    setSettings(def);
    setI18nLang(def.lang);
  }, []);

  const toast = useCallback((message: string, kind: ToastKind = 'ok') => {
    const id = Date.now() + Math.random();
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    setTimeout(() => setToasts((prev) => prev.filter((x) => x.id !== id)), 3600);
  }, []);

  const dismissToast = useCallback((id: number) => setToasts((prev) => prev.filter((x) => x.id !== id)), []);

  const askConfirm = useCallback((message: string, detail?: string) => {
    return new Promise<boolean>((resolve) => {
      confirmResolver.current = resolve;
      setConfirmState({ open: true, message, detail });
    });
  }, []);

  const resolveConfirm = useCallback((value: boolean) => {
    setConfirmState({ open: false, message: '', detail: undefined });
    confirmResolver.current?.(value);
    confirmResolver.current = null;
  }, []);

  const reloadTemplates = useCallback(() => {
    setCustomTemplates(db.listCustomTemplates());
  }, []);

  const bumpData = useCallback(() => setDataVersion((v) => v + 1), []);

  // theme + direction on <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = settings.theme;
    root.dataset.accent = settings.accent || 'coral';
    root.lang = settings.lang;
    root.dir = settings.lang === 'fa' ? 'rtl' : 'ltr';
    document.body.classList.toggle('is-dark', settings.theme === 'dark');
  }, [settings.theme, settings.accent, settings.lang]);

  // flush the database when the window goes away
  useEffect(() => {
    const onUnload = () => {
      if (db.hasPendingSave()) void db.flushDb();
    };
    window.addEventListener('beforeunload', onUnload);
    return () => window.removeEventListener('beforeunload', onUnload);
  }, []);

  // keyboard shortcut: ctrl+s saves the studio code (handled by pages through a custom event)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        window.dispatchEvent(new CustomEvent('cc:save'));
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const value = useMemo<AppContextValue>(
    () => ({
      settings,
      patchSettings,
      resetAllSettings,
      lang: settings.lang,
      theme: settings.theme,
      appInfo,
      toasts,
      toast,
      dismissToast,
      confirmState,
      askConfirm,
      resolveConfirm,
      customTemplates,
      reloadTemplates,
      dataVersion,
      bumpData,
    }),
    [
      settings,
      patchSettings,
      resetAllSettings,
      appInfo,
      toasts,
      toast,
      dismissToast,
      confirmState,
      askConfirm,
      resolveConfirm,
      customTemplates,
      reloadTemplates,
      dataVersion,
      bumpData,
      ready,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('AppProvider missing');
  return ctx;
}

export { cc, t };
