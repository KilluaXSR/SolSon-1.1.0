import React from 'react';

interface IconProps {
  className?: string;
  size?: number;
}

export function MenuPanelIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="2.5" y="3.5" width="15" height="13" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path d="M7.5 3.5V16.5" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function NewChatIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 4.5V15.5M4.5 10H15.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LibraryIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="3" y="4" width="6" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="11" y="4" width="6" height="5.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
      <rect x="3" y="11.5" width="14" height="4.5" rx="1.2" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

export function GlobeBrowserIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
      <ellipse cx="10" cy="10" rx="3.2" ry="7" stroke="currentColor" strokeWidth="1.4" />
      <path d="M3.3 10H16.7" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function SettingsGearIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 6H16M4 10H16M4 14H16"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <circle cx="7" cy="6" r="1.5" fill="var(--surface-panel)" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="13" cy="10" r="1.5" fill="var(--surface-panel)" stroke="currentColor" strokeWidth="1.4" />
      <circle cx="8.5" cy="14" r="1.5" fill="var(--surface-panel)" stroke="currentColor" strokeWidth="1.4" />
    </svg>
  );
}

export function SendArrowIcon({ className = '', size = 18, rtl = false }: IconProps & { rtl?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      className={`${rtl ? '-scale-x-100' : ''} ${className}`}
      aria-hidden="true"
    >
      <path
        d="M4 10H15.5M15.5 10L10.5 5M15.5 10L10.5 15"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BackArrowIcon({ className = '', size = 18, rtl = false }: IconProps & { rtl?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      className={`${rtl ? '-scale-x-100' : ''} ${className}`}
      aria-hidden="true"
    >
      <path
        d="M16 10H4.5M4.5 10L9.5 5M4.5 10L9.5 15"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MicIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="7.5" y="3" width="5" height="9" rx="2.5" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M5 9.5C5 12.2614 7.23858 14.5 10 14.5C12.7614 14.5 15 12.2614 15 9.5M10 14.5V17.5M7.5 17.5H12.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CopyIcon({ className = '', size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="7" y="7" width="9" height="10" rx="1.8" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M13 7V4.8C13 3.80589 12.1941 3 11.2 3H5.8C4.80589 3 4 3.80589 4 4.8V12.2C4 13.1941 4.80589 14 5.8 14H7"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  );
}

export function CheckIcon({ className = '', size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 10.5L8.2 14.2L15.5 6.5"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function RefreshIcon({ className = '', size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M15.5 9.5C15.5 12.5376 13.0376 15 10 15C6.96243 15 4.5 12.5376 4.5 9.5C4.5 6.46243 6.96243 4 10 4C12.01 4 13.768 5.078 14.725 6.69M15 3.5V7H11.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ThumbUpIcon({ className = '', size = 15, filled = false }: IconProps & { filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M7 9.2V16.5H4.5C3.94772 16.5 3.5 16.0523 3.5 15.5V10.2C3.5 9.64772 3.94772 9.2 4.5 9.2H7ZM7 9.2L9.8 3.8C10.5 3.8 11.4 4.3 11.4 5.5V8H15.2C16.05 8 16.65 8.8 16.45 9.62L15.25 14.92C15.08 15.84 14.28 16.5 13.34 16.5H7"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ThumbDownIcon({ className = '', size = 15, filled = false }: IconProps & { filled?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M7 10.8V3.5H4.5C3.94772 3.5 3.5 3.94772 3.5 4.5V9.8C3.5 10.3523 3.94772 10.8 4.5 10.8H7ZM7 10.8L9.8 16.2C10.5 16.2 11.4 15.7 11.4 14.5V12H15.2C16.05 12 16.65 11.2 16.45 10.38L15.25 5.08C15.08 4.16 14.28 3.5 13.34 3.5H7"
        fill={filled ? 'currentColor' : 'none'}
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function EditPenIcon({ className = '', size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M13.5 3.8L16.2 6.5L6.8 15.9L3.5 16.5L4.1 13.2L13.5 3.8Z"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TrashIcon({ className = '', size = 15 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M4.5 5.5H15.5M8 5.5V4C8 3.44772 8.44772 3 9 3H11C11.5523 3 12 3.44772 12 4V5.5M6 5.5L6.7 15.6C6.75 16.38 7.4 17 8.18 17H11.82C12.6 17 13.25 16.38 13.3 15.6L14 5.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function CloseIcon({ className = '', size = 18 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M5 5L15 15M15 5L5 15"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function ExternalLinkIcon({ className = '', size = 15, rtl = false }: IconProps & { rtl?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      className={`${rtl ? '-scale-x-100' : ''} ${className}`}
      aria-hidden="true"
    >
      <path
        d="M11 4H16V9M16 4L9.5 10.5M14.5 12V15C14.5 15.5523 14.0523 16 13.5 16H5C4.44772 16 4 15.5523 4 15V6.5C4 5.94772 4.44772 5.5 5 5.5H8"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function UploadIcon({ className = '', size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <path
        d="M10 13V4M10 4L6.5 7.5M10 4L13.5 7.5M4 14.5V15.5C4 16.0523 4.44772 16.5 5 16.5H15C15.5523 16.5 16 16.0523 16 15.5V14.5"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AlertIcon({ className = '', size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
      <path d="M10 6.5V10.5M10 13.5H10.01" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

export function CpuIcon({ className = '', size = 16 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 20 20" fill="none" className={className} aria-hidden="true">
      <rect x="5.5" y="5.5" width="9" height="9" rx="1.5" stroke="currentColor" strokeWidth="1.5" />
      <rect x="8" y="8" width="4" height="4" rx="0.6" stroke="currentColor" strokeWidth="1.3" />
      <path
        d="M8 3V5.5M12 3V5.5M8 14.5V17M12 14.5V17M3 8H5.5M3 12H5.5M14.5 8H17M14.5 12H17"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
