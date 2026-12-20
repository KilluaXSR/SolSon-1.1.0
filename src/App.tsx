import React, { useEffect, useRef, useState } from 'react';
import type {
  AppPreferences,
  ChatMessage,
  Conversation,
  EngineRuntimeStatus,
  InferenceSettings,
  Language,
  LibraryItem,
  NavSection,
  SearchSource,
  ThemeMode,
  UserMemory,
} from './types/solson';
import {
  DEFAULT_MEMORY,
  DEFAULT_PREFERENCES,
  DEFAULT_SETTINGS,
  clearAllLocalDeviceData,
  deleteMediaBlob,
  loadConversations,
  loadLibraryMeta,
  loadMemory,
  loadPreferences,
  loadSettings,
  saveConversations,
  saveLibraryMeta,
  saveMediaBlob,
  saveMemory,
  savePreferences,
  saveSettings,
} from './storage/localStore';
import {
  buildChatPayloadMessages,
  createNewConversation,
  prepareRegenerateMessages,
  prepareRetryMessages,
  toggleMessageFeedback,
} from './utils/logic';
import { LlamaRequestError, requestLlamaCompletion, searchOnlineWeb } from './services/api';
import {
  getEmbeddedEngineStatus,
  preloadInstalledModel,
  subscribeEmbeddedEngineState,
} from './services/embeddedEngine';
import { NavigationSpace } from './components/NavigationSpace';
import { ChatView } from './components/ChatView';
import { BrowserView } from './components/BrowserView';
import { LibraryView } from './components/LibraryView';
import { SettingsView, type SettingsTab } from './components/SettingsView';

function resolveInitialConversations(lang: Language, nextSeq: number): {
  conversations: Conversation[];
  nextSequence: number;
} {
  const saved = loadConversations();
  if (saved.length > 0) {
    const maxSeq = saved.reduce((acc, c) => Math.max(acc, c.sequenceNumber || 1), 0);
    return {
      conversations: saved,
      nextSequence: Math.max(nextSeq, maxSeq + 1),
    };
  }
  const initial = createNewConversation(1, lang);
  return {
    conversations: [initial],
    nextSequence: 2,
  };
}

