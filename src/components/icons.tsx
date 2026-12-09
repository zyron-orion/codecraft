import React from 'react';

export type SolidKind =
  | 'home' | 'qr' | 'scan' | 'books' | 'batch' | 'gear' | 'info' | 'link' | 'text'
  | 'wifi' | 'phone' | 'chat' | 'mail' | 'person' | 'pin' | 'calendar' | 'share'
  | 'send' | 'barcode' | 'grid' | 'search' | 'clock' | 'globe' | 'sun' | 'moon'
  | 'minus' | 'square' | 'close' | 'copy' | 'download' | 'upload' | 'printer'
  | 'trash' | 'plus' | 'refresh' | 'undo' | 'play' | 'check' | 'chevron' | 'star'
  | 'pencil' | 'layers' | 'folder' | 'archive' | 'database' | 'harddrive' | 'shield'
  | 'palette' | 'image' | 'filetext' | 'filegrid' | 'warning' | 'checkcircle'
  | 'camera' | 'video' | 'external' | 'github' | 'cpu' | 'package' | 'sparkles'
  | 'loader' | 'stopcircle';

export interface IconProps {
  size?: number;
  style?: React.CSSProperties;
  className?: string;
  fill?: string;
}

const META = '__mask__';

function Glyph({ kind, maskId }: { kind: SolidKind; maskId: string }) {
  const masked = (children: React.ReactNode) => <g mask={`url(#${maskId})`}>{children}</g>;
  switch (kind) {
    case 'home':
      return <path d="M12 3 22 12h-2.5v9h-5v-5.2h-4.8V21h-5v-9H2.2Z" />;
    case 'qr':
      return (
        <path
          fillRule="evenodd"
          d="M2.5 2.5h9v9h-9Zm2.6 2.6v3.8h3.8V5.1ZM6.3 6.3h1.6v1.6H6.3ZM13 2.5h8.5v8.5H13Zm2.6 2.6v3.3h3.3V5.1ZM16.4 6h1.6v1.6h-1.6ZM2.5 13h9v8.5h-9Zm2.6 2.6v3.3h3.8v-3.3ZM6.3 16.4h1.6v1.6H6.3ZM13.5 13H17v3.5h-3.5ZM19 13h3v3h-3ZM13.5 18.5H17V22h-3.5ZM19 18h3.5v3.5H19Z"
        />
      );
    case 'scan':
      return (
        <g>
          <rect x="3" y="3" width="8" height="2.6" rx="0.8" />
          <rect x="3" y="3" width="2.6" height="8" rx="0.8" />
          <rect x="13" y="3" width="8" height="2.6" rx="0.8" />
          <rect x="18.4" y="3" width="2.6" height="8" rx="0.8" />
          <rect x="3" y="13" width="2.6" height="8" rx="0.8" />
          <rect x="3" y="18.4" width="8" height="2.6" rx="0.8" />
          <rect x="13" y="18.4" width="8" height="2.6" rx="0.8" />
          <rect x="18.4" y="13" width="2.6" height="8" rx="0.8" />
          <rect x="5" y="10.9" width="14" height="2.2" rx="1.1" />
        </g>
      );
    case 'books':
      return (
        <g>
          <rect x="3.5" y="4.5" width="17" height="4.4" rx="1.2" />
          <rect x="5.5" y="10.4" width="15" height="4.4" rx="1.2" opacity="0.78" />
          <rect x="3.5" y="16.3" width="17" height="4.4" rx="1.2" opacity="0.56" />
          <rect x="6" y="6.2" width="7" height="1.1" rx="0.55" fill="#fff" opacity="0.55" />
          <rect x="8" y="12.1" width="7" height="1.1" rx="0.55" fill="#fff" opacity="0.45" />
          <rect x="6" y="18" width="7" height="1.1" rx="0.55" fill="#fff" opacity="0.35" />
        </g>
      );
    case 'batch':
      return (
        <path
          fillRule="evenodd"
          d="M5.5 4h13v17a1.5 1.5 0 0 1-1.5 1.5H7A1.5 1.5 0 0 1 5.5 21Zm4.2-1.4h4.6l1 2.3H8.7ZM8.2 13l2.2 2.3 4.4-4.9 1.8 1.7-6.2 6.9-4-4.2Z"
        />
      );
    case 'gear':
      return masked(
        <g>
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect key={a} x="10.4" y="1.6" width="3.2" height="5.2" rx="0.9" transform={`rotate(${a} 12 12)`} />
          ))}
          <circle cx="12" cy="12" r="5.9" />
        </g>,
      );
    case 'info':
      return (
        <path
          fillRule="evenodd"
          d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm-1.1 4.2h2.2v2.4h-2.2Zm0 4.3h2.2v6.3h-2.2Z"
        />
      );
    case 'link':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round">
          <path d="M9.5 16.8H7.2a4.9 4.9 0 0 1 0-9.8h2.3" />
          <path d="M14.5 7.2h2.3a4.9 4.9 0 0 1 0 9.8h-2.3" />
          <path d="M8.2 12h7.6" />
        </g>
      );
    case 'text':
      return <path d="M3.5 4h17v3.6h-6.7V20h-3.6V7.6H3.5Z" />;
    case 'wifi':
      return (
        <g fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round">
          <path d="M3.5 9.5a12 12 0 0 1 17 0" />
          <path d="M6.6 13a8 8 0 0 1 10.8 0" />
          <path d="M9.6 16.4a4 4 0 0 1 4.8 0" />
          <circle cx="12" cy="19.4" r="0.4" fill="currentColor" strokeWidth="2.2" />
        </g>
      );
    case 'phone':
      return (
        <path d="M6.7 3.2h2.9c.5 0 .9.3 1 .8l1.2 3.6c.1.4 0 .9-.3 1.2l-1.9 1.7a12.6 12.6 0 0 0 5.1 5.1l1.7-1.9c.3-.3.8-.4 1.2-.3l3.6 1.2c.5.1.8.5.8 1v2.9c0 .6-.5 1.1-1.1 1.1A16.9 16.9 0 0 1 3.9 4.3c0-.6.5-1.1 1.1-1.1Z" />
      );
    case 'chat':
      return <path d="M4 3.5h16A1.8 1.8 0 0 1 21.8 5.3v8.9a1.8 1.8 0 0 1-1.8 1.8h-7l-5.5 4.6v-4.6H4A1.8 1.8 0 0 1 2.2 14.2V5.3A1.8 1.8 0 0 1 4 3.5Z" />;
    case 'mail':
      return <path fillRule="evenodd" d="M3 5.8h18v12.4a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Zm2 .9L12 12l7-5.3Z" />;
    case 'person':
      return (
        <g>
          <circle cx="12" cy="8.2" r="4" />
          <path d="M4.8 20.6c.5-4.3 3.4-6.4 7.2-6.4s6.7 2.1 7.2 6.4Z" />
        </g>
      );
    case 'pin':
      return (
        <path
          fillRule="evenodd"
          d="M12 21.8S5 15.2 5 9.9a7 7 0 1 1 14 0c0 5.3-7 11.9-7 11.9Zm0-14.9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
        />
      );
    case 'calendar':
      return (
        <g>
          <path
            fillRule="evenodd"
            d="M5.8 5.2h12.4a2 2 0 0 1 2 2v11.6a2 2 0 0 1-2 2H5.8a2 2 0 0 1-2-2V7.2a2 2 0 0 1 2-2ZM4.4 9.8h15.2v1.9H4.4ZM6.4 14h2.5v2.5H6.4ZM11.2 14h2.5v2.5h-2.5ZM16 14h2.5v2.5H16ZM6.4 18.9h2.5v-2.5H6.4ZM11.2 18.9h2.5v-2.5h-2.5ZM16 18.9h2.5v-2.5H16Z"
          />
          <rect x="6.8" y="2.6" width="2" height="4" rx="0.9" />
          <rect x="15.2" y="2.6" width="2" height="4" rx="0.9" />
        </g>
      );
    case 'share':
      return (
        <g>
          <path d="M7 12 16.8 6M7 12l9.8 6" stroke="currentColor" strokeWidth="2.4" fill="none" />
          <circle cx="5.6" cy="12" r="2.9" />
          <circle cx="18.2" cy="5.4" r="2.9" />
          <circle cx="18.2" cy="18.6" r="2.9" />
        </g>
      );
    case 'send':
      return <path d="M21.2 2.8 2.6 10.9a1 1 0 0 0 .1 1.9l6.4 1.9 2.3 6.6a1 1 0 0 0 1.8.2l8-18.1a1 1 0 0 0-.9-1.3Z" />;
    case 'barcode':
      return (
        <g>
          <rect x="3" y="4" width="2.4" height="16" />
          <rect x="7" y="4" width="1.4" height="16" />
          <rect x="10" y="4" width="3.2" height="16" />
          <rect x="14.8" y="4" width="1.4" height="16" />
          <rect x="17.8" y="4" width="2.6" height="16" />
        </g>
      );
    case 'grid':
      return (
        <g>
          <rect x="3.5" y="3.5" width="7.4" height="7.4" rx="1.4" />
          <rect x="13.1" y="3.5" width="7.4" height="7.4" rx="1.4" opacity="0.75" />
          <rect x="3.5" y="13.1" width="7.4" height="7.4" rx="1.4" opacity="0.55" />
          <rect x="13.1" y="13.1" width="7.4" height="7.4" rx="1.4" opacity="0.38" />
        </g>
      );
    case 'search':
      return (
        <g>
          <path
            fillRule="evenodd"
            d="M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14Zm0 3.2a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6Z"
          />
          <path d="M14.6 14.6 20.5 20.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      );
    case 'clock':
      return (
        <path
          fillRule="evenodd"
          d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm-.8 3.6h1.6v5H12Zm0 5 4.8 1.8-.6 1.5-5-1.9Z"
        />
      );
    case 'globe':
      return masked(<circle cx="12" cy="12" r="9.3" />);
    case 'sun':
      return (
        <g>
          <circle cx="12" cy="12" r="4.6" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <rect key={a} x="11.1" y="1.6" width="1.8" height="3.6" rx="0.9" transform={`rotate(${a} 12 12)`} />
          ))}
        </g>
      );
    case 'moon':
      return <path d="M20.2 14.6A8.6 8.6 0 1 1 9.4 3.8a7.1 7.1 0 0 0 10.8 10.8Z" />;
    case 'minus':
      return <rect x="5" y="10.8" width="14" height="2.6" rx="1.3" />;
    case 'square':
      return <path fillRule="evenodd" d="M7 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2Zm1.8 2.2v9.6h6.4V7.2Z" />;
    case 'close':
      return <path d="M6.3 3.7 12 9.4l5.7-5.7 2.6 2.6L14.6 12l5.7 5.7-2.6 2.6L12 14.6l-5.7 5.7-2.6-2.6L9.4 12 3.7 6.3Z" />;
    case 'copy':
      return (
        <g>
          <rect x="8.8" y="3.5" width="11" height="14" rx="2" opacity="0.5" />
          <rect x="4.3" y="6.8" width="11" height="14" rx="2" />
          <rect x="7" y="10.4" width="5.6" height="1.5" rx="0.75" fill="#fff" opacity="0.7" />
          <rect x="7" y="13.4" width="5.6" height="1.5" rx="0.75" fill="#fff" opacity="0.45" />
        </g>
      );
    case 'download':
      return (
        <g>
          <path d="M12 3v10.4l3.3-3.3 2.5 2.5L12 18.4l-5.8-5.8 2.5-2.5L12 13.4V3Z" />
          <rect x="4" y="19.4" width="16" height="2.1" rx="1" />
        </g>
      );
    case 'upload':
      return (
        <g>
          <path d="M12 13.4V3l3.3 3.3 2.5-2.5L12 1.9 6.2 5.8l2.5 2.5L12 5V13.4Z" />
          <rect x="4" y="19.4" width="16" height="2.1" rx="1" />
        </g>
      );
    case 'printer':
      return (
        <g>
          <rect x="7" y="2.8" width="10" height="5.6" rx="1" />
          <rect x="3.5" y="8" width="17" height="9" rx="1.6" />
          <rect x="7.2" y="14.6" width="9.6" height="6.8" rx="1" />
          <circle cx="17.2" cy="11" r="1.1" fill="#fff" opacity="0.85" />
        </g>
      );
    case 'trash':
      return (
        <g>
          <rect x="9.4" y="2.8" width="5.2" height="2" rx="1" />
          <rect x="3.8" y="5.4" width="16.4" height="2.4" rx="1.1" />
          <path d="M6.4 9.8h11.2l-1.2 9.8a2.2 2.2 0 0 1-2.2 2H9.8a2.2 2.2 0 0 1-2.2-2Z" />
        </g>
      );
    case 'plus':
      return <path d="M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6Z" />;
    case 'refresh':
      return (
        <g>
          <path d="M19.4 12a7.4 7.4 0 1 1-2.2-5.2" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="20,2.6 20.9,7.8 15.7,7" />
        </g>
      );
    case 'undo':
      return (
        <g>
          <path d="M4.6 12a7.4 7.4 0 1 0 2.2-5.2" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          <polygon points="4,2.6 3.1,7.8 8.3,7" />
        </g>
      );
    case 'play':
      return <path d="M8 4.8v14.4c0 .9 1 1.5 1.8 1L20 13a1.3 1.3 0 0 0 0-2L9.8 3.8C9 3.3 8 3.9 8 4.8Z" />;
    case 'check':
      return <path d="M9.4 16.4 4.9 11.9l2-2 2.5 2.6 6-6.3 2 1.9Z" />;
    case 'chevron':
      return <path d="M5.1 9.1 12 15.9l6.9-6.8 2.4 2.4L12 20.2 2.7 11.5Z" />;
    case 'star':
      return <path d="M12 2.8l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.7l-5.6 3.1 1.3-6.2L3 9.3l6.3-.7Z" />;
    case 'pencil':
      return (
        <g transform="rotate(-38 12 12)">
          <rect x="10.2" y="2.6" width="3.6" height="12.4" rx="0.9" />
          <polygon points="10.2,15 13.8,15 12,20.4" />
          <rect x="10.2" y="5" width="3.6" height="1.4" fill="#fff" opacity="0.45" />
        </g>
      );
    case 'layers':
      return (
        <g>
          <polygon points="12,3 21,7.4 12,11.8 3,7.4" />
          <polygon points="12,8.6 21,13 12,17.4 3,13" opacity="0.68" />
          <polygon points="12,14.2 21,18.6 12,23 3,18.6" opacity="0.42" transform="translate(0 -2.4)" />
        </g>
      );
    case 'folder':
      return <path d="M3 6a2 2 0 0 1 2-2h4l2 2.6h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z" />;
    case 'archive':
      return masked(
        <g>
          <rect x="3" y="3.8" width="18" height="3.6" rx="1.2" />
          <rect x="5" y="9" width="14" height="11.4" rx="1.6" />
        </g>,
      );
    case 'database':
      return (
        <g>
          <ellipse cx="12" cy="5.8" rx="7" ry="2.9" />
          <rect x="5" y="5.8" width="14" height="12.4" />
          <ellipse cx="12" cy="18.2" rx="7" ry="2.9" />
          <path d="M5.4 12a7 2.9 0 0 0 13.2 0" fill="none" stroke="#fff" strokeWidth="1.5" opacity="0.6" />
        </g>
      );
    case 'harddrive':
      return (
        <g>
          <rect x="3" y="6.8" width="18" height="11" rx="2.2" />
          <rect x="5.6" y="14.6" width="6" height="1.5" rx="0.75" fill="#fff" opacity="0.65" />
          <circle cx="17.4" cy="12.2" r="1.3" fill="#fff" opacity="0.85" />
        </g>
      );
    case 'shield':
      return (
        <path
          fillRule="evenodd"
          d="M12 2.8 19 5v6c0 5-3 8.3-7 10.2C8 19.3 5 16 5 11V5Zm-2.8 9.6 2.2 2.3 4.3-5 1.8 1.6-6.1 7-4-4Z"
        />
      );
    case 'palette':
      return (
        <path
          fillRule="evenodd"
          d="M12 3a9 9 0 1 0 0 18c1 0 1.8-.8 1.8-1.8 0-.5-.2-.9-.4-1.3-.3-.4-.4-.8-.4-1.2 0-1 .8-1.7 1.8-1.7H17a4.5 4.5 0 0 0 4.5-4.5C21.5 5.9 17.3 3 12 3Zm-4 4.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Zm4.6-1.8a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2Zm4.3 2.2a1.6 1.6 0 1 0 0 3.2 1.6 1.6 0 0 0 0-3.2ZM8.8 14.6a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6Z"
        />
      );
    case 'image':
      return (
        <path
          fillRule="evenodd"
          d="M4 4.5h16a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1Zm1.8 2v11h12.4v-11ZM9.4 8.4a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4ZM6 17.5l4.2-5 3 3.6 2.4-2.8 2.6 4.2Z"
        />
      );
    case 'filetext':
      return (
        <path
          fillRule="evenodd"
          d="M6.5 3h7.5l4 4v13.5a1 1 0 0 1-1 1h-10.5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm7.5 0v4h4ZM8.4 10.4h7.2v1.7H8.4Zm0 3.6h7.2v1.7H8.4Zm0 3.6h4.8v1.7H8.4Z"
        />
      );
    case 'filegrid':
      return (
        <path
          fillRule="evenodd"
          d="M6.5 3h7.5l4 4v13.5a1 1 0 0 1-1 1h-10.5a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1Zm7.5 0v4h4ZM8.2 10.2h3v3h-3Zm4.6 0h3v3h-3ZM8.2 14.8h3v3h-3Zm4.6 0h3v3h-3Z"
        />
      );
    case 'warning':
      return (
        <path
          fillRule="evenodd"
          d="M12 3.4 21.4 19.8a1.7 1.7 0 0 1-1.5 2.6H4.1a1.7 1.7 0 0 1-1.5-2.6ZM11.1 9.4h1.8v6h-1.8Zm0 7.4h1.8v1.9h-1.8Z"
        />
      );
    case 'checkcircle':
      return (
        <path
          fillRule="evenodd"
          d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19Zm-3.4 10.1 2.2 2.3 4.6-5.1 1.8 1.6-6.4 7.1-4-4.1Z"
        />
      );
    case 'camera':
      return masked(
        <g>
          <rect x="8.2" y="4.8" width="7.6" height="3.4" rx="1.4" />
          <rect x="2.8" y="8" width="18.4" height="11.4" rx="2.2" />
        </g>,
      );
    case 'video':
      return (
        <g>
          <rect x="2.8" y="7.2" width="12.8" height="9.6" rx="2" />
          <polygon points="15.6,10.6 21.2,7.6 21.2,16.4 15.6,13.4" />
        </g>
      );
    case 'external':
      return (
        <g>
          <path
            fillRule="evenodd"
            d="M5.5 4.5h9.8a2 2 0 0 1 2 2v2.3h-2.2V6.7H6.7v10.6h8.4v-2.1h2.2v2.3a2 2 0 0 1-2 2H5.5a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2Z"
          />
          <path d="M13.2 4h6.8v6.8h-2.4V7.2l-7.4 7.4-1.8-1.8 7.4-7.4h-2.6Z" />
        </g>
      );
    case 'github':
      return (
        <g>
          <polygon points="5.4,3.4 9.2,6.6 6.6,9.8" />
          <polygon points="18.6,3.4 14.8,6.6 17.4,9.8" />
          <circle cx="12" cy="12.6" r="6.3" />
          <path d="M4.6 21.2c.9-3.6 3.8-5.5 7.4-5.5s6.5 1.9 7.4 5.5Z" />
          <polygon points="11,13.6 13,13.6 12,15" fill="#fff" opacity="0.85" />
        </g>
      );
    case 'cpu':
      return masked(
        <g>
          <rect x="6.6" y="2.8" width="1.9" height="3.6" rx="0.9" />
          <rect x="11.05" y="2.8" width="1.9" height="3.6" rx="0.9" />
          <rect x="15.5" y="2.8" width="1.9" height="3.6" rx="0.9" />
          <rect x="6.6" y="17.6" width="1.9" height="3.6" rx="0.9" />
          <rect x="11.05" y="17.6" width="1.9" height="3.6" rx="0.9" />
          <rect x="15.5" y="17.6" width="1.9" height="3.6" rx="0.9" />
          <rect x="2.8" y="6.6" width="3.6" height="1.9" rx="0.9" />
          <rect x="2.8" y="11.05" width="3.6" height="1.9" rx="0.9" />
          <rect x="2.8" y="15.5" width="3.6" height="1.9" rx="0.9" />
          <rect x="17.6" y="6.6" width="3.6" height="1.9" rx="0.9" />
          <rect x="17.6" y="11.05" width="3.6" height="1.9" rx="0.9" />
          <rect x="17.6" y="15.5" width="3.6" height="1.9" rx="0.9" />
          <rect x="6.4" y="6.4" width="11.2" height="11.2" rx="1.8" />
        </g>,
      );
    case 'package':
      return (
        <g>
          <polygon points="12,2.8 20.2,7.4 12,12 3.8,7.4" />
          <polygon points="4.4,8.4 11.4,12.2 11.4,20.6 4.4,16.8" opacity="0.72" />
          <polygon points="12.6,12.2 19.6,8.4 19.6,16.8 12.6,20.6" opacity="0.45" />
        </g>
      );
    case 'sparkles':
      return (
        <g>
          <path d="M10.5 3.2l1.6 5.8 5.8 1.6-5.8 1.6-1.6 5.8-1.6-5.8L3.1 10.6l5.8-1.6Z" />
          <polygon points="18,2.6 18.8,4.8 21,5.6 18.8,6.4 18,8.6 17.2,6.4 15,5.6 17.2,4.8" opacity="0.75" />
          <circle cx="5" cy="18.6" r="1.3" opacity="0.6" />
        </g>
      );
    case 'loader':
      return (
        <circle
          cx="12"
          cy="12"
          r="7.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeDasharray="34 47"
          strokeLinecap="round"
          transform="rotate(-90 12 12)"
        />
      );
    case 'stopcircle':
      return (
        <path
          fillRule="evenodd"
          d="M12 2.5a9.5 9.5 0 1 0 0 19 9.5 9.5 0 0 0 0-19ZM8 8h8v8H8Z"
        />
      );
    default:
      return null;
  }
}

