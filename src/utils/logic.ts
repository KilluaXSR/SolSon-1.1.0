import {
  LOCAL_MODELS,
  type ChatMessage,
  type Conversation,
  type InferenceSettings,
  type Language,
  type MessageFeedback,
  type ModelId,
  type SearchSource,
  type UserMemory,
} from '../types/solson';

export interface ApiChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

/**
 * Generates sequential default conversation names:
 * "New chat 1", "New chat 2", "New chat 3", ...
 * (or Arabic equivalent when created in Arabic UI while keeping sequential index).
 */
export function formatSequentialChatTitle(sequenceNumber: number, language: Language): string {
  if (language === 'ar') {
    const formatted = new Intl.NumberFormat('ar-EG', { useGrouping: false }).format(sequenceNumber);
    return `محادثة جديدة ${formatted}`;
  }
  return `New chat ${sequenceNumber}`;
}

export function createNewConversation(sequenceNumber: number, language: Language, id?: string): Conversation {
  const now = new Date().toISOString();
  return {
    id: id ?? `conv_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    title: formatSequentialChatTitle(sequenceNumber, language),
    sequenceNumber,
    createdAt: now,
    updatedAt: now,
    messages: [],
  };
}

/**
 * Formats persistent user memory into an explicit, transparent system block.
 * Never silently mutates memory from conversation turns.
 */
export function buildMemorySystemSection(memory: UserMemory): string {
  const lines: string[] = [];
  if (memory.name.trim()) lines.push(`- User Name: ${memory.name.trim()}`);
  if (memory.selfDescription.trim()) lines.push(`- Self Description: ${memory.selfDescription.trim()}`);
  if (memory.interestingTopic.trim()) lines.push(`- Topics of Interest: ${memory.interestingTopic.trim()}`);
  if (memory.generalCharacteristic.trim()) {
    lines.push(`- General Characteristics: ${memory.generalCharacteristic.trim()}`);
  }
  for (const item of memory.additionalContext) {
    if (item.label.trim() && item.value.trim()) {
      lines.push(`- ${item.label.trim()}: ${item.value.trim()}`);
    }
  }

  if (lines.length === 0) return '';
  return `Persistent User Memory (locally stored on device):\n${lines.join('\n')}`;
}

/**
 * Formats live retrieved web sources clearly separated from generated explanations.
 */
export function buildWebSourcesContext(sources: SearchSource[]): string {
  if (!sources.length) return '';
  const items = sources
    .slice(0, 5)
    .map(
      (src, index) =>
        `[Source ${index + 1}] ${src.title}\nURL: ${src.url}\nExcerpt: ${src.snippet}`
    )
    .join('\n\n');

  return (
    `Retrieved Online Web Sources (do NOT invent citations outside these verified results; ` +
    `clearly distinguish facts drawn from these sources from your own explanation):\n\n${items}`
  );
}

/**
 * Constructs bounded, non-streaming chat completion messages tailored for
 * constrained RAM/context budgets (e.g. 2048-token window on 3.7 GB RAM devices).
 */
export function buildChatPayloadMessages(params: {
  history: ChatMessage[];
  memory: UserMemory;
  includeMemory: boolean;
  language: Language;
  modelId: ModelId;
  contextSize: number;
  webSources?: SearchSource[];
}): ApiChatMessage[] {
  const { history, memory, includeMemory, language, modelId, contextSize, webSources } = params;
  const spec = LOCAL_MODELS[modelId];
  const hasSources = Boolean(webSources && webSources.length > 0);

  const systemParts: string[] = [
    language === 'ar'
      ? `أنت SolSon (${spec.name}). أجب بالعربية بوضوح واختصار.`
      : `You are SolSon (${spec.name}). Reply clearly and concisely.`,
  ];

  if (includeMemory) {
    const memSection = buildMemorySystemSection(memory);
    if (memSection) {
      systemParts.push(memSection);
    }
  }

  if (hasSources && webSources) {
    systemParts.push(buildWebSourcesContext(webSources));
  }

  const systemMessage: ApiChatMessage = {
    role: 'system',
    content: systemParts.join('\n\n'),
  };

  // Only include completed user/assistant turns as temporary conversation context,
  // capped proportionally to the configured contextSize so RAM/KV-cache stays bounded.
  const completed = history.filter(
    (m) => m.status === 'complete' && m.content.trim().length > 0
  );

  // Rough conservative char budget tailored for compact local KV caches
  const charBudget = Math.max(600, Math.floor(contextSize * 1.4));
  const selectedTurns: ApiChatMessage[] = [];
  let accumulatedChars = 0;

  for (let i = completed.length - 1; i >= 0; i--) {
    const turn = completed[i];
    const len = turn.content.length;
    if (selectedTurns.length > 0 && accumulatedChars + len > charBudget) {
      break;
    }
    selectedTurns.unshift({
      role: turn.role,
      content: turn.content,
    });
    accumulatedChars += len;
  }

  return [systemMessage, ...selectedTurns];
}

/**
 * Clamps WASM thread count to avoid big.LITTLE core thrashing on constrained mobile CPUs.
 */
export function resolveSafeThreadCount(configuredThreads: number, hardwareConcurrency?: number): number {
  const requested = Math.max(1, Math.min(6, Math.round(configuredThreads || 4)));
  if (!hardwareConcurrency || hardwareConcurrency <= 0) {
    return Math.min(4, requested);
  }
  const safeCap = hardwareConcurrency >= 6 ? 4 : Math.max(1, hardwareConcurrency);
  return Math.max(1, Math.min(requested, safeCap));
}

/**
 * Applies a lightweight fast-response cap for brief greetings and quick turns
 * so both N1 and N2 stay responsive without wasting CPU/RAM on oversized output buffers.
 */
export function computeAdaptiveGenerationConfig(
  messages: ApiChatMessage[],
  settings: InferenceSettings
): {
  maxTokens: number;
  temperature: number;
  topK: number;
  topP: number;
  isLightweight: boolean;
} {
  const userMessages = messages.filter((m) => m.role === 'user');
  const lastUser = userMessages[userMessages.length - 1];
  const systemHasSources = messages.some(
    (m) => m.role === 'system' && m.content.includes('Retrieved Online Web Sources')
  );

  const isLightweight =
    Boolean(lastUser) &&
    !systemHasSources &&
    lastUser.content.trim().length <= 90 &&
    userMessages.length <= 2;

  if (isLightweight) {
    return {
      maxTokens: Math.min(settings.maxOutputTokens, 96),
      temperature: Math.min(settings.temperature, 0.5),
      topK: 20,
      topP: 0.85,
      isLightweight: true,
    };
  }

  return {
    maxTokens: settings.maxOutputTokens,
    temperature: settings.temperature,
    topK: 40,
    topP: 0.9,
    isLightweight: false,
  };
}

/**
 * Prepares state for retrying a failed assistant response WITHOUT duplicating the user's message.
 */
export function prepareRetryMessages(messages: ChatMessage[], failedAssistantId: string): {
  updatedMessages: ChatMessage[];
  userPromptText: string | null;
  shouldUseWebSearch: boolean;
} {
  const failedIndex = messages.findIndex((m) => m.id === failedAssistantId);
  if (failedIndex === -1) {
    return { updatedMessages: messages, userPromptText: null, shouldUseWebSearch: false };
  }

  // Find the preceding user message
  let userPromptText: string | null = null;
  for (let i = failedIndex - 1; i >= 0; i--) {
    if (messages[i].role === 'user') {
      userPromptText = messages[i].content;
      break;
    }
  }

  const target = messages[failedIndex];
  const updatedMessages = messages.map((m) =>
    m.id === failedAssistantId
      ? {
          ...m,
          status: 'pending' as const,
          errorCode: undefined,
          errorMessage: undefined,
        }
      : m
  );

  return {
    updatedMessages,
    userPromptText,
    shouldUseWebSearch: Boolean(target.usedWebSearch),
  };
}

/**
 * Prepares state for regenerating an existing assistant response in place.
 */
export function prepareRegenerateMessages(messages: ChatMessage[], assistantId: string): {
  updatedMessages: ChatMessage[];
  historyForPrompt: ChatMessage[];
  shouldUseWebSearch: boolean;
} {
  const idx = messages.findIndex((m) => m.id === assistantId && m.role === 'assistant');
  if (idx === -1) {
    return { updatedMessages: messages, historyForPrompt: [], shouldUseWebSearch: false };
  }

  const target = messages[idx];
  const historyForPrompt = messages.slice(0, idx);
  const updatedMessages = messages.map((m, i) =>
    i === idx
      ? {
          ...m,
          status: 'pending' as const,
          content: '',
          feedback: null,
          errorCode: undefined,
          errorMessage: undefined,
        }
      : m
  );

  return {
    updatedMessages,
    historyForPrompt,
    shouldUseWebSearch: Boolean(target.usedWebSearch),
  };
}

export function toggleMessageFeedback(
  current: MessageFeedback | undefined,
  next: 'like' | 'dislike'
): MessageFeedback {
  return current === next ? null : next;
}

/**
 * Validates and normalizes user-entered URLs for the built-in online Web Browser.
 */
export function normalizeBrowseInput(rawInput: string): {
  mode: 'url' | 'search';
  value: string;
} {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return { mode: 'search', value: '' };
  }

  const hasProtocol = /^https?:\/\//i.test(trimmed);
  const looksLikeDomain =
    !trimmed.includes(' ') &&
    /^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(:\d+)?(\/.*)?$/.test(trimmed);

  if (hasProtocol) {
    return { mode: 'url', value: trimmed };
  }
  if (looksLikeDomain) {
    return { mode: 'url', value: `https://${trimmed}` };
  }
  return { mode: 'search', value: trimmed };
}

/**
 * Generates an accurate single-model Termux llama-server launch command tuned for ~3.7 GB RAM.
 */
export function buildTermuxLaunchCommand(modelId: ModelId, settings: InferenceSettings): string {
  const model = LOCAL_MODELS[modelId];
  const portMatch = settings.llamaEndpoint.match(/:(\d+)/);
  const port = portMatch ? portMatch[1] : '8080';

  return [
    `./llama-server`,
    `-m ~/models/${model.filename}`,
    `--host 127.0.0.1`,
    `--port ${port}`,
    `-c ${settings.contextSize}`,
    `-b ${settings.batchSize}`,
    `-t ${settings.threads}`,
    `-np 1`,
    `--mlock`,
  ].join(' ');
}
