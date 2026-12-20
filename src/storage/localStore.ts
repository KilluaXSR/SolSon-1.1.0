import type {
  AppPreferences,
  Conversation,
  InferenceSettings,
  LibraryItem,
  UserMemory,
} from '../types/solson';

const KEYS = {
  conversations: 'solson.conversations.v1',
  memory: 'solson.memory.v1',
  settings: 'solson.settings.v1',
  preferences: 'solson.preferences.v1',
  libraryMeta: 'solson.library.meta.v1',
};

export const DEFAULT_MEMORY: UserMemory = {
  name: '',
  selfDescription: '',
  interestingTopic: '',
  generalCharacteristic: '',
  additionalContext: [],
};

export const CURRENT_SETTINGS_VERSION = 2;

export const DEFAULT_SETTINGS: InferenceSettings = {
  settingsVersion: CURRENT_SETTINGS_VERSION,
  selectedModel: 'n1',
  runtimeMode: 'embedded',
  llamaEndpoint: 'http://127.0.0.1:8080',
  threads: 4,
  contextSize: 1024,
  batchSize: 256,
  maxOutputTokens: 256,
  temperature: 0.6,
  webSearchEnabledByDefault: false,
  searchApiKey: '',
  includeMemoryInContext: true,
};

export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: 'auto',
  language: 'en',
  nextChatSequence: 1,
};

function safeReadJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...JSON.parse(raw) };
  } catch {
    return fallback;
  }
}

export function loadConversations(): Conversation[] {
  try {
    const raw = window.localStorage.getItem(KEYS.conversations);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((c): c is Conversation => Boolean(c && typeof c.id === 'string'))
      .map((c, idx) => ({
        ...c,
        title: typeof c.title === 'string' && c.title ? c.title : `New chat ${idx + 1}`,
        sequenceNumber: typeof c.sequenceNumber === 'number' ? c.sequenceNumber : idx + 1,
        messages: Array.isArray(c.messages) ? c.messages : [],
      }));
  } catch {
    return [];
  }
}

export function saveConversations(conversations: Conversation[]): void {
  try {
    window.localStorage.setItem(KEYS.conversations, JSON.stringify(conversations));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadMemory(): UserMemory {
  return safeReadJson<UserMemory>(KEYS.memory, DEFAULT_MEMORY);
}

export function saveMemory(memory: UserMemory): void {
  try {
    window.localStorage.setItem(KEYS.memory, JSON.stringify(memory));
  } catch {
    // Ignore quota errors
  }
}

export function loadSettings(): InferenceSettings {
  try {
    const raw = window.localStorage.getItem(KEYS.settings);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<InferenceSettings>;
    const merged: InferenceSettings = { ...DEFAULT_SETTINGS, ...parsed };
    if ((parsed.settingsVersion ?? 1) < CURRENT_SETTINGS_VERSION) {
      const migrated: InferenceSettings = {
        ...merged,
        settingsVersion: CURRENT_SETTINGS_VERSION,
        contextSize: parsed.contextSize === 2048 ? 1024 : merged.contextSize,
        batchSize: parsed.batchSize === 128 ? 256 : merged.batchSize,
        maxOutputTokens: parsed.maxOutputTokens === 512 ? 256 : merged.maxOutputTokens,
      };
      saveSettings(migrated);
      return migrated;
    }
    return merged;
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: InferenceSettings): void {
  try {
    window.localStorage.setItem(KEYS.settings, JSON.stringify(settings));
  } catch {
    // Ignore quota errors
  }
}

export function loadPreferences(): AppPreferences {
  return safeReadJson<AppPreferences>(KEYS.preferences, DEFAULT_PREFERENCES);
}

export function savePreferences(preferences: AppPreferences): void {
  try {
    window.localStorage.setItem(KEYS.preferences, JSON.stringify(preferences));
  } catch {
    // Ignore quota errors
  }
}

export function loadLibraryMeta(): LibraryItem[] {
  try {
    const raw = window.localStorage.getItem(KEYS.libraryMeta);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLibraryMeta(items: LibraryItem[]): void {
  try {
    window.localStorage.setItem(KEYS.libraryMeta, JSON.stringify(items));
  } catch {
    // Ignore quota errors
  }
}

// IndexedDB storage for media binary blobs so large images/videos are never stored in localStorage or RAM unnecessarily
const IDB_NAME = 'solson_media_db';
const IDB_STORE = 'media_blobs';

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = window.indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveMediaBlob(id: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(blob, id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function getMediaBlob(id: string): Promise<Blob | null> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readonly');
    const req = tx.objectStore(IDB_STORE).get(id);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as Blob) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error);
    };
  });
}

export async function deleteMediaBlob(id: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error);
    };
  });
}

export async function clearAllLocalDeviceData(): Promise<void> {
  Object.values(KEYS).forEach((k) => window.localStorage.removeItem(k));
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore IDB clear issues
  }
}