function MaskShapes({ kind }: { kind: SolidKind }) {
  switch (kind) {
    case 'gear':
      return <circle cx="12" cy="12" r="2.2" fill="#000" />;
    case 'globe':
      return (
        <g fill="#000">
          <ellipse cx="12" cy="12" rx="3.2" ry="8.8" />
          <rect x="2.4" y="11.1" width="19.2" height="1.8" />
        </g>
      );
    case 'archive':
      return <rect x="9.8" y="12.9" width="4.4" height="1.7" rx="0.85" fill="#000" />;
    case 'camera':
      return <circle cx="12" cy="13.2" r="3.2" fill="#000" />;
    case 'cpu':
      return <rect x="9.5" y="9.5" width="5" height="5" rx="1" fill="#000" />;
    default:
      return null;
  }
}

const MASKED_KINDS: SolidKind[] = ['gear', 'globe', 'archive', 'camera', 'cpu'];

export function SolidIcon({
  kind,
  size = 24,
  style,
  className,
}: {
  kind: SolidKind;
  size?: number;
  style?: React.CSSProperties;
  className?: string;
}) {
  const maskId = React.useId().replace(/[^a-zA-Z0-9]/g, '') + META.slice(2);
  const useMask = MASKED_KINDS.includes(kind);
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      aria-hidden="true"
      focusable="false"
      className={className ? `solid-icon ${className}` : 'solid-icon'}
      style={style}
      fill="currentColor"
    >
      {useMask && (
        <defs>
          <mask id={maskId}>
            <rect x="0" y="0" width="24" height="24" fill="#fff" />
            <MaskShapes kind={kind} />
          </mask>
        </defs>
      )}
      <Glyph kind={kind} maskId={maskId} />
    </svg>
  );
}

