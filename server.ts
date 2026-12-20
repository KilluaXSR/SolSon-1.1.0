import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

interface SearchResultItem {
  title: string;
  url: string;
  domain: string;
  snippet: string;
  fetchedAt: string;
}

function decodeHtmlEntities(input: string): string {
  return input
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

function stripHtmlTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim();
}

function extractDomain(rawUrl: string): string {
  try {
    return new URL(rawUrl).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
}

function isBlockedPrivateHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  if (
    lower === 'localhost' ||
    lower === '127.0.0.1' ||
    lower === '0.0.0.0' ||
    lower === '::1' ||
    lower.endsWith('.local') ||
    lower.endsWith('.internal')
  ) {
    return true;
  }
  const ipv4Match = lower.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }
  return false;
}

function sanitizeLlamaEndpoint(raw: unknown): string {
  const fallback = 'http://127.0.0.1:8080';
  if (typeof raw !== 'string' || !raw.trim()) return fallback;
  try {
    const parsed = new URL(raw.trim());
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return fallback;
    return parsed.origin + parsed.pathname.replace(/\/+$/, '');
  } catch {
    return fallback;
  }
}

function unwrapDuckDuckGoUrl(href: string): string {
  try {
    if (href.startsWith('//')) href = 'https:' + href;
    if (href.startsWith('/l/?') || href.includes('duckduckgo.com/l/?')) {
      const parsed = new URL(href.startsWith('/') ? `https://duckduckgo.com${href}` : href);
      const target = parsed.searchParams.get('uddg');
      if (target) return target;
    }
    return href;
  } catch {
    return href;
  }
}

