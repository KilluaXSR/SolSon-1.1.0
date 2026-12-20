import { Wllama, isValidGgufFile } from '@wllama/wllama';
import {
  LOCAL_MODELS,
  type EngineRuntimeStatus,
  type InferenceSettings,
  type InstalledModelState,
  type ModelId,
} from '../types/solson';
import {
  computeAdaptiveGenerationConfig,
  resolveSafeThreadCount,
  type ApiChatMessage,
} from '../utils/logic';

const EMBEDDED_WASM_ASSETS = {
  default: '/wllama/wllama.wasm',
};

let wllamaSingleton: Wllama | null = null;
let loadedModelId: ModelId | null = null;
let loadedCtx: number | null = null;
let loadedBatch: number | null = null;
let loadedThreads: number | null = null;
let activeLoadPromise: Promise<void> | null = null;

let runtimeState: EngineRuntimeStatus = {
  phase: 'idle',
  loadedModelId: null,
};

const stateListeners = new Set<(status: EngineRuntimeStatus) => void>();

function emitRuntimeState(next: EngineRuntimeStatus): void {
  runtimeState = next;
  for (const listener of stateListeners) {
    listener(next);
  }
}

export function getEmbeddedEngineStatus(): EngineRuntimeStatus {
  return runtimeState;
}

export function subscribeEmbeddedEngineState(
  listener: (status: EngineRuntimeStatus) => void
): () => void {
  stateListeners.add(listener);
  listener(runtimeState);
  return () => {
    stateListeners.delete(listener);
  };
}

export function isMultiThreadActive(): boolean {
  return typeof SharedArrayBuffer !== 'undefined' && Boolean(globalThis.crossOriginIsolated);
}

function getWllamaInstance(): Wllama {
  if (!wllamaSingleton) {
    wllamaSingleton = new Wllama(EMBEDDED_WASM_ASSETS, {
      allowOffline: true,
      suppressNativeLog: true,
    });
    // Enforce strictly local WASM binary without CDN fallback
    wllamaSingleton.setCompat(null);
  }
  return wllamaSingleton;
}

const WASM_EXCEPTIONS_PROBE = new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, 1, 4, 1, 96, 0, 0, 3, 2, 1, 0, 10, 8, 1, 6, 0, 6, 64, 25, 11, 11,
]);
const WASM_SIMD_PROBE = new Uint8Array([
  0, 97, 115, 109, 1, 0, 0, 0, 1, 5, 1, 96, 0, 1, 123, 3, 2, 1, 0, 10, 10, 1, 8, 0, 65, 0, 253, 15,
  253, 98, 11,
]);

/**
 * Verifies the embedded llama.cpp WebAssembly engine and local OPFS storage are operational offline.
 */
export async function verifyEmbeddedEngine(): Promise<{
  ok: boolean;
  libllamaVersion: string;
  detail: string;
}> {
  const version = Wllama.getLibllamaVersion();
  try {
    if (!WebAssembly.validate(WASM_EXCEPTIONS_PROBE) || !WebAssembly.validate(WASM_SIMD_PROBE)) {
      throw new Error('Browser WebAssembly runtime lacks required SIMD or exception handling.');
    }

    const wllama = getWllamaInstance();
    await wllama.cacheManager.list();

    const wasmRes = await fetch(EMBEDDED_WASM_ASSETS.default, { cache: 'force-cache' });
    if (!wasmRes.ok) {
      throw new Error(`Embedded WASM binary returned HTTP ${wasmRes.status}`);
    }
    const wasmBytes = await wasmRes.arrayBuffer();
    await WebAssembly.compile(wasmBytes);

    const threadLabel = isMultiThreadActive() ? 'multi-thread' : 'single-thread';

    return {
      ok: true,
      libllamaVersion: version,
      detail: `ggml WASM ready (${version} · ${threadLabel})`,
    };
  } catch (err: unknown) {
    return {
      ok: false,
      libllamaVersion: version,
      detail: err instanceof Error ? err.message : 'WASM initialization failed',
    };
  }
}