function make(kind: SolidKind) {
  return function Icon({ size = 24, style, className }: IconProps) {
    return <SolidIcon kind={kind} size={size} style={style} className={className} />;
  };
}

export const Search = make('search');
export const History = make('clock');
export const Languages = make('globe');
export const Moon = make('moon');
export const Sun = make('sun');
export const Minus = make('minus');
export const Square = make('square');
export const X = make('close');
export const Copy = make('copy');
export const Download = make('download');
export const Upload = make('upload');
export const Printer = make('printer');
export const Trash2 = make('trash');
export const Plus = make('plus');
export const RefreshCw = make('refresh');
export const RotateCcw = make('undo');
export const Play = make('play');
export const Check = make('check');
export const ChevronDown = make('chevron');
export const Pencil = make('pencil');
export const Layers = make('layers');
export const FolderOpen = make('folder');
export const Archive = make('archive');
export const Database = make('database');
export const HardDrive = make('harddrive');
export const ShieldCheck = make('shield');
export const Palette = make('palette');
export const Image = make('image');
export const FileText = make('filetext');
export const FileSpreadsheet = make('filegrid');
export const Camera = make('camera');
export const Video = make('video');
export const ExternalLink = make('external');
export const Github = make('github');
export const Cpu = make('cpu');
export const Package = make('package');
export const Sparkles = make('sparkles');
export const Loader2 = make('loader');
export const StopCircle = make('stopcircle');
export const ClipboardCopy = make('batch');
export const FileImage = make('image');
export const Wand2 = make('pencil');
export const AlertTriangle = make('warning');
export const CheckCircle2 = make('checkcircle');
export const Barcode = make('barcode');
export const Calendar = make('calendar');
export const Contact = make('person');
export const Grid3x3 = make('grid');
export const Link2 = make('link');
export const Mail = make('mail');
export const MapPin = make('pin');
export const MessageSquare = make('chat');
export const Phone = make('phone');
export const QrCode = make('qr');
export const Send = make('send');
export const Share2 = make('share');
export const Type = make('text');
export const Wifi = make('wifi');
export const Library = make('books');
export const ScanLine = make('scan');
export const Home = make('home');
export const Info = make('info');
export const Settings = make('gear');

export function Star({ size = 24, style, className, fill }: IconProps) {
  if (fill === 'none') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        aria-hidden="true"
        focusable="false"
        className={className ? `solid-icon ${className}` : 'solid-icon'}
        style={style}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinejoin="round"
      >
        <path d="M12 2.8l2.7 5.8 6.3.7-4.7 4.3 1.3 6.2L12 16.7l-5.6 3.1 1.3-6.2L3 9.3l6.3-.7Z" />
      </svg>
    );
  }
  return <SolidIcon kind="star" size={size} style={style} className={className} />;
}
