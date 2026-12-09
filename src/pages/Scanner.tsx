import React, { useEffect, useRef, useState } from 'react';
import { Camera, ClipboardCopy, ExternalLink, FileImage, History, ScanLine, Square, StopCircle, Wand2 } from '../components/icons';
import { Badge, Button, Card, Field, Select, Spinner } from '../components/ui';
import { useApp } from '../store';
import { t } from '../i18n';
import { decodeImageFile, listCameras, startCamera, type CameraSession, type ScanOutcome } from '../lib/scanner';
import { parseQrToForm, emptyForm } from '../lib/payloads';
import * as db from '../lib/db';
import { uid } from '../lib/format';
import { cc, isElectron, pickFile, saveBlob } from '../lib/platform';
import type { StudioSeed } from './Studio';

interface ScanItem extends ScanOutcome {
  id: string;
  at: number;
}

export function ScannerPage({ onOpenStudio }: { onOpenStudio: (seed: StudioSeed) => void }) {
  const { settings, toast, askConfirm, dataVersion } = useApp();
  const videoRef = useRef<HTMLVideoElement>(null);
  const sessionRef = useRef<CameraSession | null>(null);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [deviceId, setDeviceId] = useState('');
  const [cameraOn, setCameraOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ScanOutcome | null>(null);
  const [items, setItems] = useState<ScanItem[]>([]);
  const [savedCount, setSavedCount] = useState(0);

  useEffect(() => {
    listCameras().then((list) => {
      setDevices(list);
      if (list[0]) setDeviceId(list[0].deviceId);
    });
    return () => {
      sessionRef.current?.stop();
      sessionRef.current = null;
    };
  }, []);

  useEffect(() => {
    setSavedCount(db.listScans(500).length);
  }, [dataVersion]);

  const pushResult = (out: ScanOutcome) => {
    setResult(out);
    if (out.ok && out.text) {
      setItems((prev) => [{ ...out, id: uid('scan'), at: Date.now() }, ...prev].slice(0, 25));
    }
  };

  const startCam = async () => {
    setError('');
    setBusy(true);
    try {
      if (!videoRef.current) return;
      const cams = devices.length ? devices : await listCameras();
      setDevices(cams);
      const id = deviceId || cams[0]?.deviceId;
      sessionRef.current?.stop();
      sessionRef.current = await startCamera(
        videoRef.current,
        id,
        (out) => {
          if (out.ok && out.text) pushResult(out);
        },
        settings.scanTryHarder,
      );
      setCameraOn(true);
    } catch (err) {
      setError(t('cameraDenied'));
    } finally {
      setBusy(false);
    }
  };

  const stopCam = () => {
    sessionRef.current?.stop();
    sessionRef.current = null;
    setCameraOn(false);
  };

  const scanFile = async () => {
    setError('');
    setBusy(true);
    try {
      const files = await pickFile('image/*', false);
      if (!files || !files[0]) return;
      const out = await decodeImageFile(files[0], settings.scanTryHarder);
      if (!out.ok) {
        setError(t('invalidCode'));
        setResult(null);
      } else {
        pushResult(out);
      }
    } catch {
      setError(t('invalidCode'));
    } finally {
      setBusy(false);
    }
  };

  const copyResult = async () => {
    if (!result?.text) return;
    try {
      await navigator.clipboard.writeText(result.text);
      toast(t('copied'));
    } catch {
      toast(t('exportFailed'), 'err');
    }
  };

  const saveResult = () => {
    if (!result?.text) return;
    db.addScan({ id: uid('scan'), format: result.format || 'unknown', content: result.text, createdAt: Date.now() });
    setSavedCount((c) => c + 1);
    toast(t('scanSaved'));
  };

  const openLink = async () => {
    if (!result?.text) return;
    const ok = await askConfirm(t('openLinkConfirm'), result.text.slice(0, 120));
    if (!ok) return;
    if (cc) await cc.openExternal(result.text);
    else window.open(result.text, '_blank', 'noopener');
  };

  const toStudio = () => {
    if (!result?.text) return;
    onOpenStudio({ form: parseQrToForm(result.text, emptyForm()), kind: 'qr', name: result.format });
  };

  const isUrl = !!result?.text && /^https?:\/\//i.test(result.text);

  return (
    <div className="scan-grid">
      <Card className="panel">
        <div className="row-between" style={{ marginBottom: 12 }}>
          <span className="micro">camera / file</span>
          <Badge tone={cameraOn ? 'ok' : 'muted'}>{cameraOn ? t('scanning') : t('simulateOffline')}</Badge>
        </div>

        <div className="video-box">
          <video ref={videoRef} playsInline muted style={{ display: cameraOn ? 'block' : 'none' }} />
          {!cameraOn && (
            <div className="video-placeholder">
              <Camera size={34} />
              <div>{busy ? t('cameraStarting') : t('scanFromCamera')}</div>
              <div className="tiny" style={{ opacity: 0.7 }}>
                {t('cameraDenied')} → {t('scanFromFile')}
              </div>
            </div>
          )}
          {cameraOn && (
            <>
              <div className="scan-frame"><span /></div>
              <div className="scan-beam" aria-hidden />
            </>
          )}
        </div>

        <div className="row" style={{ gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
          {!cameraOn ? (
            <Button variant="primary" icon={<Camera size={15} />} onClick={startCam} disabled={busy}>
              {busy ? t('cameraStarting') : t('scanFromCamera')}
            </Button>
          ) : (
            <Button variant="danger" icon={<StopCircle size={15} />} onClick={stopCam}>
              {t('stopCamera')}
            </Button>
          )}
          <Button variant="outline" icon={<FileImage size={15} />} onClick={scanFile} disabled={busy}>
            {t('scanFromFile')}
          </Button>
          {devices.length > 1 && (
            <div style={{ minWidth: 180, flex: 1 }}>
              <Select
                value={deviceId}
                onChange={(e) => {
                  setDeviceId(e.target.value);
                  if (cameraOn) {
                    stopCam();
                    setTimeout(startCam, 120);
                  }
                }}
              >
                {devices.map((d, i) => (
                  <option key={d.deviceId} value={d.deviceId}>
                    {d.label || `Camera ${i + 1}`}
                  </option>
                ))}
              </Select>
            </div>
          )}
          {busy && <Spinner />}
        </div>

        {error && (
          <div className="field-error" style={{ marginTop: 10 }}>
            {error}
          </div>
        )}

        <div className="hr" />

        <div className="row-between">
          <div className="card-title">
            <History size={14} /> {t('scanResult')}
          </div>
          <span className="muted tiny">
            {t('total')}: {savedCount}
          </span>
        </div>

        {!result ? (
          <div className="muted tiny" style={{ padding: '14px 0' }}>
            {t('noResultYet')}
          </div>
        ) : (
          <div className="scan-result" key={result.text} style={{ marginTop: 10 }}>
            <div className="row-between" style={{ marginBottom: 8 }}>
              <Badge tone="gold">{result.format || t('unknown')}</Badge>
              <span className="muted tiny">{t('codeTypeDetected')}</span>
            </div>
            <div className="scan-content">{result.text}</div>
            <div className="row" style={{ gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
              <Button size="sm" variant="outline" icon={<ClipboardCopy size={13} />} onClick={copyResult}>
                {t('copy')}
              </Button>
              <Button size="sm" variant="outline" icon={<History size={13} />} onClick={saveResult}>
                {t('saveToHistory')}
              </Button>
              {isUrl && (
                <Button size="sm" variant="subtle" icon={<ExternalLink size={13} />} onClick={openLink}>
                  {t('openLink')}
                </Button>
              )}
              <Button size="sm" variant="ghost" icon={<Wand2 size={13} />} onClick={toStudio}>
                {t('openInStudio')}
              </Button>
            </div>
          </div>
        )}
      </Card>

      <Card className="panel">
        <div className="card-title" style={{ marginBottom: 10 }}>
          <Square size={14} /> {t('historyTitle')}
        </div>
        {items.length === 0 ? (
          <div className="muted tiny">{t('noResultYet')}</div>
        ) : (
          <div className="mini-list">
            {items.map((it) => (
              <div className="mini-row" key={it.id}>
                <Badge tone="muted">{it.format || '—'}</Badge>
                <div className="txt">
                  <span>{it.text}</span>
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  icon={<ClipboardCopy size={12} />}
                  onClick={async () => {
                    if (!it.text) return;
                    await navigator.clipboard.writeText(it.text);
                    toast(t('copied'));
                  }}
                >
                  {''}
                </Button>
              </div>
            ))}
          </div>
        )}

        <div className="hr" />
        <div className="muted tiny" style={{ lineHeight: 1.9 }}>
          {t('aboutPrivacyText')}
        </div>
        {!isElectron && (
          <div className="field-hint" style={{ marginTop: 8 }}>
            browser mode — {t('scanFromFile')}
          </div>
        )}
      </Card>
    </div>
  );
}
