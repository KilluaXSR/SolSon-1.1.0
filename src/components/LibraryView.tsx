import React, { useEffect, useRef, useState } from 'react';
import type { Language, LibraryItem, MediaKind } from '../types/solson';
import { TRANSLATIONS, formatBytes, formatLocalizedDate } from '../i18n/translations';
import { getMediaBlob } from '../storage/localStore';
import {
  AlertIcon,
  CloseIcon,
  LibraryIcon,
  MenuPanelIcon,
  TrashIcon,
  UploadIcon,
} from './Icons';

interface LibraryViewProps {
  items: LibraryItem[];
  language: Language;
  onOpenNav: () => void;
  onImportFiles: (files: FileList) => void;
  onDeleteItem: (id: string) => void;
}

function MediaThumbnail({ item }: { item: LibraryItem }) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    void getMediaBlob(item.id).then((blob) => {
      if (!active || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item.id]);

  if (!url) {
    return (
      <div className="w-full h-full bg-[var(--surface-recessed)] flex items-center justify-center text-[var(--ink-muted)]">
        <LibraryIcon size={22} />
      </div>
    );
  }

  if (item.kind === 'video') {
    return (
      <video
        src={url}
        muted
        playsInline
        preload="metadata"
        className="w-full h-full object-cover"
      />
    );
  }

  return (
    <img
      src={url}
      alt={item.title}
      loading="lazy"
      referrerPolicy="no-referrer"
      className="w-full h-full object-cover"
    />
  );
}

function MediaPreviewModal({
  item,
  language,
  onClose,
  onDelete,
}: {
  item: LibraryItem;
  language: Language;
  onClose: () => void;
  onDelete: (id: string) => void;
}) {
  const t = TRANSLATIONS[language];
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    void getMediaBlob(item.id).then((blob) => {
      if (!active || !blob) return;
      objectUrl = URL.createObjectURL(blob);
      setUrl(objectUrl);
    });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [item.id]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={item.title}
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-[var(--hairline-strong)] bg-[var(--surface-panel)] overflow-hidden shadow-2xl">
        <div className="px-5 h-14 border-b border-[var(--hairline)] flex items-center justify-between gap-3">
          <h3 className="font-display text-sm sm:text-base font-semibold text-[var(--ink-primary)] truncate">
            {item.title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.library.closePreview}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="bg-[var(--surface-recessed)] max-h-[55vh] flex items-center justify-center overflow-hidden">
          {url ? (
            item.kind === 'video' ? (
              <video src={url} controls className="max-h-[55vh] w-full object-contain" />
            ) : (
              <img
                src={url}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="max-h-[55vh] w-auto object-contain"
              />
            )
          ) : (
            <div className="py-16 text-xs text-[var(--ink-muted)]">Loading...</div>
          )}
        </div>

        <div className="p-5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[var(--ink-secondary)] tabular-nums">
            <span>
              {t.library.mediaType}: {item.kind === 'video' ? t.library.videoLabel : t.library.imageLabel}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t.library.fileSize}: {formatBytes(item.sizeBytes, language)}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t.library.createdAt}: {formatLocalizedDate(item.createdAt, language)}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {t.library.source}: {item.sourceLabel}
            </span>
          </div>

          <button
            type="button"
            onClick={() => {
              onDelete(item.id);
              onClose();
            }}
            className="min-h-[40px] px-4 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-500/10 flex items-center gap-1.5"
          >
            <TrashIcon size={14} />
            <span>{t.library.deleteMedia}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export function LibraryView({
  items,
  language,
  onOpenNav,
  onImportFiles,
  onDeleteItem,
}: LibraryViewProps) {
  const t = TRANSLATIONS[language];
  const [filter, setFilter] = useState<'all' | MediaKind>('all');
  const [selectedItem, setSelectedItem] = useState<LibraryItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const visibleItems = items.filter((item) => (filter === 'all' ? true : item.kind === filter));

  return (
    <div className="flex flex-col h-full min-h-0 flex-1 canvas-atmosphere">
      <header className="h-14 px-3 sm:px-6 border-b border-[var(--hairline)] bg-[var(--surface-panel)]/85 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenNav}
            aria-label={t.nav.openMenu}
            className="lg:hidden min-h-[44px] min-w-[44px] -ms-1.5 flex items-center justify-center rounded-xl text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
          >
            <MenuPanelIcon size={18} />
          </button>
          <h1 className="font-display text-sm sm:text-base font-semibold text-[var(--ink-primary)] truncate">
            {t.library.title}
          </h1>
        </div>

        <div>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onImportFiles(e.target.files);
                e.target.value = '';
              }
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] px-3.5 rounded-xl bg-[var(--accent-fill)] text-[var(--accent-ink)] text-xs font-medium flex items-center gap-2 hover:opacity-90 transition-opacity whitespace-nowrap"
          >
            <UploadIcon size={15} />
            <span>{t.library.importMedia}</span>
          </button>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-5">
        <div className="max-w-5xl mx-auto flex flex-col gap-5">
          {/* Subtitle & Interactive Segmented Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">{t.library.subtitle}</p>

            <div className="inline-flex items-center p-1 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)]">
              {(['all', 'image', 'video'] as const).map((tab) => {
                const label =
                  tab === 'all'
                    ? t.library.filterAll
                    : tab === 'image'
                    ? t.library.filterImages
                    : t.library.filterVideos;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setFilter(tab)}
                    className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-all whitespace-nowrap border ${
                      filter === tab
                        ? 'metallic-surface border-[var(--hairline-strong)] text-[var(--ink-primary)]'
                        : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Honest Media Generation Capability Notice */}
          <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-4 flex items-start gap-3">
            <AlertIcon size={17} className="text-[var(--ink-muted)] shrink-0 mt-0.5" />
            <div>
              <h2 className="text-xs sm:text-sm font-semibold text-[var(--ink-primary)]">
                {t.library.engineNoticeTitle}
              </h2>
              <p className="text-xs text-[var(--ink-secondary)] mt-1 leading-relaxed">
                {t.library.engineNoticeBody}
              </p>
            </div>
          </div>

          {/* Media Grid or Empty State */}
          {visibleItems.length === 0 ? (
            <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-10 text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl metallic-surface border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-primary)]">
                <LibraryIcon size={22} />
              </div>
              <h3 className="font-display text-base sm:text-lg font-semibold text-[var(--ink-primary)]">
                {t.library.emptyTitle}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--ink-secondary)] max-w-md">
                {t.library.emptyBody}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {visibleItems.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] overflow-hidden flex flex-col"
                >
                  <button
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    aria-label={item.title}
                    className="aspect-[4/3] w-full overflow-hidden bg-[var(--surface-recessed)] focus:outline-none"
                  >
                    <MediaThumbnail item={item} />
                  </button>

                  <div className="p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--ink-primary)] truncate">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[var(--ink-muted)] tabular-nums mt-0.5 truncate">
                        {item.kind === 'video' ? t.library.videoLabel : t.library.imageLabel} ·{' '}
                        {formatBytes(item.sizeBytes, language)} ·{' '}
                        {formatLocalizedDate(item.createdAt, language)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onDeleteItem(item.id)}
                      aria-label={`${t.library.deleteMedia}: ${item.title}`}
                      className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-[var(--surface-elevated)] shrink-0"
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </main>

      {selectedItem && (
        <MediaPreviewModal
          item={selectedItem}
          language={language}
          onClose={() => setSelectedItem(null)}
          onDelete={onDeleteItem}
        />
      )}
    </div>
  );
}
