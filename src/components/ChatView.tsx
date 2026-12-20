import React, { useEffect, useRef, useState } from 'react';
import {
  LOCAL_MODELS,
  type ChatMessage,
  type Conversation,
  type EngineRuntimeStatus,
  type InferenceSettings,
  type Language,
} from '../types/solson';
import { TRANSLATIONS, formatLocalizedDate } from '../i18n/translations';
import {
  AlertIcon,
  CheckIcon,
  CopyIcon,
  CpuIcon,
  EditPenIcon,
  GlobeBrowserIcon,
  MenuPanelIcon,
  MicIcon,
  RefreshIcon,
  SendArrowIcon,
  ThumbDownIcon,
  ThumbUpIcon,
} from './Icons';
import { MetallicOpening } from './MetallicOpening';

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

interface ChatViewProps {
  conversation: Conversation;
  settings: InferenceSettings;
  language: Language;
  isGenerating: boolean;
  isSearchingWeb: boolean;
  engineStatus: EngineRuntimeStatus;
  onOpenNav: () => void;
  onOpenModelSettings: () => void;
  onRenameConversation: (id: string, title: string) => void;
  onSendMessage: (text: string, useWebSearch: boolean) => void;
  onCancelGeneration: () => void;
  onRetryMessage: (assistantId: string) => void;
  onRegenerateMessage: (assistantId: string) => void;
  onFeedback: (messageId: string, feedback: 'like' | 'dislike') => void;
  onOpenSourceInBrowser: (url: string) => void;
}