/**
 * Checks local OPFS cache for installed N1 (qwen3.gguf) and N2 (qwen3-1.7b.gguf).
 */
export async function getInstalledModelsStatus(): Promise<Record<ModelId, InstalledModelState>> {
  const wllama = getWllamaInstance();
  const entries = await wllama.cacheManager.list().catch(() => []);

  const result: Record<ModelId, InstalledModelState> = {
    n1: {
      modelId: 'n1',
      installed: false,
      loadedInRam: loadedModelId === 'n1' && wllama.isModelLoaded(),
      sizeBytes: 0,
    },
    n2: {
      modelId: 'n2',
      installed: false,
      loadedInRam: loadedModelId === 'n2' && wllama.isModelLoaded(),
      sizeBytes: 0,
    },
  };

  for (const modelId of ['n1', 'n2'] as ModelId[]) {
    const spec = LOCAL_MODELS[modelId];
    const cacheKey = await wllama.cacheManager.getNameFromURL(spec.openSourceUrl);
    const match = entries.find(
      (e) => e.name === cacheKey || e.metadata?.originalURL === spec.openSourceUrl
    );
    if (match && match.size > 0) {
      const expected = match.metadata?.originalSize || match.size;
      if (match.size >= expected * 0.99) {
        result[modelId] = {
          modelId,
          installed: true,
          loadedInRam: loadedModelId === modelId && wllama.isModelLoaded(),
          sizeBytes: match.size,
        };
      }
    }
  }

  return result;
}

/**
 * Downloads an open-source Qwen3 GGUF model directly into the app's local OPFS storage.
 * Once installed, inference runs 100% offline with zero network connection.
 */
export async function installOpenSourceModel(
  modelId: ModelId,
  onProgress: (loaded: number, total: number) => void,
  signal?: AbortSignal
): Promise<void> {
  const wllama = getWllamaInstance();
  const spec = LOCAL_MODELS[modelId];

  await wllama.modelManager.downloadModel(spec.openSourceUrl, {
    signal,
    progressCallback: ({ loaded, total }) => {
      onProgress(loaded, total || spec.exactBytes);
    },
  });
}

/**
 * Imports a user-owned local .gguf file directly into the app's OPFS storage (100% offline).
 */
export async function importLocalGgufFile(
  modelId: ModelId,
  file: File,
  onProgress: (loaded: number, total: number) => void
): Promise<void> {
  const headerSlice = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  const hasGgufMagic =
    headerSlice.length === 4 &&
    headerSlice[0] === 0x47 &&
    headerSlice[1] === 0x47 &&
    headerSlice[2] === 0x55 &&
    headerSlice[3] === 0x46;

  if (!isValidGgufFile(file.name) || !hasGgufMagic) {
    throw new Error('Selected file is not a valid GGUF model binary.');
  }

  const wllama = getWllamaInstance();
  const spec = LOCAL_MODELS[modelId];
  const cacheName = await wllama.cacheManager.getNameFromURL(spec.openSourceUrl);

  let transferred = 0;
  const total = file.size;
  const reader = file.stream().getReader();

  const monitoredStream = new ReadableStream<Uint8Array>({
    async pull(controller) {
      const { done, value } = await reader.read();
      if (done) {
        controller.close();
        return;
      }
      transferred += value.byteLength;
      onProgress(transferred, total);
      controller.enqueue(value);
    },
    cancel() {
      void reader.cancel();
    },
  });

  await wllama.cacheManager.write(cacheName, monitoredStream, {
    etag: `local-${file.lastModified}-${file.size}`,
    originalSize: file.size,
    originalURL: spec.openSourceUrl,
  });
}

/**
 * Deletes an installed model from local OPFS storage and frees RAM if loaded.
 */