async function searchDuckDuckGoHtml(query: string): Promise<SearchResultItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const url = `https://html.duckduckgo.com/html/?q=${encodeURIComponent(query)}`;
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Linux; Android 15; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
        Accept: 'text/html,application/xhtml+xml',
      },
      signal: controller.signal,
    });

    if (!res.ok) return [];
    const html = await res.text();
    const results: SearchResultItem[] = [];
    const now = new Date().toISOString();

    const blockRegex = /<div[^>]*class="[^"]*result__body[^"]*"[^>]*>([\s\S]*?)<\/div>\s*<\/div>/gi;
    let match: RegExpExecArray | null;
    while ((match = blockRegex.exec(html)) !== null && results.length < 8) {
      const block = match[1];
      const linkMatch = block.match(/<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/i);
      if (!linkMatch) continue;

      const resolvedUrl = unwrapDuckDuckGoUrl(decodeHtmlEntities(linkMatch[1]));
      if (!/^https?:\/\//i.test(resolvedUrl)) continue;

      const title = stripHtmlTags(linkMatch[2]);
      const snippetMatch = block.match(
        /<a[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/a>|<div[^>]*class="[^"]*result__snippet[^"]*"[^>]*>([\s\S]*?)<\/div>/i
      );
      const snippet = snippetMatch ? stripHtmlTags(snippetMatch[1] || snippetMatch[2] || '') : '';
      const domain = extractDomain(resolvedUrl);

      if (title && domain) {
        results.push({
          title,
          url: resolvedUrl,
          domain,
          snippet: snippet || title,
          fetchedAt: now,
        });
      }
    }

    // Fallback simpler anchor parser if DuckDuckGo HTML structure differs
    if (results.length === 0) {
      const anchorRegex = /<a[^>]*class="[^"]*result__a[^"]*"[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
      let aMatch: RegExpExecArray | null;
      while ((aMatch = anchorRegex.exec(html)) !== null && results.length < 8) {
        const resolvedUrl = unwrapDuckDuckGoUrl(decodeHtmlEntities(aMatch[1]));
        if (!/^https?:\/\//i.test(resolvedUrl)) continue;
        const title = stripHtmlTags(aMatch[2]);
        const domain = extractDomain(resolvedUrl);
        if (title && domain) {
          results.push({
            title,
            url: resolvedUrl,
            domain,
            snippet: title,
            fetchedAt: now,
          });
        }
      }
    }

    return results;
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function searchWikipediaFallback(query: string): Promise<SearchResultItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 7000);
  try {
    const isArabic = /[\u0600-\u06FF]/.test(query);
    const langHost = isArabic ? 'ar.wikipedia.org' : 'en.wikipedia.org';
    const apiUrl = `https://${langHost}/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(
      query
    )}&utf8=&format=json&srlimit=6`;

    const res = await fetch(apiUrl, {
      headers: { 'User-Agent': 'SolSonAssistant/1.0' },
      signal: controller.signal,
    });
    if (!res.ok) return [];

    const data = (await res.json()) as {
      query?: { search?: Array<{ title: string; snippet: string; pageid: number }> };
    };
    const items = data.query?.search ?? [];
    const now = new Date().toISOString();

    return items.map((item) => {
      const pageUrl = `https://${langHost}/wiki/${encodeURIComponent(item.title.replace(/ /g, '_'))}`;
      return {
        title: item.title,
        url: pageUrl,
        domain: langHost,
        snippet: stripHtmlTags(item.snippet),
        fetchedAt: now,
      };
    });
  } catch {
    return [];
  } finally {
    clearTimeout(timeout);
  }
}

async function searchBraveApi(query: string, apiKey: string): Promise<SearchResultItem[]> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const url = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=8`;
    const res = await fetch(url, {
      headers: {
        Accept: 'application/json',
        'X-Subscription-Token': apiKey,
      },
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`Brave Search API returned HTTP ${res.status}`);
    }

    const data = (await res.json()) as {
      web?: { results?: Array<{ title?: string; url?: string; description?: string }> };
    };
    const now = new Date().toISOString();
    return (data.web?.results ?? [])
      .filter((r) => r.title && r.url)
      .map((r) => ({
        title: stripHtmlTags(r.title || ''),
        url: r.url || '',
        domain: extractDomain(r.url || ''),
        snippet: stripHtmlTags(r.description || ''),
        fetchedAt: now,
      }));
  } finally {
    clearTimeout(timeout);
  }
}

function extractReadablePage(html: string, targetUrl: string) {
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripHtmlTags(titleMatch[1]) : extractDomain(targetUrl);

  // Remove non-content tags
  const cleanedHtml = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ');

  const paragraphs: string[] = [];
  const blockRegex = /<(p|h1|h2|h3|li)[^>]*>([\s\S]*?)<\/\1>/gi;
  let m: RegExpExecArray | null;
  while ((m = blockRegex.exec(cleanedHtml)) !== null && paragraphs.length < 40) {
    const text = stripHtmlTags(m[2]);
    if (text.length >= 25 && !paragraphs.includes(text)) {
      paragraphs.push(text);
    }
  }

  if (paragraphs.length === 0) {
    const bodyMatch = cleanedHtml.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const fallbackText = stripHtmlTags(bodyMatch ? bodyMatch[1] : cleanedHtml);
    if (fallbackText) {
      paragraphs.push(fallbackText.slice(0, 1200));
    }
  }

  const links: Array<{ text: string; url: string }> = [];
  const seenUrls = new Set<string>();
  const linkRegex = /<a[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  let lm: RegExpExecArray | null;
  while ((lm = linkRegex.exec(cleanedHtml)) !== null && links.length < 12) {
    const rawHref = decodeHtmlEntities(lm[1]).trim();
    const label = stripHtmlTags(lm[2]);
    if (!label || label.length < 3 || rawHref.startsWith('#') || rawHref.startsWith('javascript:')) continue;
    try {
      const resolved = new URL(rawHref, targetUrl).toString();
      if (/^https?:\/\//i.test(resolved) && !seenUrls.has(resolved)) {
        seenUrls.add(resolved);
        links.push({ text: label.slice(0, 90), url: resolved });
      }
    } catch {
      // Ignore malformed relative hrefs
    }
  }

  return {
    url: targetUrl,
    title: title || targetUrl,
    domain: extractDomain(targetUrl),
    excerpt: paragraphs[0] || '',
    paragraphs,
    links,
    fetchedAt: new Date().toISOString(),
  };
}

async function startServer() {
  const app = express();
  app.use((req, res, next) => {
    const fetchDest = String(req.headers['sec-fetch-dest'] || '').toLowerCase();
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    res.setHeader('Vary', 'Sec-Fetch-Dest');

    // Only apply COOP/COEP on top-level documents and workers; sending COEP on a
    // cross-origin <iframe> causes browsers to block the preview frame with a white screen.
    if (fetchDest === 'document' || fetchDest === 'worker' || fetchDest === 'sharedworker') {
      res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
      res.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    }
    next();
  });
  app.use(express.json({ limit: '1mb' }));

  // 1. Local llama.cpp Health Probe
  app.post('/api/llama/health', async (req, res) => {
    const endpoint = sanitizeLlamaEndpoint(req.body?.endpoint);
    const started = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3000);

    try {
      const healthRes = await fetch(`${endpoint}/health`, {
        method: 'GET',
        signal: controller.signal,
      });

      let detectedModel: string | null = null;
      try {
        const modelsRes = await fetch(`${endpoint}/v1/models`, {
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
        // Optional models endpoint
      }

      if (healthRes.ok) {
        const healthBody = await healthRes.text();
        res.json({
          reachable: true,
          endpoint,
          statusText: healthBody.trim() || 'ok',
          detectedModel,
          latencyMs: Date.now() - started,
        });
        return;
      }

      res.json({
        reachable: false,
        endpoint,
        statusText: `HTTP ${healthRes.status}`,
        detectedModel,
        errorCode: `HTTP_${healthRes.status}`,
        latencyMs: Date.now() - started,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Connection failed';
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      res.json({
        reachable: false,
        endpoint,
        statusText: isTimeout ? 'Timed out after 3s' : message,
        detectedModel: null,
        errorCode: isTimeout ? 'TIMEOUT' : 'ECONNREFUSED',
        latencyMs: Date.now() - started,
      });
    } finally {
      clearTimeout(timeout);
    }
  });

  // 2. Local llama.cpp Non-Streaming Completion
  app.post('/api/llama/chat', async (req, res) => {
    const endpoint = sanitizeLlamaEndpoint(req.body?.endpoint);
    const messages = Array.isArray(req.body?.messages) ? req.body.messages : [];
    const maxOutputTokens = Math.min(2048, Math.max(64, Number(req.body?.maxOutputTokens) || 512));
    const temperature = Math.min(1.5, Math.max(0, Number(req.body?.temperature) ?? 0.6));
    const modelName = typeof req.body?.modelFilename === 'string' ? req.body.modelFilename : 'default';

    if (messages.length === 0) {
      res.status(400).json({ errorCode: 'EMPTY_MESSAGES', errorMessage: 'No chat messages provided.' });
      return;
    }

    const started = Date.now();
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 90000);

    try {
      const upstream = await fetch(`${endpoint}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: modelName,
          messages,
          stream: false,
          max_tokens: maxOutputTokens,
          temperature,
          cache_prompt: true,
        }),
        signal: controller.signal,
      });

      if (!upstream.ok) {
        const errText = await upstream.text().catch(() => '');
        res.status(502).json({
          errorCode: `UPSTREAM_${upstream.status}`,
          errorMessage:
            upstream.status === 503
              ? 'llama.cpp server is still loading the model into memory. Please wait and retry.'
              : upstream.status === 404
              ? `Endpoint ${endpoint} returned HTTP 404 (/v1/chat/completions not found). Verify llama-server is running on this port.`
              : `llama.cpp returned HTTP ${upstream.status}${errText ? `: ${errText.slice(0, 160)}` : ''}`,
        });
        return;
      }

      const data = (await upstream.json()) as {
        model?: string;
        choices?: Array<{ message?: { content?: string } }>;
        content?: string;
      };

      const rawContent = data.choices?.[0]?.message?.content ?? data.content ?? '';
      const cleanedContent = rawContent.replace(/<think>\s*<\/think>/g, '').trim();

      if (!cleanedContent) {
        res.status(502).json({
          errorCode: 'EMPTY_RESPONSE',
          errorMessage: 'Local model returned an empty completion.',
        });
        return;
      }

      res.json({
        content: cleanedContent,
        model: data.model ?? modelName,
        durationMs: Date.now() - started,
      });
    } catch (err: unknown) {
      const isTimeout = err instanceof Error && err.name === 'AbortError';
      res.status(502).json({
        errorCode: isTimeout ? 'TIMEOUT' : 'CONNECTION_FAILED',
        errorMessage: isTimeout
          ? 'Local model inference timed out after 90 seconds.'
          : `Unable to connect to local llama.cpp server at ${endpoint}.`,
      });
    } finally {
      clearTimeout(timeout);
    }
  });

  // 3. Real Online Web Search
  app.post('/api/search', async (req, res) => {
    const query = typeof req.body?.query === 'string' ? req.body.query.trim() : '';
    const searchApiKey = typeof req.body?.searchApiKey === 'string' ? req.body.searchApiKey.trim() : '';

    if (!query) {
      res.status(400).json({ error: 'Search query is required.' });
      return;
    }

    try {
      let results: SearchResultItem[] = [];
      let provider = 'duckduckgo';

      if (searchApiKey) {
        provider = 'brave';
        results = await searchBraveApi(query, searchApiKey);
      } else {
        results = await searchDuckDuckGoHtml(query);
        if (results.length === 0) {
          provider = 'wikipedia';
          results = await searchWikipediaFallback(query);
        }
      }

      res.json({
        query,
        provider,
        results,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Web search failed';
      res.status(502).json({ error: message, results: [] });
    }
  });

  // 4. Online Web Page Reader (for built-in Web Browser)
  app.post('/api/browse', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(rawUrl);
    } catch {
      res.status(400).json({ error: 'Invalid URL provided.' });
      return;
    }

    if (parsedUrl.protocol !== 'http:' && parsedUrl.protocol !== 'https:') {
      res.status(400).json({ error: 'Only HTTP and HTTPS URLs are supported.' });
      return;
    }

    if (isBlockedPrivateHost(parsedUrl.hostname)) {
      res.status(403).json({ error: 'Private or loopback addresses cannot be browsed via the web reader.' });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 9000);
    try {
      const response = await fetch(parsedUrl.toString(), {
        method: 'GET',
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Linux; Android 15; Mobile) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36',
          Accept: 'text/html,application/xhtml+xml,text/plain',
        },
        signal: controller.signal,
      });

      if (!response.ok) {
        res.status(502).json({ error: `Remote server returned HTTP ${response.status}` });
        return;
      }

      const contentType = response.headers.get('content-type') || '';
      if (!contentType.includes('text/html') && !contentType.includes('text/plain') && !contentType.includes('application/xhtml')) {
        res.status(415).json({ error: `Unsupported content type: ${contentType}` });
        return;
      }

      const text = await response.text();
      const bounded = text.slice(0, 1_500_000);
      const extracted = extractReadablePage(bounded, parsedUrl.toString());
      res.json(extracted);
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Failed to load web page';
      res.status(502).json({ error: message });
    } finally {
      clearTimeout(timeout);
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SolSon server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start SolSon server:', err);
  process.exit(1);
});
