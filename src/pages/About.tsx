import React from 'react';
import { ExternalLink, Github, ShieldCheck, Cpu, Package } from 'lucide-react';
import { Badge, Button, Card } from '../components/ui';
import { useApp } from '../store';
import { t } from '../i18n';
import { cc } from '../lib/platform';

const LIBS = [
  ['React 18', 'MIT'],
  ['Vite 5', 'MIT'],
  ['TypeScript', 'Apache-2.0'],
  ['qr-code-styling', 'MIT'],
  ['bwip-js', 'MIT'],
  ['@zxing/browser', 'Apache-2.0'],
  ['sql.js (SQLite)', 'MIT / Public Domain'],
  ['jsPDF', 'MIT'],
  ['JSZip', 'MIT / GPLv3'],
  ['PapaParse', 'MIT'],
  ['SheetJS (xlsx)', 'Apache-2.0'],
  ['lucide-react', 'ISC'],
  ['Vazirmatn', 'OFL-1.1'],
  ['Electron', 'MIT'],
];

export function AboutPage() {
  const { appInfo } = useApp();

  return (
    <div className="stack" style={{ gap: 16 }}>
      <div className="about-hero">
        <div className="mark">
          <svg width="34" height="34" viewBox="0 0 48 48" fill="none">
            <g fill="#191307">
              <rect x="6" y="6" width="14" height="14" rx="4" />
              <rect x="28" y="6" width="14" height="14" rx="4" />
              <rect x="6" y="28" width="14" height="14" rx="4" />
              <rect x="24" y="24" width="8" height="8" rx="2.4" />
              <rect x="34" y="28" width="8" height="8" rx="2.4" />
            </g>
          </svg>
        </div>
        <div style={{ flex: 1 }}>
          <h2>CODECRAFT</h2>
          <p>{t('appSub')} — {t('appTagline')}</p>
          <div className="row" style={{ gap: 8, marginTop: 10 }}>
            <Badge tone="gold">v{appInfo?.version || '1.0.0'}</Badge>
            <Badge tone="muted">{t('aboutBuiltFor')}</Badge>
            <Badge tone="ok">{t('simulateOffline')}</Badge>
          </div>
        </div>
        <Button
          variant="outline"
          icon={<Github size={15} />}
          onClick={() => cc?.openExternal('https://github.com/codecraft')}
        >
          GitHub
        </Button>
      </div>

      <div className="settings-grid">
        <Card className="panel">
          <div className="card-title" style={{ marginBottom: 12 }}>
            <Cpu size={15} /> {t('aboutTech')}
          </div>
          <dl className="kv">
            <dt>Runtime</dt>
            <dd>Electron {appInfo?.electron || '—'} · Chromium {appInfo?.chrome || '—'}</dd>
            <dt>Node</dt>
            <dd>{appInfo?.node || '—'}</dd>
            <dt>Platform</dt>
            <dd>
              {appInfo?.platform || 'web'} · {appInfo?.arch || 'x64'}
            </dd>
            <dt>Data</dt>
            <dd className="mono" style={{ fontSize: 11 }}>
              {appInfo?.dbPath || 'localStorage'}
            </dd>
          </dl>
        </Card>

        <Card className="panel">
          <div className="card-title" style={{ marginBottom: 12 }}>
            <ShieldCheck size={15} /> {t('aboutPrivacy')}
          </div>
          <p className="muted tiny" style={{ lineHeight: 2, margin: 0 }}>
            {t('aboutPrivacyText')}
          </p>
          <div className="hr" />
          <div className="muted tiny" style={{ lineHeight: 2 }}>
            • {t('settingsDataNote')}
            <br />• Camera: {t('scanFromCamera')} — {t('cameraDenied')}
            <br />• CSV / XLSX: {t('batchCsvHint')}
          </div>
        </Card>

        <Card className="panel">
          <div className="card-title" style={{ marginBottom: 12 }}>
            <Package size={15} /> {t('aboutLicenses')}
          </div>
          <div className="licence-list">
            {LIBS.map(([name, lic]) => (
              <span key={name} className="badge badge-muted" title={lic}>
                {name} · {lic}
              </span>
            ))}
          </div>
        </Card>

        <Card className="panel">
          <div className="card-title" style={{ marginBottom: 12 }}>
            <ExternalLink size={15} /> {t('aboutShortcuts')}
          </div>
          <dl className="kv">
            <dt>Ctrl + 1</dt>
            <dd>{t('navHome')}</dd>
            <dt>Ctrl + 2</dt>
            <dd>{t('navScanner')}</dd>
            <dt>Ctrl + 3</dt>
            <dd>{t('navLibrary')}</dd>
            <dt>Ctrl + 4</dt>
            <dd>{t('navBatch')}</dd>
            <dt>Ctrl + S</dt>
            <dd>{t('saveInLibrary')}</dd>
          </dl>
        </Card>
      </div>

      <div className="muted tiny" style={{ textAlign: 'center', padding: '10px 0 20px' }}>
        CODECRAFT · {t('appSub')} · {t('appTagline')}
      </div>
    </div>
  );
}