export async function removeInstalledModel(modelId: ModelId): Promise<void> {
  const wllama = getWllamaInstance();
  const spec = LOCAL_MODELS[modelId];

  if (loadedModelId === modelId && wllama.isModelLoaded()) {
    await unloadEmbeddedModel();
  }

  await wllama.cacheManager.delete(spec.openSourceUrl);
}

/**
 * Unloads any currently active model to guarantee single-model RAM safety on 3.7 GB devices.
 */
export async function unloadEmbeddedModel(): Promise<void> {
  if (activeLoadPromise) {
    try {
      await activeLoadPromise;
    } catch {
      // Ignore load errors while unloading
    }
  }
  if (wllamaSingleton && wllamaSingleton.isModelLoaded()) {
    await wllamaSingleton.exit();
  }
  loadedModelId = null;
  loadedCtx = null;
  loadedBatch = null;
  loadedThreads = null;
  emitRuntimeState({
    phase: 'idle',
    loadedModelId: null,
  });
}

/**
 * Ensures the selected model is loaded from local OPFS cache into the embedded llama.cpp engine.
 */
export async function ensureEmbeddedModelLoaded(
  modelId: ModelId,
  settings: InferenceSettings
): Promise<void> {
  if (activeLoadPromise) {
    await activeLoadPromise;
  }

  const wllama = getWllamaInstance();
  const safeThreads = resolveSafeThreadCount(
    settings.threads,
    typeof navigator !== 'undefined' ? navigator.hardwareConcurrency : undefined
  );

  if (
    loadedModelId === modelId &&
    wllama.isModelLoaded() &&
    loadedCtx === settings.contextSize &&
    loadedBatch === settings.batchSize &&
    loadedThreads === safeThreads
  ) {
    if (runtimeState.phase !== 'ready' && runtimeState.phase !== 'generating') {
      emitRuntimeState({ phase: 'ready', loadedModelId: modelId });
    }
    return;
  }

  const runLoad = async () => {
    const statusMap = await getInstalledModelsStatus();
    if (!statusMap[modelId].installed) {
      const spec = LOCAL_MODELS[modelId];
      throw new Error(
        `MODEL_NOT_INSTALLED:${spec.code} (${spec.name} · ${spec.filename}) is not installed in local app storage yet.`
      );
    }

    emitRuntimeState({
      phase: 'loading',
      loadedModelId: null,
    });

    // Strict single-model rule: unload the previous model before loading the next
    if (wllama.isModelLoaded()) {
      await wllama.exit();
      loadedModelId = null;
      loadedCtx = null;
      loadedBatch = null;
      loadedThreads = null;
    }

    const spec = LOCAL_MODELS[modelId];
    const cachedBlob = await wllama.cacheManager.open(spec.openSourceUrl);
    if (!cachedBlob) {
      emitRuntimeState({ phase: 'idle', loadedModelId: null });
      throw new Error(`MODEL_NOT_INSTALLED:${spec.code} (${spec.filename}) cache entry missing.`);
    }

    try {
      await wllama.loadModel([cachedBlob], {
        n_ctx: settings.contextSize,
        n_batch: settings.batchSize,
        n_ubatch: settings.batchSize,
        n_threads: safeThreads,
        n_gpu_layers: 0,
        n_parallel: 1,
        kv_unified: true,
        cache_type_k: 'q8_0',
        cache_type_v: 'q8_0',
        flash_attn: true,
        warmup: false,
        n_keep: 24,
        ctx_shift: true,
        n_cache_reuse: 256,
        jinja: true,
        reasoning: false,
        reasoning_budget_tokens: 0,
        reasoning_format: 'none',
        default_template_kwargs: {
          enable_thinking: false,
        },
      });

      loadedModelId = modelId;
      loadedCtx = settings.contextSize;
      loadedBatch = settings.batchSize;
      loadedThreads = safeThreads;

      emitRuntimeState({
        phase: 'ready',
        loadedModelId: modelId,
      });
    } catch (err) {
      loadedModelId = null;
      loadedCtx = null;
      loadedBatch = null;
      loadedThreads = null;
      emitRuntimeState({ phase: 'idle', loadedModelId: null });
      throw err;
    }
  };

  activeLoadPromise = runLoad();
  try {
    await activeLoadPromise;
  } finally {
    activeLoadPromise = null;
  }
}

