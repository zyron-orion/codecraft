export type Lang = 'fa' | 'en';
export type Theme = 'dark' | 'light';
export type Accent = 'coral' | 'teal' | 'amber' | 'sky';
export type CodeKind = 'qr' | 'barcode';

export type QrTypeId =
  | 'url'
  | 'text'
  | 'wifi'
  | 'phone'
  | 'sms'
  | 'email'
  | 'vcard'
  | 'geo'
  | 'event'
  | 'social'
  | 'telegram';

export type WifiEnc = 'WPA' | 'WEP' | 'nopass';

export interface QrForm {
  type: QrTypeId;
  url: string;
  text: string;
  wifiSsid: string;
  wifiPassword: string;
  wifiEnc: WifiEnc;
  wifiHidden: boolean;
  phone: string;
  smsPhone: string;
  smsMessage: string;
  emailTo: string;
  emailSubject: string;
  emailBody: string;
  vcFirst: string;
  vcLast: string;
  vcOrg: string;
  vcTitle: string;
  vcPhone: string;
  vcEmail: string;
  vcSite: string;
  vcAddress: string;
  vcNote: string;
  geoLat: string;
  geoLng: string;
  geoLabel: string;
  evTitle: string;
  evStart: string;
  evEnd: string;
  evLocation: string;
  evDesc: string;
  social: SocialNetwork;
  socialHandle: string;
  tgUser: string;
}

export type SocialNetwork =
  | 'instagram'
  | 'x'
  | 'linkedin'
  | 'facebook'
  | 'youtube'
  | 'github'
  | 'tiktok'
  | 'whatsapp';

export type DotType =
  | 'square'
  | 'dots'
  | 'rounded'
  | 'extra-rounded'
  | 'classy'
  | 'classy-rounded';

export type CornerSquareType = 'square' | 'dot' | 'extra-rounded';
export type CornerDotType = 'square' | 'dot';

export type ErrorLevel = 'L' | 'M' | 'Q' | 'H';

export interface StyleConfig {
  /** main foreground colour (bars / dots) */
  fg: string;
  /** second colour when a gradient is enabled */
  fg2: string;
  gradient: boolean;
  gradientType: 'linear' | 'radial';
  gradientRotation: number;
  bg: string;
  transparent: boolean;
  dotsType: DotType;
  cornerSquare: CornerSquareType;
  cornerDot: CornerDotType;
  logo: string | null;
  logoSize: number;
  logoMargin: number;
  margin: number;
  ecl: ErrorLevel;
  size: number;
}

export interface QrTemplate {
  id: string;
  name: string;
  builtin: boolean;
  style: StyleConfig;
}

export interface SavedCode {
  id: string;
  kind: CodeKind;
  format: string;
  name: string;
  content: string;
  payload: QrForm | null;
  barcodeText: string;
  style: StyleConfig;
  thumb: string;
  favorite: boolean;
  tags: string;
  createdAt: number;
  updatedAt: number;
  source: 'manual' | 'scan' | 'batch';
}

export interface ScanRecord {
  id: string;
  format: string;
  content: string;
  createdAt: number;
}

export interface AppSettings {
  theme: Theme;
  accent: Accent;
  lang: Lang;
  outputDir: string;
  defaultSize: number;
  defaultFormat: 'png' | 'svg' | 'jpeg' | 'pdf';
  scanTryHarder: boolean;
  autoSave: boolean;
  confirmDelete: boolean;
  dateFormat: 'jalali' | 'gregorian';
}

export interface GeneratedCode {
  kind: CodeKind;
  /** canonical text encoded in the symbol */
  content: string;
  format: string;
}

export interface BatchRowResult {
  row: number;
  value: string;
  name: string;
  ok: boolean;
  error?: string;
}