export function ChatView({
  conversation,
  settings,
  language,
  isGenerating,
  isSearchingWeb,
  engineStatus,
  onOpenNav,
  onOpenModelSettings,
  onRenameConversation,
  onSendMessage,
  onCancelGeneration,
  onRetryMessage,
  onRegenerateMessage,
  onFeedback,
  onOpenSourceInBrowser,
}: ChatViewProps) {
  const t = TRANSLATIONS[language];
  const isRtl = language === 'ar';
  const modelSpec = LOCAL_MODELS[settings.selectedModel];

  const [inputText, setInputText] = useState('');
  const [useWebSearch, setUseWebSearch] = useState(settings.webSearchEnabledByDefault);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(conversation.title);
  const [isListening, setIsListening] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstance | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(
      (window as unknown as { SpeechRecognition?: unknown; webkitSpeechRecognition?: unknown })
        .SpeechRecognition ||
        (window as unknown as { webkitSpeechRecognition?: unknown }).webkitSpeechRecognition
    );

  useEffect(() => {
    setTitleDraft(conversation.title);
    setEditingTitle(false);
  }, [conversation.id, conversation.title]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [conversation.messages.length, isGenerating]);

  // Auto-grow textarea cleanly up to 140px
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
  }, [inputText]);

  const handleCopy = async (msg: ChatMessage) => {
    try {
      await navigator.clipboard.writeText(msg.content);
      setCopiedId(msg.id);
      setTimeout(() => setCopiedId((prev) => (prev === msg.id ? null : prev)), 1800);
    } catch {
      // Clipboard blocked in restricted contexts
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isGenerating) return;
    setInputText('');
    onSendMessage(trimmed, useWebSearch);
  };

  const handleVoiceToggle = () => {
    if (!speechSupported) return;
    if (isListening && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsListening(false);
      return;
    }

    const SpeechCtor =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecognitionInstance }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecognitionInstance })
        .webkitSpeechRecognition;

    if (!SpeechCtor) return;
    const rec = new SpeechCtor();
    rec.lang = language === 'ar' ? 'ar-SA' : 'en-US';
    rec.interimResults = false;
    rec.maxAlternatives = 1;

    rec.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) {
        setInputText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    rec.onerror = () => setIsListening(false);
    rec.onend = () => setIsListening(false);

    recognitionRef.current = rec;
    setIsListening(true);
    rec.start();
  };

  const commitTitleRename = () => {
    const trimmed = titleDraft.trim();
    if (trimmed) {
      onRenameConversation(conversation.id, trimmed);
    }
    setEditingTitle(false);
  };

  return (
    <div className="flex flex-col h-full min-h-0 flex-1 canvas-atmosphere">
      {/* Compact Top Bar (<= 56px height) */}
      <header className="h-14 px-3 sm:px-6 border-b border-[var(--hairline)] bg-[var(--surface-panel)]/85 backdrop-blur-md flex items-center justify-between gap-3 shrink-0 z-20">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <button
            type="button"
            onClick={onOpenNav}
            aria-label={t.nav.openMenu}
            className="lg:hidden min-h-[44px] min-w-[44px] -ms-1.5 flex items-center justify-center rounded-xl text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors shrink-0"
          >
            <MenuPanelIcon size={18} />
          </button>

          {editingTitle ? (
            <div className="flex items-center gap-1.5 flex-1 max-w-xs">
              <input
                type="text"
                value={titleDraft}
                onChange={(e) => setTitleDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') commitTitleRename();
                  if (e.key === 'Escape') {
                    setTitleDraft(conversation.title);
                    setEditingTitle(false);
                  }
                }}
                aria-label={t.chat.renameTitlePrompt}
                autoFocus
                className="w-full h-9 px-2.5 rounded-lg bg-[var(--surface-recessed)] border border-[var(--hairline-strong)] text-sm font-medium text-[var(--ink-primary)] focus:outline-none"
              />
              <button
                type="button"
                onClick={commitTitleRename}
                aria-label={t.nav.saveName}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]"
              >
                <CheckIcon size={15} />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5 min-w-0">
              <h2 className="font-display text-sm sm:text-base font-semibold text-[var(--ink-primary)] truncate">
                {conversation.title}
              </h2>
              <button
                type="button"
                onClick={() => setEditingTitle(true)}
                aria-label={t.nav.renameChat}
                className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors shrink-0"
              >
                <EditPenIcon size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Active Model Selector Trigger */}
        <button
          type="button"
          onClick={onOpenModelSettings}
          aria-label={`${t.chat.activeModelLabel}: ${modelSpec.code} ${modelSpec.name}`}
          className="min-h-[40px] px-3 rounded-xl border border-[var(--hairline)] bg-[var(--surface-elevated)]/70 hover:border-[var(--hairline-strong)] flex items-center gap-2 text-xs font-medium text-[var(--ink-primary)] whitespace-nowrap shrink-0 transition-colors"
        >
          <CpuIcon size={14} className="text-[var(--ink-muted)]" />
          <span>{modelSpec.code}</span>
          <span className="hidden sm:inline text-[var(--ink-secondary)]">· {modelSpec.name}</span>
          {settings.runtimeMode === 'embedded' && engineStatus.phase === 'loading' && (
            <span className="text-[11px] text-[var(--ink-muted)]">· {t.chat.modelLoadingShort}</span>
          )}
          {settings.runtimeMode === 'embedded' &&
            engineStatus.phase === 'ready' &&
            engineStatus.loadedModelId === settings.selectedModel && (
              <span className="text-[11px] text-[var(--ink-muted)]">· {t.chat.modelReadyShort}</span>
            )}
        </button>
      </header>

      {/* Scrollable Conversation Area */}
      <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-5">
        <div className="max-w-3xl mx-auto flex flex-col gap-5">
          {conversation.messages.length === 0 ? (
            <div className="min-h-[54vh] flex items-center justify-center">
              <MetallicOpening phrase={t.chat.openingPhrase} hint={t.chat.openingHint} />
            </div>
          ) : (
            conversation.messages.map((msg) => {
              const isUser = msg.role === 'user';
              const modelUsed = msg.modelId ? LOCAL_MODELS[msg.modelId] : modelSpec;

              if (isUser) {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl px-4 py-3 bg-[var(--accent-fill)] text-[var(--accent-ink)] shadow-xs">
                      <p className="text-sm sm:text-[15px] leading-relaxed whitespace-pre-wrap break-words">
                        {msg.content}
                      </p>
                      <div className="mt-1.5 flex items-center justify-end gap-2 text-[11px] opacity-70 tabular-nums">
                        {msg.usedWebSearch && (
                          <>
                            <span>{t.chat.webSearchOn}</span>
                            <span aria-hidden="true">·</span>
                          </>
                        )}
                        <span>{formatLocalizedDate(msg.createdAt, language)}</span>
                      </div>
                    </div>
                  </div>
                );
              }

              // Assistant message
              return (
                <div key={msg.id} className="flex justify-start">
                  <div className="w-full sm:max-w-[88%] rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-4 sm:p-5 shadow-xs">
                    {/* Retrieved Web Sources (clearly distinguished from generated text) */}
                    {msg.sources && msg.sources.length > 0 && (
                      <div className="mb-4 pb-3.5 border-b border-[var(--hairline)]">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink-primary)]">
                            <GlobeBrowserIcon size={14} />
                            {t.chat.sourcedContextTitle}
                          </span>
                          <span className="text-[11px] text-[var(--ink-muted)] font-mono-tabular">
                            {new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-US').format(
                              msg.sources.length
                            )}
                          </span>
                        </div>
                        <p className="text-[11px] text-[var(--ink-muted)] mb-2.5">
                          {t.chat.sourcedDisclaimer}
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {msg.sources.slice(0, 4).map((src, idx) => (
                            <button
                              key={`${src.url}-${idx}`}
                              type="button"
                              onClick={() => onOpenSourceInBrowser(src.url)}
                              className="text-start p-2.5 rounded-xl bg-[var(--surface-recessed)]/70 hover:bg-[var(--surface-elevated)] border border-[var(--hairline)] transition-colors flex flex-col gap-1"
                            >
                              <span className="text-xs font-medium text-[var(--ink-primary)] line-clamp-1">
                                {src.title}
                              </span>
                              <span className="text-[11px] text-[var(--ink-muted)] truncate">
                                {src.domain} · {t.chat.openInBrowser}
                              </span>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Pending Non-Streaming State */}
                    {msg.status === 'pending' && (
                      <div className="py-2 flex flex-col gap-2.5" aria-live="polite">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 text-xs font-medium text-[var(--ink-secondary)] min-w-0">
                            <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-[var(--ink-muted)] border-t-[var(--ink-primary)] animate-spin shrink-0" />
                            <span className="truncate">
                              {isSearchingWeb
                                ? t.chat.searchingWeb
                                : engineStatus.phase === 'loading'
                                ? t.chat.loadingModelRam
                                : engineStatus.phase === 'generating' &&
                                  (engineStatus.tokensGenerated ?? 0) > 0
                                ? `${t.chat.generatingTokens} · ${engineStatus.tokensGenerated} ${t.chat.tokensLabel}`
                                : engineStatus.phase === 'generating' &&
                                  typeof engineStatus.promptProgressPct === 'number' &&
                                  engineStatus.promptProgressPct > 0
                                ? `${t.chat.evaluatingPrompt} (${engineStatus.promptProgressPct}%)`
                                : t.chat.synthesizing}
                            </span>
                          </div>

                          <button
                            type="button"
                            onClick={onCancelGeneration}
                            className="min-h-[32px] px-2.5 rounded-lg border border-[var(--hairline-strong)] text-[11px] font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] shrink-0 transition-colors"
                          >
                            {t.chat.stopGeneration}
                          </button>
                        </div>
                        <div className="h-2 w-2/3 rounded-full bg-[var(--surface-elevated)] animate-pulse" />
                        <div className="h-2 w-1/2 rounded-full bg-[var(--surface-elevated)] animate-pulse" />
                      </div>
                    )}

                    {/* Failed / Stopped Request State */}
                    {msg.status === 'error' && (
                      <div className="flex flex-col gap-3" role="alert">
                        <div
                          className={`flex items-start gap-2.5 ${
                            msg.errorCode === 'REQUEST_CANCELLED'
                              ? 'text-[var(--ink-primary)]'
                              : 'text-red-600 dark:text-red-400'
                          }`}
                        >
                          <AlertIcon size={17} className="shrink-0 mt-0.5" />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold">
                              {msg.errorCode === 'REQUEST_CANCELLED'
                                ? t.chat.requestCancelled
                                : t.chat.requestFailed}
                            </p>
                            <p className="text-xs text-[var(--ink-secondary)] mt-1">
                              {msg.errorCode === 'REQUEST_CANCELLED'
                                ? t.chat.cancelledNote
                                : msg.errorCode === 'MODEL_NOT_INSTALLED'
                                ? `${modelUsed.code} (${modelUsed.name}) · ${t.chat.embeddedModelMissing}`
                                : msg.errorMessage || t.chat.offlineGuideTitle}
                            </p>
                            {msg.errorCode !== 'REQUEST_CANCELLED' && (
                              <p className="text-xs text-[var(--ink-muted)] mt-1">
                                {settings.runtimeMode === 'embedded'
                                  ? t.chat.embeddedGuideBody
                                  : t.chat.offlineGuideBody}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => onRetryMessage(msg.id)}
                            disabled={isGenerating}
                            className="min-h-[40px] px-4 rounded-xl bg-[var(--accent-fill)] text-[var(--accent-ink)] text-xs font-medium flex items-center gap-2 hover:opacity-90 disabled:opacity-50 transition-opacity"
                          >
                            <RefreshIcon size={14} />
                            <span>{t.chat.retry}</span>
                          </button>

                          {msg.errorCode !== 'REQUEST_CANCELLED' && (
                            <button
                              type="button"
                              onClick={onOpenModelSettings}
                              className="min-h-[40px] px-4 rounded-xl border border-[var(--hairline-strong)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
                            >
                              {t.chat.openSettings}
                            </button>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Completed Full Response */}
                    {msg.status === 'complete' && (
                      <>
                        <div className="text-sm sm:text-[15px] leading-relaxed text-[var(--ink-primary)] whitespace-pre-wrap break-words">
                          {msg.content}
                        </div>

                        {/* Metadata & Organized Message Actions */}
                        <div className="mt-4 pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)] tabular-nums">
                            <span>
                              {modelUsed.code} · {modelUsed.name}
                            </span>
                            {typeof msg.durationMs === 'number' && msg.durationMs > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-mono-tabular">
                                  {(msg.durationMs / 1000).toFixed(1)}s
                                </span>
                              </>
                            )}
                          </div>

                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => handleCopy(msg)}
                              aria-label={copiedId === msg.id ? t.chat.copied : t.chat.copy}
                              className="min-h-[36px] px-2.5 rounded-lg text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] flex items-center gap-1.5 transition-colors"
                            >
                              {copiedId === msg.id ? <CheckIcon size={14} /> : <CopyIcon size={14} />}
                              <span className="hidden sm:inline">
                                {copiedId === msg.id ? t.chat.copied : t.chat.copy}
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onRegenerateMessage(msg.id)}
                              disabled={isGenerating}
                              aria-label={t.chat.regenerate}
                              className="min-h-[36px] px-2.5 rounded-lg text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] flex items-center gap-1.5 disabled:opacity-40 transition-colors"
                            >
                              <RefreshIcon size={14} />
                              <span className="hidden sm:inline">{t.chat.regenerate}</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => onFeedback(msg.id, 'like')}
                              aria-label={t.chat.like}
                              aria-pressed={msg.feedback === 'like'}
                              className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors ${
                                msg.feedback === 'like'
                                  ? 'text-[var(--ink-primary)] bg-[var(--surface-elevated)]'
                                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]'
                              }`}
                            >
                              <ThumbUpIcon size={14} filled={msg.feedback === 'like'} />
                            </button>

                            <button
                              type="button"
                              onClick={() => onFeedback(msg.id, 'dislike')}
                              aria-label={t.chat.dislike}
                              aria-pressed={msg.feedback === 'dislike'}
                              className={`min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg transition-colors ${
                                msg.feedback === 'dislike'
                                  ? 'text-[var(--ink-primary)] bg-[var(--surface-elevated)]'
                                  : 'text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]'
                              }`}
                            >
                              <ThumbDownIcon size={14} filled={msg.feedback === 'dislike'} />
                            </button>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>
      </main>

      {/* Bottom Message Composer */}
      <footer className="px-3 sm:px-6 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-gradient-to-t from-[var(--surface-canvas)] via-[var(--surface-canvas)] to-transparent shrink-0">
        <form
          onSubmit={handleSubmit}
          className="max-w-3xl mx-auto rounded-2xl border border-[var(--hairline-strong)] bg-[var(--surface-panel)] shadow-sm focus-within:border-[var(--ink-muted)] transition-colors"
        >
          <div className="px-3.5 pt-3 pb-1">
            <textarea
              ref={textareaRef}
              rows={1}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  handleSubmit();
                }
              }}
              placeholder={t.chat.composerPlaceholder}
              aria-label={t.chat.composerPlaceholder}
              className="w-full resize-none bg-transparent text-sm sm:text-[15px] text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none leading-relaxed max-h-[140px]"
            />
          </div>

          <div className="px-2.5 pb-2.5 pt-1 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {/* Online Web Search Toggle */}
              <button
                type="button"
                onClick={() => setUseWebSearch((prev) => !prev)}
                aria-pressed={useWebSearch}
                className={`min-h-[40px] px-3 rounded-xl text-xs font-medium flex items-center gap-1.5 border transition-colors whitespace-nowrap shrink-0 ${
                  useWebSearch
                    ? 'bg-[var(--accent-fill)] text-[var(--accent-ink)] border-transparent'
                    : 'bg-transparent text-[var(--ink-secondary)] border-[var(--hairline)] hover:border-[var(--hairline-strong)]'
                }`}
              >
                <GlobeBrowserIcon size={14} />
                <span>{useWebSearch ? t.chat.webSearchOn : t.chat.webSearchOff}</span>
              </button>

              {/* Voice Input Action (enabled when browser SpeechRecognition API is supported) */}
              {speechSupported && (
                <button
                  type="button"
                  onClick={handleVoiceToggle}
                  aria-label={isListening ? t.chat.voiceListening : t.chat.voiceInput}
                  aria-pressed={isListening}
                  className={`min-h-[40px] min-w-[40px] px-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs font-medium border transition-colors ${
                    isListening
                      ? 'bg-[var(--accent-fill)] text-[var(--accent-ink)] border-transparent'
                      : 'text-[var(--ink-secondary)] border-[var(--hairline)] hover:border-[var(--hairline-strong)]'
                  }`}
                >
                  <MicIcon size={15} />
                  {isListening && <span className="hidden sm:inline">{t.chat.voiceListening}</span>}
                </button>
              )}
            </div>

            <button
              type="submit"
              disabled={!inputText.trim() || isGenerating}
              aria-label={t.chat.send}
              className="min-h-[44px] min-w-[44px] px-3.5 rounded-xl bg-[var(--accent-fill)] text-[var(--accent-ink)] flex items-center justify-center disabled:opacity-35 hover:opacity-90 active:scale-[0.98] transition-all shrink-0"
            >
              <SendArrowIcon size={18} rtl={isRtl} />
            </button>
          </div>
        </form>
      </footer>
    </div>
  );
}