/**
 * Quietly preloads an already-installed model into RAM when opening Chat or switching models
 * so simple greetings do not pay cold-load latency at message submission time.
 */
export async function preloadInstalledModel(
  modelId: ModelId,
  settings: InferenceSettings
): Promise<boolean> {
  if (settings.runtimeMode !== 'embedded') return false;
  if (runtimeState.phase === 'generating') return false;

  try {
    const statusMap = await getInstalledModelsStatus();
    if (!statusMap[modelId].installed) {
      return false;
    }
    await ensureEmbeddedModelLoaded(modelId, settings);
    return true;
  } catch {
    return false;
  }
}

function makeAbortError(): Error {
  const err = new Error('Request cancelled by user.');
  err.name = 'AbortError';
  return err;
}

/**
 * Runs non-streaming chat completion directly inside the embedded llama.cpp WASM runtime.
 * Internally tracks prompt evaluation & token progress without streaming partial text to UI.
 */
export async function runEmbeddedChatCompletion(params: {
  settings: InferenceSettings;
  messages: ApiChatMessage[];
  signal?: AbortSignal;
}): Promise<{ content: string; model: string; durationMs: number }> {
  const { settings, messages, signal } = params;
  const spec = LOCAL_MODELS[settings.selectedModel];

  if (signal?.aborted) {
    throw makeAbortError();
  }

  await ensureEmbeddedModelLoaded(settings.selectedModel, settings);

  if (signal?.aborted) {
    throw makeAbortError();
  }

  const wllama = getWllamaInstance();
  const genConfig = computeAdaptiveGenerationConfig(messages, settings);
  const started = Date.now();

  let rawContent = '';
  let tokensGenerated = 0;
  let promptProgressPct = 0;

  emitRuntimeState({
    phase: 'generating',
    loadedModelId: settings.selectedModel,
    tokensGenerated: 0,
    promptProgressPct: 0,
  });

  try {
    await wllama.createChatCompletion({
      messages,
      stream: true,
      return_progress: true,
      abortSignal: signal,
      max_tokens: genConfig.maxTokens,
      temperature: genConfig.temperature,
      top_k: genConfig.topK,
      top_p: genConfig.topP,
      penalty_repeat: 1.1,
      min_p: 0.05,
      cache_prompt: true,
      chat_template_kwargs: {
        enable_thinking: false,
      },
      onData: (chunk) => {
        if (chunk.prompt_progress && chunk.prompt_progress.total > 0) {
          promptProgressPct = Math.min(
            100,
            Math.round((chunk.prompt_progress.processed / chunk.prompt_progress.total) * 100)
          );
        }
        const delta = chunk.choices?.[0]?.delta?.content ?? '';
        if (delta) {
          rawContent += delta;
          tokensGenerated += 1;
          promptProgressPct = 100;
        }
        emitRuntimeState({
          phase: 'generating',
          loadedModelId: settings.selectedModel,
          tokensGenerated,
          promptProgressPct,
        });
      },
    });
  } finally {
    if (wllama.isModelLoaded() && loadedModelId) {
      emitRuntimeState({
        phase: 'ready',
        loadedModelId,
      });
    } else {
      emitRuntimeState({
        phase: 'idle',
        loadedModelId: null,
      });
    }
  }

  if (signal?.aborted) {
    throw makeAbortError();
  }

  const cleaned = rawContent
    .replace(/<think>[\s\S]*?<\/think>/g, '')
    .replace(/<think>[\s\S]*$/g, '')
    .trim();

  if (!cleaned) {
    throw new Error('Embedded local model returned an empty response.');
  }

  return {
    content: cleaned,
    model: spec.filename,
    durationMs: Date.now() - started,
  };
}
