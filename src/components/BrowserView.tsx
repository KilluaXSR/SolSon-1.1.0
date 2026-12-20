import React, { useEffect, useState } from 'react';
import type { BrowsePageResult, Language, SearchSource } from '../types/solson';
import { TRANSLATIONS } from '../i18n/translations';
import { browseWebPage, searchOnlineWeb } from '../services/api';
import { normalizeBrowseInput } from '../utils/logic';
import {
  AlertIcon,
  BackArrowIcon,
  ExternalLinkIcon,
  GlobeBrowserIcon,
  MenuPanelIcon,
  SendArrowIcon,
} from './Icons';

interface BrowserViewProps {
  language: Language;
  searchApiKey: string;
  initialUrl: string | null;
  onClearInitialUrl: () => void;
  onOpenNav: () => void;
  onSendSourcesToChat: (queryOrTitle: string, sources: SearchSource[]) => void;
}

export function BrowserView({
  language,
  searchApiKey,
  initialUrl,
  onClearInitialUrl,
  onOpenNav,
  onSendSourcesToChat,
}: BrowserViewProps) {
  const t = TRANSLATIONS[language];
  const isRtl = language === 'ar';

  const [queryInput, setQueryInput] = useState('');
  const [loadingSearch, setLoadingSearch] = useState(false);
  const [loadingPage, setLoadingPage] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<SearchSource[]>([]);
  const [lastQuery, setLastQuery] = useState('');
  const [activePage, setActivePage] = useState<BrowsePageResult | null>(null);

  const openUrlReader = async (url: string) => {
    setErrorMsg(null);
    setLoadingPage(true);
    try {
      const page = await browseWebPage(url);
      setActivePage(page);
      setQueryInput(page.url);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t.browser.pageLoadError);
    } finally {
      setLoadingPage(false);
    }
  };

  useEffect(() => {
    if (initialUrl) {
      void openUrlReader(initialUrl);
      onClearInitialUrl();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = normalizeBrowseInput(queryInput);
    if (!parsed.value) return;

    setErrorMsg(null);

    if (parsed.mode === 'url') {
      await openUrlReader(parsed.value);
      return;
    }

    setActivePage(null);
    setLoadingSearch(true);
    setLastQuery(parsed.value);

    try {
      const data = await searchOnlineWeb({
        query: parsed.value,
        searchApiKey,
      });
      setResults(data.results);
    } catch (err: unknown) {
      setErrorMsg(err instanceof Error ? err.message : t.browser.pageLoadError);
      setResults([]);
    } finally {
      setLoadingSearch(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0 flex-1 canvas-atmosphere">
      {/* Top Bar */}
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
          <div className="min-w-0">
            <h1 className="font-display text-sm sm:text-base font-semibold text-[var(--ink-primary)] truncate">
              {t.browser.title}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-1.5 text-xs text-[var(--ink-secondary)] shrink-0">
          <GlobeBrowserIcon size={14} className="text-[var(--ink-muted)]" />
          <span className="hidden sm:inline">{t.browser.onlineNotice}</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-5">
        <div className="max-w-4xl mx-auto flex flex-col gap-5">
          <div>
            <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">{t.browser.subtitle}</p>

            {/* Address / Search Bar */}
            <form onSubmit={handleSubmit} className="mt-3 flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={queryInput}
                onChange={(e) => setQueryInput(e.target.value)}
                placeholder={t.browser.searchOrUrlPlaceholder}
                aria-label={t.browser.searchOrUrlPlaceholder}
                className="flex-1 h-11 px-4 rounded-xl bg-[var(--surface-panel)] border border-[var(--hairline-strong)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--ink-primary)]"
              />
              <button
                type="submit"
                disabled={!queryInput.trim() || loadingSearch || loadingPage}
                className="min-h-[44px] px-5 rounded-xl bg-[var(--accent-fill)] text-[var(--accent-ink)] text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-40 hover:opacity-90 transition-opacity shrink-0 whitespace-nowrap"
              >
                <span>{t.browser.go}</span>
                <SendArrowIcon size={15} rtl={isRtl} />
              </button>
            </form>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm text-red-700 dark:text-red-300"
            >
              <AlertIcon size={16} className="shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {(loadingSearch || loadingPage) && (
            <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-6 flex items-center gap-3 text-sm text-[var(--ink-secondary)]">
              <span className="inline-block w-4 h-4 rounded-full border-2 border-[var(--ink-muted)] border-t-[var(--ink-primary)] animate-spin" />
              <span>{loadingPage ? t.browser.loadingPage : t.browser.searching}</span>
            </div>
          )}

          {/* Page Reader View */}
          {!loadingPage && activePage && (
            <article className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-5 sm:p-6 shadow-xs flex flex-col gap-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--hairline)]">
                {results.length > 0 ? (
                  <button
                    type="button"
                    onClick={() => setActivePage(null)}
                    className="min-h-[40px] px-3 rounded-xl border border-[var(--hairline)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] flex items-center gap-1.5"
                  >
                    <BackArrowIcon size={14} rtl={isRtl} />
                    <span>{t.browser.backToResults}</span>
                  </button>
                ) : (
                  <span className="text-xs font-mono-tabular text-[var(--ink-muted)]">
                    {activePage.domain}
                  </span>
                )}

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      onSendSourcesToChat(activePage.title, [
                        {
                          title: activePage.title,
                          url: activePage.url,
                          domain: activePage.domain,
                          snippet: activePage.paragraphs.slice(0, 3).join(' '),
                          fetchedAt: activePage.fetchedAt,
                        },
                      ])
                    }
                    className="min-h-[40px] px-4 rounded-xl bg-[var(--accent-fill)] text-[var(--accent-ink)] text-xs font-medium hover:opacity-90 transition-opacity whitespace-nowrap"
                  >
                    {t.browser.askSolSonWithPage}
                  </button>

                  <a
                    href={activePage.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[40px] px-3.5 rounded-xl border border-[var(--hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] flex items-center gap-1.5"
                  >
                    <span>{t.browser.openExternal}</span>
                    <ExternalLinkIcon size={13} rtl={isRtl} />
                  </a>
                </div>
              </div>

              <div>
                <h2 className="font-display text-xl sm:text-2xl font-semibold text-[var(--ink-primary)] text-balance">
                  {activePage.title}
                </h2>
                <p className="mt-1 text-xs font-mono-tabular text-[var(--ink-muted)] break-all">
                  {activePage.url}
                </p>
              </div>

              <div className="space-y-3 text-sm sm:text-[15px] leading-relaxed text-[var(--ink-primary)]">
                {activePage.paragraphs.map((p, idx) => (
                  <p key={idx}>{p}</p>
                ))}
              </div>

              {activePage.links.length > 0 && (
                <div className="pt-4 border-t border-[var(--hairline)]">
                  <div className="flex flex-wrap gap-2">
                    {activePage.links.map((link, idx) => (
                      <button
                        key={`${link.url}-${idx}`}
                        type="button"
                        onClick={() => void openUrlReader(link.url)}
                        className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[var(--hairline)] bg-[var(--surface-recessed)]/60 hover:bg-[var(--surface-elevated)] text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] text-start transition-colors truncate max-w-[260px]"
                      >
                        {link.text}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </article>
          )}

          {/* Search Results List */}
          {!loadingSearch && !loadingPage && !activePage && lastQuery && (
            <section className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-[var(--ink-muted)] tabular-nums">
                  {lastQuery} ·{' '}
                  {new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-US').format(results.length)}{' '}
                  {t.browser.resultsCount}
                </p>
                {results.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSendSourcesToChat(lastQuery, results)}
                    className="min-h-[40px] px-4 rounded-xl bg-[var(--accent-fill)] text-[var(--accent-ink)] text-xs font-medium hover:opacity-90 transition-opacity"
                  >
                    {t.browser.askSolSonWithResults}
                  </button>
                )}
              </div>

              {results.length === 0 ? (
                <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-6 text-sm text-[var(--ink-secondary)]">
                  {t.browser.noResults}
                </div>
              ) : (
                <div className="divide-y divide-[var(--hairline)] rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] overflow-hidden">
                  {results.map((item, idx) => (
                    <div key={`${item.url}-${idx}`} className="p-4 sm:p-5 flex flex-col gap-2">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm sm:text-base font-semibold text-[var(--ink-primary)]">
                            {item.title}
                          </h3>
                          <p className="text-xs text-[var(--ink-muted)] truncate mt-0.5">
                            {item.domain}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={() => void openUrlReader(item.url)}
                            className="min-h-[36px] px-3 rounded-lg border border-[var(--hairline-strong)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
                          >
                            {t.browser.openReader}
                          </button>
                          <a
                            href={item.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${t.browser.openExternal}: ${item.title}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg border border-[var(--hairline)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]"
                          >
                            <ExternalLinkIcon size={14} rtl={isRtl} />
                          </a>
                        </div>
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--ink-secondary)] leading-relaxed">
                        {item.snippet}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* Initial Empty Browser State */}
          {!loadingSearch && !loadingPage && !activePage && !lastQuery && (
            <div className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-8 text-center flex flex-col items-center gap-3">
              <div className="w-12 h-12 rounded-2xl metallic-surface border border-[var(--hairline)] flex items-center justify-center text-[var(--ink-primary)]">
                <GlobeBrowserIcon size={22} />
              </div>
              <h2 className="font-display text-lg font-semibold text-[var(--ink-primary)]">
                {t.browser.emptyTitle}
              </h2>
              <p className="text-xs sm:text-sm text-[var(--ink-secondary)] max-w-md">
                {t.browser.emptyBody}
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
