import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildChatPayloadMessages,
  buildMemorySystemSection,
  buildTermuxLaunchCommand,
  computeAdaptiveGenerationConfig,
  createNewConversation,
  formatSequentialChatTitle,
  normalizeBrowseInput,
  prepareRegenerateMessages,
  prepareRetryMessages,
  resolveSafeThreadCount,
  toggleMessageFeedback,
} from './logic';
import type { ChatMessage, InferenceSettings, UserMemory } from '../types/solson';

const emptyMemory: UserMemory = {
  name: '',
  selfDescription: '',
  interestingTopic: '',
  generalCharacteristic: '',
  additionalContext: [],
};

const sampleSettings: InferenceSettings = {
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

test('sequential conversation naming generates New chat 1, 2, 3 in EN and AR', () => {
  assert.equal(formatSequentialChatTitle(1, 'en'), 'New chat 1');
  assert.equal(formatSequentialChatTitle(2, 'en'), 'New chat 2');
  assert.equal(formatSequentialChatTitle(10, 'en'), 'New chat 10');

  const arTitle = formatSequentialChatTitle(1, 'ar');
  assert.ok(arTitle.startsWith('محادثة جديدة '));

  const conv = createNewConversation(3, 'en', 'c3');
  assert.equal(conv.title, 'New chat 3');
  assert.equal(conv.sequenceNumber, 3);
  assert.equal(conv.messages.length, 0);
});

test('memory system section only injects non-empty user memory fields', () => {
  assert.equal(buildMemorySystemSection(emptyMemory), '');

  const populated: UserMemory = {
    name: 'Tariq',
    selfDescription: 'Embedded systems developer',
    interestingTopic: 'Offline AI and RISC-V',
    generalCharacteristic: 'Prefers concise answers',
    additionalContext: [{ id: 'm1', label: 'Device', value: 'realme RMX3834', updatedAt: '' }],
  };

  const section = buildMemorySystemSection(populated);
  assert.match(section, /Tariq/);
  assert.match(section, /Embedded systems developer/);
  assert.match(section, /realme RMX3834/);
});

test('chat payload separates verified web sources and excludes failed messages', () => {
  const history: ChatMessage[] = [
    {
      id: 'u1',
      role: 'user',
      content: 'What is llama.cpp?',
      createdAt: '2026-12-14T00:00:00Z',
      status: 'complete',
    },
    {
      id: 'a1',
      role: 'assistant',
      content: 'Connection failed',
      createdAt: '2026-12-14T00:00:01Z',
      status: 'error',
    },
    {
      id: 'u2',
      role: 'user',
      content: 'Search latest Qwen3 release notes.',
      createdAt: '2026-12-14T00:00:02Z',
      status: 'complete',
    },
  ];

  const payload = buildChatPayloadMessages({
    history,
    memory: { ...emptyMemory, name: 'Tariq' },
    includeMemory: true,
    language: 'en',
    modelId: 'n2',
    contextSize: 1024,
    webSources: [
      {
        title: 'Qwen3 Release',
        url: 'https://qwenlm.github.io/blog/qwen3/',
        domain: 'qwenlm.github.io',
        snippet: 'Qwen3 includes 0.6B and 1.7B dense models.',
        fetchedAt: '2026-12-14T00:00:02Z',
      },
    ],
  });

  assert.equal(payload[0].role, 'system');
  assert.match(payload[0].content, /Qwen3-1\.7B/);
  assert.match(payload[0].content, /Tariq/);
  assert.match(payload[0].content, /Retrieved Online Web Sources/);
  // Failed assistant message a1 must be excluded
  assert.equal(payload.length, 3);
  assert.equal(payload[1].content, 'What is llama.cpp?');
  assert.equal(payload[2].content, 'Search latest Qwen3 release notes.');
});

test('retry preserves user message and never duplicates messages', () => {
  const messages: ChatMessage[] = [
    {
      id: 'u1',
      role: 'user',
      content: 'Explain quantization',
      createdAt: '2026-12-14T00:00:00Z',
      status: 'complete',
    },
    {
      id: 'a1',
      role: 'assistant',
      content: '',
      createdAt: '2026-12-14T00:00:01Z',
      status: 'error',
      errorCode: 'ECONNREFUSED',
      errorMessage: 'Local server offline',
      usedWebSearch: true,
    },
  ];

  const retry = prepareRetryMessages(messages, 'a1');
  assert.equal(retry.updatedMessages.length, 2);
  assert.equal(retry.userPromptText, 'Explain quantization');
  assert.equal(retry.shouldUseWebSearch, true);
  assert.equal(retry.updatedMessages[1].status, 'pending');
  assert.equal(retry.updatedMessages[1].errorMessage, undefined);
});

test('regenerate clears previous assistant content in place and preserves preceding history', () => {
  const messages: ChatMessage[] = [
    { id: 'u1', role: 'user', content: 'Hi', createdAt: '', status: 'complete' },
    { id: 'a1', role: 'assistant', content: 'Hello!', createdAt: '', status: 'complete', feedback: 'like' },
  ];

  const regen = prepareRegenerateMessages(messages, 'a1');
  assert.equal(regen.updatedMessages.length, 2);
  assert.equal(regen.updatedMessages[1].status, 'pending');
  assert.equal(regen.updatedMessages[1].content, '');
  assert.equal(regen.updatedMessages[1].feedback, null);
  assert.equal(regen.historyForPrompt.length, 1);
  assert.equal(regen.historyForPrompt[0].id, 'u1');
});

test('feedback toggle switches cleanly between like, dislike, and null', () => {
  assert.equal(toggleMessageFeedback(null, 'like'), 'like');
  assert.equal(toggleMessageFeedback('like', 'like'), null);
  assert.equal(toggleMessageFeedback('like', 'dislike'), 'dislike');
});

test('browse input normalizes URLs vs search queries', () => {
  assert.deepEqual(normalizeBrowseInput('https://example.com/docs'), {
    mode: 'url',
    value: 'https://example.com/docs',
  });
  assert.deepEqual(normalizeBrowseInput('wikipedia.org/wiki/Qwen'), {
    mode: 'url',
    value: 'https://wikipedia.org/wiki/Qwen',
  });
  assert.deepEqual(normalizeBrowseInput('local llm android termux'), {
    mode: 'search',
    value: 'local llm android termux',
  });
});

test('Termux launch command targets exact GGUF filenames and conservative RAM settings', () => {
  const cmdN1 = buildTermuxLaunchCommand('n1', sampleSettings);
  assert.match(cmdN1, /qwen3\.gguf/);
  assert.match(cmdN1, /-c 1024/);
  assert.match(cmdN1, /-np 1/);

  const cmdN2 = buildTermuxLaunchCommand('n2', sampleSettings);
  assert.match(cmdN2, /qwen3-1\.7b\.gguf/);
});

test('lightweight generation config caps short greetings tightly without clipping long queries', () => {
  const greeting = computeAdaptiveGenerationConfig(
    [
      { role: 'system', content: 'You are SolSon (Qwen3-0.6B).' },
      { role: 'user', content: 'مرحبا' },
    ],
    sampleSettings
  );
  assert.equal(greeting.isLightweight, true);
  assert.equal(greeting.maxTokens, 96);
  assert.equal(greeting.temperature, 0.5);

  const detailed = computeAdaptiveGenerationConfig(
    [
      { role: 'system', content: 'You are SolSon. Retrieved Online Web Sources:\n[Source 1] ...' },
      { role: 'user', content: 'مرحبا' },
    ],
    sampleSettings
  );
  assert.equal(detailed.isLightweight, false);
  assert.equal(detailed.maxTokens, 256);

  assert.equal(resolveSafeThreadCount(6, 8), 4);
  assert.equal(resolveSafeThreadCount(4, 2), 2);
});
