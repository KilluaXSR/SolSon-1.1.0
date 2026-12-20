export type ModelId = 'n1' | 'n2';

export interface LocalModelSpec {
  id: ModelId;
  code: 'N1' | 'N2';
  name: string;
  quantization: string;
  filename: string;
  openSourceUrl: string;
  openSourceRepo: string;
  exactBytes: number;
  approxRamMb: number;
  recommendedCtx: number;
  recommendedThreads: number;
  recommendedBatch: number;
}

export const LOCAL_MODELS: Record<ModelId, LocalModelSpec> = {
  n1: {
    id: 'n1',
    code: 'N1',
    name: 'Qwen3-0.6B',
    quantization: 'Q4_K_M',
    filename: 'qwen3.gguf',
    openSourceUrl: 'https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q4_K_M.gguf',
    openSourceRepo: 'unsloth/Qwen3-0.6B-GGUF',
    exactBytes: 396705472,
    approxRamMb: 620,
    recommendedCtx: 1024,
    recommendedThreads: 4,
    recommendedBatch: 256,
  },
  n2: {
    id: 'n2',
    code: 'N2',
    name: 'Qwen3-1.7B',
    quantization: 'Q4_K_M',
    filename: 'qwen3-1.7b.gguf',
    openSourceUrl: 'https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf',
    openSourceRepo: 'unsloth/Qwen3-1.7B-GGUF',
    exactBytes: 1107409472,
    approxRamMb: 1450,
    recommendedCtx: 1024,
    recommendedThreads: 4,
    recommendedBatch: 256,
  },
};

export interface InstalledModelState {
  modelId: ModelId;
  installed: boolean;
  loadedInRam: boolean;
  sizeBytes: number;
}

export type EnginePhase = 'idle' | 'loading' | 'ready' | 'generating';

export interface EngineRuntimeStatus {
  phase: EnginePhase;
  loadedModelId: ModelId | null;
  progressLabel?: string;
  tokensGenerated?: number;
  promptProgressPct?: number;
}

export type ThemeMode = 'auto' | 'light' | 'dark';
export type Language = 'en' | 'ar';
export type NavSection = 'chat' | 'library' | 'browser' | 'settings';

export interface SearchSource {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  fetchedAt: string;
}

export type MessageStatus = 'complete' | 'pending' | 'error';
export type MessageFeedback = 'like' | 'dislike' | null;

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  status: MessageStatus;
  modelId?: ModelId;
  feedback?: MessageFeedback;
  sources?: SearchSource[];
  usedWebSearch?: boolean;
  errorCode?: string;
  errorMessage?: string;
  durationMs?: number;
}

export interface Conversation {
  id: string;
  title: string;
  sequenceNumber: number;
  createdAt: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface MemoryItem {
  id: string;
  label: string;
  value: string;
  updatedAt: string;
}

export interface UserMemory {
  name: string;
  selfDescription: string;
  interestingTopic: string;
  generalCharacteristic: string;
  additionalContext: MemoryItem[];
}

export type EngineRuntimeMode = 'embedded' | 'external';

export interface InferenceSettings {
  settingsVersion?: number;
  selectedModel: ModelId;
  runtimeMode: EngineRuntimeMode;
  llamaEndpoint: string;
  threads: number;
  contextSize: number;
  batchSize: number;
  maxOutputTokens: number;
  temperature: number;
  webSearchEnabledByDefault: boolean;
  searchApiKey: string;
  includeMemoryInContext: boolean;
}

export interface AppPreferences {
  theme: ThemeMode;
  language: Language;
  nextChatSequence: number;
}

export type MediaKind = 'image' | 'video';

export interface LibraryItem {
  id: string;
  title: string;
  kind: MediaKind;
  mimeType: string;
  sizeBytes: number;
  createdAt: string;
  sourceLabel: string;
  width?: number;
  height?: number;
}

export interface LlamaHealthResult {
  reachable: boolean;
  endpoint: string;
  statusText: string;
  detectedModel: string | null;
  errorCode?: string;
  latencyMs?: number;
}

export interface BrowsePageResult {
  url: string;
  title: string;
  domain: string;
  excerpt: string;
  paragraphs: string[];
  links: Array<{ text: string; url: string }>;
  fetchedAt: string;
}