export default function App() {
  const [preferences, setPreferences] = useState<AppPreferences>(() => loadPreferences());
  const [settings, setSettings] = useState<InferenceSettings>(() => loadSettings());
  const [memory, setMemory] = useState<UserMemory>(() => loadMemory());
  const [libraryItems, setLibraryItems] = useState<LibraryItem[]>(() => loadLibraryMeta());

  const [conversations, setConversations] = useState<Conversation[]>(() => {
    const prefs = loadPreferences();
    return resolveInitialConversations(prefs.language, prefs.nextChatSequence).conversations;
  });

  const [activeConversationId, setActiveConversationId] = useState<string>(() => {
    const prefs = loadPreferences();
    return resolveInitialConversations(prefs.language, prefs.nextChatSequence).conversations[0].id;
  });

  const [activeSection, setActiveSection] = useState<NavSection>('chat');
  const [settingsInitialTab, setSettingsInitialTab] = useState<SettingsTab>('models');
  const [navOpen, setNavOpen] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isSearchingWeb, setIsSearchingWeb] = useState(false);
  const [engineStatus, setEngineStatus] = useState<EngineRuntimeStatus>(() =>
    getEmbeddedEngineStatus()
  );
  const [browserInitialUrl, setBrowserInitialUrl] = useState<string | null>(null);
  const activeAbortRef = useRef<AbortController | null>(null);

  // Subscribe to embedded llama.cpp runtime status (loading / ready / token count)
  useEffect(() => {
    return subscribeEmbeddedEngineState(setEngineStatus);
  }, []);

  // Quietly preload the selected installed model into RAM before the user taps Send
  useEffect(() => {
    if (settings.runtimeMode !== 'embedded' || isGenerating) return;
    void preloadInstalledModel(settings.selectedModel, settings);
  }, [
    settings.selectedModel,
    settings.runtimeMode,
    settings.contextSize,
    settings.batchSize,
    settings.threads,
    isGenerating,
  ]);

  // Ensure initial nextChatSequence is consistent on first launch
  useEffect(() => {
    const maxSeq = conversations.reduce((acc, c) => Math.max(acc, c.sequenceNumber || 1), 0);
    if (preferences.nextChatSequence <= maxSeq) {
      setPreferences((prev) => ({ ...prev, nextChatSequence: maxSeq + 1 }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist local state synchronously on change
  useEffect(() => {
    saveConversations(conversations);
  }, [conversations]);

  useEffect(() => {
    saveMemory(memory);
  }, [memory]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    savePreferences(preferences);
  }, [preferences]);

  useEffect(() => {
    saveLibraryMeta(libraryItems);
  }, [libraryItems]);

  // Apply Theme (Light / Dark / Automatic)
  useEffect(() => {
    const root = document.documentElement;
    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');

    const applyTheme = () => {
      const shouldBeDark =
        preferences.theme === 'dark' || (preferences.theme === 'auto' && mediaQuery.matches);
      root.classList.toggle('dark', shouldBeDark);
    };

    applyTheme();
    if (preferences.theme === 'auto') {
      mediaQuery.addEventListener('change', applyTheme);
      return () => mediaQuery.removeEventListener('change', applyTheme);
    }
    return undefined;
  }, [preferences.theme]);

  // Apply Language & genuine RTL/LTR direction across the entire document
  useEffect(() => {
    const root = document.documentElement;
    root.lang = preferences.language;
    root.dir = preferences.language === 'ar' ? 'rtl' : 'ltr';
  }, [preferences.language]);

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) || conversations[0];

  const handleNewChat = () => {
    const seq = preferences.nextChatSequence;
    const fresh = createNewConversation(seq, preferences.language);
    setConversations((prev) => [fresh, ...prev]);
    setActiveConversationId(fresh.id);
    setPreferences((prev) => ({ ...prev, nextChatSequence: seq + 1 }));
    setActiveSection('chat');
  };

  const handleRenameConversation = (id: string, title: string) => {
    setConversations((prev) =>
      prev.map((c) => (c.id === id ? { ...c, title, updatedAt: new Date().toISOString() } : c))
    );
  };

  const handleDeleteConversation = (id: string) => {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const seq = preferences.nextChatSequence;
        const fresh = createNewConversation(seq, preferences.language);
        setPreferences((p) => ({ ...p, nextChatSequence: seq + 1 }));
        setActiveConversationId(fresh.id);
        return [fresh];
      }
      if (id === activeConversationId) {
        setActiveConversationId(remaining[0].id);
      }
      return remaining;
    });
  };

  const executeCompletion = async (params: {
    conversationId: string;
    assistantId: string;
    historyBeforeAssistant: ChatMessage[];
    userPrompt: string;
    useWebSearch: boolean;
    preloadedSources?: SearchSource[];
  }) => {
    const {
      conversationId,
      assistantId,
      historyBeforeAssistant,
      userPrompt,
      useWebSearch,
      preloadedSources,
    } = params;

    const controller = new AbortController();
    activeAbortRef.current = controller;
    setIsGenerating(true);
    let retrievedSources: SearchSource[] | undefined = preloadedSources;

    try {
      if (useWebSearch && !retrievedSources) {
        setIsSearchingWeb(true);
        try {
          const searchRes = await searchOnlineWeb({
            query: userPrompt,
            searchApiKey: settings.searchApiKey,
          });
          if (searchRes.results.length > 0) {
            retrievedSources = searchRes.results;
          }
        } catch {
          // Proceed with local model even if search provider failed, without faking sources
        } finally {
          setIsSearchingWeb(false);
        }
      }

      if (controller.signal.aborted) {
        throw new LlamaRequestError('REQUEST_CANCELLED', 'Cancelled by user.');
      }

      const payloadMessages = buildChatPayloadMessages({
        history: historyBeforeAssistant,
        memory,
        includeMemory: settings.includeMemoryInContext,
        language: preferences.language,
        modelId: settings.selectedModel,
        contextSize: settings.contextSize,
        webSources: retrievedSources,
      });

      const response = await requestLlamaCompletion({
        settings,
        messages: payloadMessages,
        signal: controller.signal,
      });

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            updatedAt: new Date().toISOString(),
            messages: conv.messages.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    status: 'complete',
                    content: response.content,
                    sources: retrievedSources,
                    durationMs: response.durationMs,
                    modelId: settings.selectedModel,
                    errorCode: undefined,
                    errorMessage: undefined,
                  }
                : m
            ),
          };
        })
      );
    } catch (err: unknown) {
      const errorCode = err instanceof LlamaRequestError ? err.code : 'REQUEST_FAILED';
      const errorMessage = err instanceof Error ? err.message : 'Local model request failed.';

      setConversations((prev) =>
        prev.map((conv) => {
          if (conv.id !== conversationId) return conv;
          return {
            ...conv,
            updatedAt: new Date().toISOString(),
            messages: conv.messages.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    status: 'error',
                    sources: retrievedSources,
                    errorCode,
                    errorMessage,
                    modelId: settings.selectedModel,
                  }
                : m
            ),
          };
        })
      );
    } finally {
      if (activeAbortRef.current === controller) {
        activeAbortRef.current = null;
      }
      setIsSearchingWeb(false);
      setIsGenerating(false);
    }
  };

  const handleCancelGeneration = () => {
    activeAbortRef.current?.abort();
  };

  const handleSendMessage = (text: string, useWebSearch: boolean) => {
    if (!activeConversation || isGenerating) return;
    const now = new Date().toISOString();

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: now,
      status: 'complete',
      usedWebSearch: useWebSearch,
    };

    const assistantMsg: ChatMessage = {
      id: `msg_a_${Date.now() + 1}`,
      role: 'assistant',
      content: '',
      createdAt: now,
      status: 'pending',
      modelId: settings.selectedModel,
      usedWebSearch: useWebSearch,
      feedback: null,
    };

    const updatedHistory = [...activeConversation.messages, userMsg];

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              updatedAt: now,
              messages: [...c.messages, userMsg, assistantMsg],
            }
          : c
      )
    );

    void executeCompletion({
      conversationId: activeConversation.id,
      assistantId: assistantMsg.id,
      historyBeforeAssistant: updatedHistory,
      userPrompt: text,
      useWebSearch,
    });
  };

  const handleRetryMessage = (assistantId: string) => {
    if (!activeConversation || isGenerating) return;
    const { updatedMessages, userPromptText, shouldUseWebSearch } = prepareRetryMessages(
      activeConversation.messages,
      assistantId
    );
    if (!userPromptText) return;

    const failedIdx = activeConversation.messages.findIndex((m) => m.id === assistantId);
    const historyBefore = failedIdx > -1 ? activeConversation.messages.slice(0, failedIdx) : [];

    setConversations((prev) =>
      prev.map((c) => (c.id === activeConversation.id ? { ...c, messages: updatedMessages } : c))
    );

    void executeCompletion({
      conversationId: activeConversation.id,
      assistantId,
      historyBeforeAssistant: historyBefore,
      userPrompt: userPromptText,
      useWebSearch: shouldUseWebSearch,
    });
  };

  const handleRegenerateMessage = (assistantId: string) => {
    if (!activeConversation || isGenerating) return;
    const { updatedMessages, historyForPrompt, shouldUseWebSearch } = prepareRegenerateMessages(
      activeConversation.messages,
      assistantId
    );
    const lastUser = [...historyForPrompt].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;

    setConversations((prev) =>
      prev.map((c) => (c.id === activeConversation.id ? { ...c, messages: updatedMessages } : c))
    );

    void executeCompletion({
      conversationId: activeConversation.id,
      assistantId,
      historyBeforeAssistant: historyForPrompt,
      userPrompt: lastUser.content,
      useWebSearch: shouldUseWebSearch,
    });
  };

  const handleFeedback = (messageId: string, feedback: 'like' | 'dislike') => {
    if (!activeConversation) return;
    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: c.messages.map((m) =>
                m.id === messageId ? { ...m, feedback: toggleMessageFeedback(m.feedback, feedback) } : m
              ),
            }
          : c
      )
    );
  };

  const handleOpenSourceInBrowser = (url: string) => {
    setBrowserInitialUrl(url);
    setActiveSection('browser');
  };

  const handleSendSourcesToChat = (topicTitle: string, sources: SearchSource[]) => {
    const seq = preferences.nextChatSequence;
    const fresh = createNewConversation(seq, preferences.language);
    const now = new Date().toISOString();

    const promptText =
      preferences.language === 'ar'
        ? `لخّص واشرح هذه المصادر حول: ${topicTitle}`
        : `Summarize and explain these retrieved web sources about: ${topicTitle}`;

    const userMsg: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: promptText,
      createdAt: now,
      status: 'complete',
      usedWebSearch: true,
    };

    const assistantMsg: ChatMessage = {
      id: `msg_a_${Date.now() + 1}`,
      role: 'assistant',
      content: '',
      createdAt: now,
      status: 'pending',
      modelId: settings.selectedModel,
      usedWebSearch: true,
      sources,
      feedback: null,
    };

    const seededConversation: Conversation = {
      ...fresh,
      messages: [userMsg, assistantMsg],
    };

    setConversations((prev) => [seededConversation, ...prev]);
    setActiveConversationId(seededConversation.id);
    setPreferences((prev) => ({ ...prev, nextChatSequence: seq + 1 }));
    setActiveSection('chat');

    void executeCompletion({
      conversationId: seededConversation.id,
      assistantId: assistantMsg.id,
      historyBeforeAssistant: [userMsg],
      userPrompt: promptText,
      useWebSearch: true,
      preloadedSources: sources,
    });
  };

  const handleImportMedia = async (files: FileList) => {
    const newEntries: LibraryItem[] = [];
    for (const file of Array.from(files)) {
      const isVideo = file.type.startsWith('video/');
      const isImage = file.type.startsWith('image/');
      if (!isVideo && !isImage) continue;

      const id = `media_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      await saveMediaBlob(id, file);
      newEntries.push({
        id,
        title: file.name,
        kind: isVideo ? 'video' : 'image',
        mimeType: file.type,
        sizeBytes: file.size,
        createdAt: new Date().toISOString(),
        sourceLabel: preferences.language === 'ar' ? 'استيراد محلي' : 'Local Import',
      });
    }
    if (newEntries.length > 0) {
      setLibraryItems((prev) => [...newEntries, ...prev]);
    }
  };

  const handleDeleteMedia = (id: string) => {
    setLibraryItems((prev) => prev.filter((item) => item.id !== id));
    void deleteMediaBlob(id);
  };

  const handleDeleteAllData = async () => {
    await clearAllLocalDeviceData();
    const fresh = createNewConversation(1, preferences.language);
    setMemory(DEFAULT_MEMORY);
    setSettings(DEFAULT_SETTINGS);
    setPreferences({ ...DEFAULT_PREFERENCES, language: preferences.language, theme: preferences.theme, nextChatSequence: 2 });
    setLibraryItems([]);
    setConversations([fresh]);
    setActiveConversationId(fresh.id);
  };

  return (
    <div className="h-[100dvh] w-full flex overflow-hidden bg-[var(--surface-canvas)] text-[var(--ink-primary)]">
      <NavigationSpace
        isOpen={navOpen}
        onClose={() => setNavOpen(false)}
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        conversations={conversations}
        activeConversationId={activeConversation.id}
        onSelectConversation={setActiveConversationId}
        onNewChat={handleNewChat}
        onRenameConversation={handleRenameConversation}
        onDeleteConversation={handleDeleteConversation}
        selectedModel={settings.selectedModel}
        language={preferences.language}
      />

      <div className="flex-1 min-w-0 h-full flex flex-col">
        {activeSection === 'chat' && activeConversation && (
          <ChatView
            conversation={activeConversation}
            settings={settings}
            language={preferences.language}
            isGenerating={isGenerating}
            isSearchingWeb={isSearchingWeb}
            engineStatus={engineStatus}
            onOpenNav={() => setNavOpen(true)}
            onOpenModelSettings={() => {
              setSettingsInitialTab('models');
              setActiveSection('settings');
            }}
            onRenameConversation={handleRenameConversation}
            onSendMessage={handleSendMessage}
            onCancelGeneration={handleCancelGeneration}
            onRetryMessage={handleRetryMessage}
            onRegenerateMessage={handleRegenerateMessage}
            onFeedback={handleFeedback}
            onOpenSourceInBrowser={handleOpenSourceInBrowser}
          />
        )}

        {activeSection === 'browser' && (
          <BrowserView
            language={preferences.language}
            searchApiKey={settings.searchApiKey}
            initialUrl={browserInitialUrl}
            onClearInitialUrl={() => setBrowserInitialUrl(null)}
            onOpenNav={() => setNavOpen(true)}
            onSendSourcesToChat={handleSendSourcesToChat}
          />
        )}

        {activeSection === 'library' && (
          <LibraryView
            items={libraryItems}
            language={preferences.language}
            onOpenNav={() => setNavOpen(true)}
            onImportFiles={(files) => void handleImportMedia(files)}
            onDeleteItem={handleDeleteMedia}
          />
        )}

        {activeSection === 'settings' && (
          <SettingsView
            initialTab={settingsInitialTab}
            settings={settings}
            memory={memory}
            theme={preferences.theme}
            language={preferences.language}
            engineStatus={engineStatus}
            isGenerating={isGenerating}
            onOpenNav={() => setNavOpen(true)}
            onUpdateSettings={(patch) => setSettings((prev) => ({ ...prev, ...patch }))}
            onUpdateMemory={setMemory}
            onChangeTheme={(theme: ThemeMode) => setPreferences((prev) => ({ ...prev, theme }))}
            onChangeLanguage={(language: Language) =>
              setPreferences((prev) => ({ ...prev, language }))
            }
            onDeleteAllData={handleDeleteAllData}
          />
        )}
      </div>
    </div>
  );
}
