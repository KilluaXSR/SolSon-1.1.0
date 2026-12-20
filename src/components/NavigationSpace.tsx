import React, { useState } from 'react';
import {
  LOCAL_MODELS,
  type Conversation,
  type Language,
  type ModelId,
  type NavSection,
} from '../types/solson';
import { TRANSLATIONS, formatLocalizedDate } from '../i18n/translations';
import {
  CheckIcon,
  CloseIcon,
  CpuIcon,
  EditPenIcon,
  GlobeBrowserIcon,
  LibraryIcon,
  NewChatIcon,
  SettingsGearIcon,
  TrashIcon,
} from './Icons';

interface NavigationSpaceProps {
  isOpen: boolean;
  onClose: () => void;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  conversations: Conversation[];
  activeConversationId: string;
  onSelectConversation: (id: string) => void;
  onNewChat: () => void;
  onRenameConversation: (id: string, title: string) => void;
  onDeleteConversation: (id: string) => void;
  selectedModel: ModelId;
  language: Language;
}

export function NavigationSpace({
  isOpen,
  onClose,
  activeSection,
  onSelectSection,
  conversations,
  activeConversationId,
  onSelectConversation,
  onNewChat,
  onRenameConversation,
  onDeleteConversation,
  selectedModel,
  language,
}: NavigationSpaceProps) {
  const t = TRANSLATIONS[language];
  const isRtl = language === 'ar';
  const [filterQuery, setFilterQuery] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');

  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(filterQuery.trim().toLowerCase())
  );

  const modelSpec = LOCAL_MODELS[selectedModel];

  const startRename = (conv: Conversation) => {
    setEditingId(conv.id);
    setDraftTitle(conv.title);
  };

  const commitRename = (id: string) => {
    const trimmed = draftTitle.trim();
    if (trimmed) {
      onRenameConversation(id, trimmed);
    }
    setEditingId(null);
  };

  const navContent = (
    <aside
      aria-label={t.nav.mainBranch}
      className="flex flex-col h-full w-[280px] sm:w-[296px] bg-[var(--surface-panel)] border-e border-[var(--hairline)] select-none"
    >
      {/* Top Wordmark Zone: Intentionally no logo graphic per user request */}
      <div className="flex items-center justify-between px-5 h-14 border-b border-[var(--hairline)] shrink-0">
        <span className="font-display text-lg font-semibold tracking-tight text-[var(--ink-primary)] whitespace-nowrap">
          {t.appName}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t.nav.closeMenu}
          className="lg:hidden min-h-[44px] min-w-[44px] -me-2 flex items-center justify-center rounded-xl text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
        >
          <CloseIcon size={18} />
        </button>
      </div>

      {/* Main Navigation Branch */}
      <div className="px-3 pt-4 pb-3 border-b border-[var(--hairline)] shrink-0">
        <p className="px-2.5 pb-2 text-xs font-medium text-[var(--ink-muted)]">
          {t.nav.mainBranch}
        </p>

        <nav className="flex flex-col gap-1">
          <button
            type="button"
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full min-h-[44px] px-3 rounded-xl metallic-surface border border-[var(--hairline)] flex items-center gap-3 text-sm font-medium text-[var(--ink-primary)] hover:border-[var(--hairline-strong)] active:scale-[0.99] transition-all"
          >
            <NewChatIcon size={17} />
            <span className="truncate">{t.nav.newChat}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectSection('library');
              onClose();
            }}
            className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors ${
              activeSection === 'library'
                ? 'bg-[var(--accent-fill)] text-[var(--accent-ink)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <LibraryIcon size={17} />
            <span className="truncate">{t.nav.library}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectSection('browser');
              onClose();
            }}
            className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors ${
              activeSection === 'browser'
                ? 'bg-[var(--accent-fill)] text-[var(--accent-ink)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <GlobeBrowserIcon size={17} />
            <span className="truncate">{t.nav.webBrowser}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onSelectSection('settings');
              onClose();
            }}
            className={`w-full min-h-[44px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors ${
              activeSection === 'settings'
                ? 'bg-[var(--accent-fill)] text-[var(--accent-ink)]'
                : 'text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]'
            }`}
          >
            <SettingsGearIcon size={17} />
            <span className="truncate">{t.nav.settings}</span>
          </button>
        </nav>
      </div>

      {/* Conversation Branch */}
      <div className="flex-1 flex flex-col min-h-0 px-3 pt-3">
        <div className="px-2.5 pb-2 flex items-center justify-between">
          <p className="text-xs font-medium text-[var(--ink-muted)]">
            {t.nav.conversationsBranch}
          </p>
          <span className="text-xs font-mono-tabular text-[var(--ink-muted)]">
            {new Intl.NumberFormat(language === 'ar' ? 'ar-EG' : 'en-US').format(conversations.length)}
          </span>
        </div>

        {conversations.length > 3 && (
          <div className="px-1 pb-2">
            <input
              type="search"
              value={filterQuery}
              onChange={(e) => setFilterQuery(e.target.value)}
              placeholder={t.nav.searchChatsPlaceholder}
              aria-label={t.nav.searchChatsPlaceholder}
              className="w-full h-9 px-3 rounded-lg bg-[var(--surface-recessed)] border border-[var(--hairline)] text-xs text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--hairline-strong)]"
            />
          </div>
        )}

        <div className="flex-1 overflow-y-auto space-y-1 pb-3">
          {filteredConversations.length === 0 ? (
            <p className="px-2.5 py-4 text-xs text-[var(--ink-muted)]">
              {t.nav.noConversations}
            </p>
          ) : (
            filteredConversations.map((conv) => {
              const isSelected = activeSection === 'chat' && conv.id === activeConversationId;
              const isEditing = editingId === conv.id;

              return (
                <div
                  key={conv.id}
                  className={`group rounded-xl transition-colors ${
                    isSelected
                      ? 'bg-[var(--surface-elevated)] border border-[var(--hairline-strong)]'
                      : 'border border-transparent hover:bg-[var(--surface-elevated)]/60'
                  }`}
                >
                  {isEditing ? (
                    <div className="flex items-center gap-1 p-1.5">
                      <input
                        type="text"
                        value={draftTitle}
                        onChange={(e) => setDraftTitle(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitRename(conv.id);
                          if (e.key === 'Escape') setEditingId(null);
                        }}
                        aria-label={t.chat.renameTitlePrompt}
                        autoFocus
                        className="flex-1 min-w-0 h-8 px-2 rounded-lg bg-[var(--surface-panel)] border border-[var(--hairline-strong)] text-xs text-[var(--ink-primary)] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => commitRename(conv.id)}
                        aria-label={t.nav.saveName}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--ink-primary)] hover:bg-[var(--surface-recessed)]"
                      >
                        <CheckIcon size={14} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        aria-label={t.nav.cancel}
                        className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                      >
                        <CloseIcon size={14} />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center">
                      <button
                        type="button"
                        onClick={() => {
                          onSelectConversation(conv.id);
                          onSelectSection('chat');
                          onClose();
                        }}
                        className="flex-1 min-w-0 text-start px-3 py-2.5 min-h-[44px] flex flex-col justify-center"
                      >
                        <span className="text-sm font-medium text-[var(--ink-primary)] truncate">
                          {conv.title}
                        </span>
                        <span className="text-[11px] text-[var(--ink-muted)] tabular-nums truncate">
                          {formatLocalizedDate(conv.updatedAt, language)}
                        </span>
                      </button>

                      <div className="flex items-center pe-1 opacity-80 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                        <button
                          type="button"
                          onClick={() => startRename(conv)}
                          aria-label={`${t.nav.renameChat}: ${conv.title}`}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-recessed)]"
                        >
                          <EditPenIcon size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteConversation(conv.id)}
                          aria-label={`${t.nav.deleteChat}: ${conv.title}`}
                          className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-red-600 dark:hover:text-red-400 hover:bg-[var(--surface-recessed)]"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Bottom Active Model Summary (quiet unboxed text, interactive button to open model settings) */}
      <div className="px-4 py-3 border-t border-[var(--hairline)] shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelectSection('settings');
            onClose();
          }}
          className="w-full min-h-[44px] px-2.5 rounded-xl flex items-center justify-between text-start hover:bg-[var(--surface-elevated)] transition-colors"
        >
          <span className="flex items-center gap-2 min-w-0">
            <CpuIcon size={15} className="text-[var(--ink-muted)] shrink-0" />
            <span className="text-xs font-medium text-[var(--ink-primary)] truncate">
              {modelSpec.code} · {modelSpec.name}
            </span>
          </span>
          <span className="text-[11px] font-mono-tabular text-[var(--ink-muted)] shrink-0 ms-2">
            {modelSpec.quantization}
          </span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block h-full shrink-0">{navContent}</div>

      {/* Mobile & Tablet slide-out navigation space */}
      {isOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
          />
          <div
            className={`relative z-10 h-full max-w-[85vw] shadow-2xl transition-transform duration-200 ${
              isRtl ? 'ms-auto' : 'me-auto'
            }`}
          >
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
