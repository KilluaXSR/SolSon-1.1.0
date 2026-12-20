import {
  LOCAL_MODELS,
  type BrowsePageResult,
  type InferenceSettings,
  type LlamaHealthResult,
  type SearchSource,
} from '../types/solson';
import type { ApiChatMessage } from '../utils/logic';
import {
  getInstalledModelsStatus,
  runEmbeddedChatCompletion,
  verifyEmbeddedEngine,
} from './embeddedEngine';

export interface LlamaCompletionResponse {
  content: string;
  model: string;
  durationMs: number;
}

export class LlamaRequestError extends Error {
  code: string;
  constructor(code: string, message: string) {
    super(message);
    this.code = code;
  }
}

function normalizeEndpoint(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, '');
  return trimmed || 'http://127.0.0.1:8080';
}

export async function probeLlamaHealth(
  settings: InferenceSettings,
  language: 'en' | 'ar' = 'en'
): Promise<LlamaHealthResult> {
  if (settings.runtimeMode === 'embedded') {
    const started = Date.now();
    const [engineCheck, models] = await Promise.all([
      verifyEmbeddedEngine(),
      getInstalledModelsStatus(),
    ]);
    const active = models[settings.selectedModel];
    const spec = LOCAL_MODELS[settings.selectedModel];

    const modelStateText =
      language === 'ar'
        ? active.installed
          ? `${spec.code} مثبت محلياً`
          : `${spec.code} غير مثبت بعد`
        : active.installed
        ? `${spec.code} cached`
        : `${spec.code} not installed yet`;

    return {
      reachable: engineCheck.ok,
      endpoint: 'embedded://llama.cpp-wasm',
      statusText: engineCheck.ok ? `${engineCheck.detail} · ${modelStateText}` : engineCheck.detail,
      detectedModel: active.loadedInRam
        ? spec.filename
        : active.installed
        ? `${spec.filename} (${language === 'ar' ? 'جاهز في OPFS' : 'OPFS ready'})`
        : null,
      latencyMs: Date.now() - started,
    };
  }

  const cleanEndpoint = normalizeEndpoint(settings.llamaEndpoint);
  const started = Date.now();
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);

  try {
    const healthRes = await fetch(`${cleanEndpoint}/health`, {
      method: 'GET',
      signal: controller.signal,
    });

    let detectedModel: string | null = null;
    try {
      const modelsRes = await fetch(`${cleanEndpoint}/v1/models`, {
        method: 'GET',
        signal: controller.signal,
      });
      if (modelsRes.ok) {
        const modelsJson = (await modelsRes.json()) as {
          data?: Array<{ id?: string }>;
          models?: Array<{ name?: string; model?: string }>;
        };
        detectedModel =
          modelsJson.data?.[0]?.id ??
          modelsJson.models?.[0]?.name ??
          modelsJson.models?.[0]?.model ??
          null;
      }
    } catch {
      // Optional endpoint
    }

    if (healthRes.ok) {
      const text = await healthRes.text();
      return {
        reachable: true,
        endpoint: cleanEndpoint,
        statusText: text.trim() || 'ok',
        detectedModel,
        latencyMs: Date.now() - started,
      };
    }

    return {
      reachable: false,
      endpoint: cleanEndpoint,
      statusText: `HTTP ${healthRes.status}`,
      detectedModel,
      errorCode: `HTTP_${healthRes.status}`,
      latencyMs: Date.now() - started,
    };
  } catch (err: unknown) {
    const isTimeout = err instanceof Error && err.name === 'AbortError';
    return {
      reachable: false,
      endpoint: cleanEndpoint,
      statusText: isTimeout
        ? 'Timed out after 3s'
        : `Local server unreachable at ${cleanEndpoint}`,
      detectedModel: null,
      errorCode: isTimeout ? 'TIMEOUT' : 'CONNECTION_FAILED',
      latencyMs: Date.now() - started,
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function requestLlamaCompletion(params: {
  settings: InferenceSettings;
  messages: ApiChatMessage[];
  signal?: AbortSignal;
}): Promise<LlamaCompletionResponse> {
  const { settings, messages, signal } = params;
  const spec = LOCAL_MODELS[settings.selectedModel];

  if (settings.runtimeMode === 'embedded') {
    try {
      return await runEmbeddedChatCompletion({ settings, messages, signal });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        throw new LlamaRequestError('REQUEST_CANCELLED', 'Cancelled by user.');
      }
      const message = err instanceof Error ? err.message : 'Embedded inference failed.';
      if (message.startsWith('MODEL_NOT_INSTALLED:')) {
        throw new LlamaRequestError(
          'MODEL_NOT_INSTALLED',
          message.replace('MODEL_NOT_INSTALLED:', '').trim()
        );
      }
      throw new LlamaRequestError('EMBEDDED_ENGINE_ERROR', message);
    }
  }

  // Optional external llama-server HTTP mode
  const endpoint = normalizeEndpoint(settings.llamaEndpoint);
  const started = Date.now();
  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 90000);

  const onExternalAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) {
      clearTimeout(timeout);
      throw new LlamaRequestError('REQUEST_CANCELLED', 'Cancelled by user.');
    }
    signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  try {
    const upstream = await fetch(`${endpoint}/v1/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: spec.filename,
        messages,
        stream: false,
        max_tokens: settings.maxOutputTokens,
        temperature: settings.temperature,
        cache_prompt: true,
        chat_template_kwargs: {
          enable_thinking: false,
        },
      }),
      signal: controller.signal,
    });

    if (!upstream.ok) {
      const errText = await upstream.text().catch(() => '');
      throw new LlamaRequestError(
        `UPSTREAM_${upstream.status}`,
        `Endpoint ${endpoint} returned HTTP ${upstream.status}${errText ? `: ${errText.slice(0, 140)}` : ''}`
      );
    }

    const data = (await upstream.json()) as {
      model?: string;
      choices?: Array<{ message?: { content?: string } }>;
      content?: string;
    };

    const rawContent = data.choices?.[0]?.message?.content ?? data.content ?? '';
    const cleaned = rawContent
      .replace(/<think>[\s\S]*?<\/think>/g, '')
      .replace(/<think>[\s\S]*$/g, '')
      .trim();

    if (!cleaned) {
      throw new LlamaRequestError('EMPTY_RESPONSE', 'Local model returned an empty completion.');
    }

    return {
      content: cleaned,
      model: data.model ?? spec.filename,
      durationMs: Date.now() - started,
    };
  } catch (err: unknown) {
    if (err instanceof LlamaRequestError) throw err;
    if (err instanceof Error && err.name === 'AbortError') {
      if (signal?.aborted && !timedOut) {
        throw new LlamaRequestError('REQUEST_CANCELLED', 'Cancelled by user.');
      }
      throw new LlamaRequestError('TIMEOUT', 'Local model inference timed out after 90 seconds.');
    }
    throw new LlamaRequestError(
      'CONNECTION_FAILED',
      `Unable to connect to external llama.cpp server at ${endpoint}.`
    );
  } finally {
    clearTimeout(timeout);
    if (signal) {
      signal.removeEventListener('abort', onExternalAbort);
    }
  }
}

async function searchWikipediaClientFallback(query: string): Promise<SearchSource[]> {
  const isArabic = /[\u0600-\u06FF]/.test(query);
  const langHost = isArabic ? 'ar.wikipedia.org' : 'en.wikipedia.org';
  const url = `https://${langHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
    query
  )}&utf8=&format=json&origin=*&srlimit=6`;

  const res = await fetch(url);
  if (!res.ok) return [];
  const data = (await res.json()) as {
    query?: { search?: Array<{ title: string; snippet: string }> };
  };
  const now = new Date().toISOString();
  return (data.query?.search ?? []).map((item) => ({
    title: item.title,
    url: `https://${langHost}/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`,
    domain: langHost,
    snippet: item.snippet.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim(),
    fetchedAt: now,
  }));
}

export async function searchOnlineWeb(params: {
  query: string;
  searchApiKey?: string;
}): Promise<{ query: string; provider: string; results: SearchSource[] }> {
  try {
    const res = await fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: params.query,
        searchApiKey: params.searchApiKey || '',
      }),
    });

    if (res.ok) {
      const data = (await res.json()) as {
        query?: string;
        provider?: string;
        results?: SearchSource[];
      };
      return {
        query: data.query || params.query,
        provider: data.provider || 'web',
        results: Array.isArray(data.results) ? data.results : [],
      };
    }
  } catch {
    // Fallback below when running standalone offline mobile bundle
  }

  const fallbackResults = await searchWikipediaClientFallback(params.query);
  return {
    query: params.query,
    provider: 'wikipedia-direct',
    results: fallbackResults,
  };
}

export async function browseWebPage(url: string): Promise<BrowsePageResult> {
  const res = await fetch('/api/browse', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url }),
  });

  const data = (await res.json().catch(() => ({}))) as BrowsePageResult & { error?: string };
  if (!res.ok) {
    throw new Error(data.error || 'Could not load webpage.');
  }
  return data;
}
