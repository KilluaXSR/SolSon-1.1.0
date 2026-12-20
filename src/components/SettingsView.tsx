import React, { useEffect, useRef, useState } from 'react';
import {
  LOCAL_MODELS,
  type EngineRuntimeStatus,
  type InferenceSettings,
  type InstalledModelState,
  type Language,
  type LlamaHealthResult,
  type ModelId,
  type ThemeMode,
  type UserMemory,
} from '../types/solson';
import { TRANSLATIONS, formatBytes } from '../i18n/translations';
import { probeLlamaHealth } from '../services/api';
import {
  getInstalledModelsStatus,
  importLocalGgufFile,
  installOpenSourceModel,
  isMultiThreadActive,
  preloadInstalledModel,
  removeInstalledModel,
  unloadEmbeddedModel,
} from '../services/embeddedEngine';
import { buildTermuxLaunchCommand } from '../utils/logic';
import { CheckIcon, CopyIcon, CpuIcon, MenuPanelIcon, TrashIcon, UploadIcon } from './Icons';

export type SettingsTab = 'models' | 'memory' | 'appearance' | 'privacy';

interface SettingsViewProps {
  initialTab?: SettingsTab;
  settings: InferenceSettings;
  memory: UserMemory;
  theme: ThemeMode;
  language: Language;
  engineStatus: EngineRuntimeStatus;
  isGenerating: boolean;
  onOpenNav: () => void;
  onUpdateSettings: (patch: Partial<InferenceSettings>) => void;
  onUpdateMemory: (memory: UserMemory) => void;
  onChangeTheme: (theme: ThemeMode) => void;
  onChangeLanguage: (language: Language) => void;
  onDeleteAllData: () => Promise<void>;
}

export function SettingsView({
  initialTab = 'models',
  settings,
  memory,
  theme,
  language,
  engineStatus,
  isGenerating,
  onOpenNav,
  onUpdateSettings,
  onUpdateMemory,
  onChangeTheme,
  onChangeLanguage,
  onDeleteAllData,
}: SettingsViewProps) {
  const t = TRANSLATIONS[language];
  const [activeTab, setActiveTab] = useState<SettingsTab>(initialTab);
  const [probing, setProbing] = useState(false);
  const [healthResult, setHealthResult] = useState<LlamaHealthResult | null>(null);
  const [copiedCmd, setCopiedCmd] = useState(false);

  // Embedded OPFS model states
  const [installedModels, setInstalledModels] = useState<Record<ModelId, InstalledModelState>>({
    n1: { modelId: 'n1', installed: false, loadedInRam: false, sizeBytes: 0 },
    n2: { modelId: 'n2', installed: false, loadedInRam: false, sizeBytes: 0 },
  });
  const [transferState, setTransferState] = useState<{
    modelId: ModelId;
    loaded: number;
    total: number;
  } | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);
  const importInputRefs = useRef<Record<ModelId, HTMLInputElement | null>>({ n1: null, n2: null });

  // Memory add entry inputs
  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('');
  const [confirmClearMem, setConfirmClearMem] = useState(false);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [deleteAllDone, setDeleteAllDone] = useState(false);

  const termuxCommand = buildTermuxLaunchCommand(settings.selectedModel, settings);

  const refreshInstalledModels = async () => {
    const status = await getInstalledModelsStatus();
    setInstalledModels(status);
  };

  useEffect(() => {
    void refreshInstalledModels();
  }, [settings.selectedModel, engineStatus.phase, engineStatus.loadedModelId]);

  const handleSelectModel = async (id: ModelId) => {
    if (settings.selectedModel !== id && settings.runtimeMode === 'embedded') {
      await unloadEmbeddedModel();
    }
    onUpdateSettings({ selectedModel: id });
  };

  const handleDownloadModel = async (id: ModelId) => {
    setModelError(null);
    const controller = new AbortController();
    downloadAbortRef.current = controller;
    setTransferState({ modelId: id, loaded: 0, total: LOCAL_MODELS[id].exactBytes });

    try {
      await installOpenSourceModel(
        id,
        (loaded, total) => {
          setTransferState({ modelId: id, loaded, total });
        },
        controller.signal
      );
      await refreshInstalledModels();
      onUpdateSettings({ selectedModel: id });
      void preloadInstalledModel(id, { ...settings, selectedModel: id });
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') {
        // User cancelled download
      } else {
        setModelError(err instanceof Error ? err.message : 'Model installation failed.');
      }
    } finally {
      downloadAbortRef.current = null;
      setTransferState(null);
    }
  };

  const handleImportGguf = async (id: ModelId, file: File) => {
    setModelError(null);
    setTransferState({ modelId: id, loaded: 0, total: file.size });
    try {
      await importLocalGgufFile(id, file, (loaded, total) => {
        setTransferState({ modelId: id, loaded, total });
      });
      await refreshInstalledModels();
      onUpdateSettings({ selectedModel: id });
      void preloadInstalledModel(id, { ...settings, selectedModel: id });
    } catch (err: unknown) {
      setModelError(err instanceof Error ? err.message : 'Invalid GGUF file.');
    } finally {
      setTransferState(null);
    }
  };

  const handleRemoveModel = async (id: ModelId) => {
    setModelError(null);
    await removeInstalledModel(id);
    await refreshInstalledModels();
  };

  const handleUnloadRam = async () => {
    setModelError(null);
    await unloadEmbeddedModel();
    await refreshInstalledModels();
  };

  const handleProbe = async () => {
    setProbing(true);
    try {
      const res = await probeLlamaHealth(settings, language);
      setHealthResult(res);
      await refreshInstalledModels();
    } finally {
      setProbing(false);
    }
  };

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(termuxCommand);
      setCopiedCmd(true);
      setTimeout(() => setCopiedCmd(false), 1800);
    } catch {
      // Ignore clipboard error
    }
  };

  const handleAddMemoryItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newValue.trim()) return;
    onUpdateMemory({
      ...memory,
      additionalContext: [
        ...memory.additionalContext,
        {
          id: `mem_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
          label: newLabel.trim(),
          value: newValue.trim(),
          updatedAt: new Date().toISOString(),
        },
      ],
    });
    setNewLabel('');
    setNewValue('');
  };

  const handleClearMemory = () => {
    if (!confirmClearMem) {
      setConfirmClearMem(true);
      setTimeout(() => setConfirmClearMem(false), 4000);
      return;
    }
    onUpdateMemory({
      name: '',
      selfDescription: '',
      interestingTopic: '',
      generalCharacteristic: '',
      additionalContext: [],
    });
    setConfirmClearMem(false);
  };

  const handleDeleteAll = async () => {
    if (!confirmDeleteAll) {
      setConfirmDeleteAll(true);
      setTimeout(() => setConfirmDeleteAll(false), 4000);
      return;
    }
    await onDeleteAllData();
    setConfirmDeleteAll(false);
    setDeleteAllDone(true);
    setTimeout(() => setDeleteAllDone(false), 3000);
  };

  return (
    <div className="flex flex-col h-full min-h-0 flex-1 canvas-atmosphere">
      <header className="h-14 px-3 sm:px-6 border-b border-[var(--hairline)] bg-[var(--surface-panel)]/85 backdrop-blur-md flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={onOpenNav}
            aria-label={t.nav.openMenu}
            className="lg:hidden min-h-[44px] min-w-[44px] -ms-1.5 flex items-center justify-center rounded-xl text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] transition-colors"
          >
            <MenuPanelIcon size={18} />
          </button>
          <h1 className="font-display text-sm sm:text-base font-semibold text-[var(--ink-primary)] truncate">
            {t.settings.title}
          </h1>
        </div>
      </header>

      <main className="flex-1 overflow-y-auto px-3 sm:px-6 py-5">
        <div className="max-w-4xl mx-auto flex flex-col gap-5">
          <p className="text-xs sm:text-sm text-[var(--ink-secondary)]">{t.settings.subtitle}</p>

          {/* Segmented Settings Navigation */}
          <div
            role="tablist"
            aria-label={t.settings.title}
            className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 p-1.5 rounded-2xl bg-[var(--surface-recessed)] border border-[var(--hairline)]"
          >
            {(
              [
                ['models', t.settings.tabs.models],
                ['memory', t.settings.tabs.memory],
                ['appearance', t.settings.tabs.appearance],
                ['privacy', t.settings.tabs.privacy],
              ] as const
            ).map(([tabId, label]) => (
              <button
                key={tabId}
                role="tab"
                type="button"
                aria-selected={activeTab === tabId}
                onClick={() => setActiveTab(tabId)}
                className={`min-h-[40px] px-3 rounded-xl text-xs sm:text-sm font-medium transition-all whitespace-nowrap truncate border ${
                  activeTab === tabId
                    ? 'metallic-surface border-[var(--hairline-strong)] text-[var(--ink-primary)]'
                    : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* TAB 1: MODELS & ENGINE */}
          {activeTab === 'models' && (
            <div className="flex flex-col gap-5">
              {/* N1 / N2 Selection & Local OPFS Storage */}
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-5 flex flex-col gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--ink-primary)]">
                    {t.settings.modelsSection.activeModelTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
                    {t.settings.modelsSection.activeModelSubtitle}
                  </p>
                </div>

                {modelError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-700 dark:text-red-300"
                  >
                    {modelError}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {(['n1', 'n2'] as ModelId[]).map((id) => {
                    const spec = LOCAL_MODELS[id];
                    const selected = settings.selectedModel === id;
                    const modelStatus = installedModels[id];
                    const isTransferring = transferState?.modelId === id;
                    const percent =
                      isTransferring && transferState.total > 0
                        ? Math.min(100, Math.round((transferState.loaded / transferState.total) * 100))
                        : 0;
                    const tag =
                      id === 'n1' ? t.settings.modelsSection.n1Tag : t.settings.modelsSection.n2Tag;
                    const desc =
                      id === 'n1' ? t.settings.modelsSection.n1Desc : t.settings.modelsSection.n2Desc;

                    return (
                      <div
                        key={id}
                        className={`p-4 rounded-xl border transition-all flex flex-col justify-between gap-3 ${
                          selected
                            ? 'metallic-surface border-[var(--ink-primary)]'
                            : 'bg-[var(--surface-recessed)]/50 border-[var(--hairline)]'
                        }`}
                      >
                        <div className="flex flex-col gap-2">
                          <div className="flex items-start justify-between gap-2">
                            <div>
                              <p className="text-xs font-medium text-[var(--ink-muted)]">{tag}</p>
                              <p className="font-display text-base font-semibold text-[var(--ink-primary)] mt-0.5">
                                {spec.name} · {spec.quantization}
                              </p>
                              <p className="text-xs font-mono-tabular text-[var(--ink-muted)] mt-0.5">
                                {spec.filename} · {formatBytes(spec.exactBytes, language)}
                              </p>
                            </div>

                            <button
                              type="button"
                              onClick={() => void handleSelectModel(id)}
                              aria-pressed={selected}
                              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium shrink-0 border transition-colors ${
                                selected
                                  ? 'bg-[var(--accent-fill)] text-[var(--accent-ink)] border-transparent'
                                  : 'border-[var(--hairline-strong)] text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)]'
                              }`}
                            >
                              {selected
                                ? t.settings.modelsSection.selectedBadge
                                : t.settings.modelsSection.selectModel}
                            </button>
                          </div>

                          <p className="text-xs text-[var(--ink-secondary)] leading-relaxed">
                            {desc}
                          </p>

                          <p className="text-[11px] font-medium text-[var(--ink-muted)]">
                            {modelStatus.loadedInRam
                              ? t.settings.modelsSection.loadedInRamBadge
                              : modelStatus.installed
                              ? `${t.settings.modelsSection.installedBadge} · ${formatBytes(
                                  modelStatus.sizeBytes,
                                  language
                                )}`
                              : t.settings.modelsSection.notInstalledBadge}
                          </p>
                        </div>

                        {isTransferring ? (
                          <div className="flex flex-col gap-2 pt-2 border-t border-[var(--hairline)]">
                            <div className="flex items-center justify-between text-xs text-[var(--ink-secondary)] tabular-nums">
                              <span>{t.settings.modelsSection.downloading}</span>
                              <span className="font-mono-tabular">{percent}%</span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[var(--surface-recessed)] overflow-hidden">
                              <div
                                className="h-full bg-[var(--ink-primary)] transition-all"
                                style={{ width: `${percent}%` }}
                              />
                            </div>
                            {downloadAbortRef.current && (
                              <button
                                type="button"
                                onClick={() => downloadAbortRef.current?.abort()}
                                className="self-start text-xs text-[var(--ink-muted)] hover:text-[var(--ink-primary)]"
                              >
                                {t.settings.modelsSection.cancelDownload}
                              </button>
                            )}
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--hairline)]">
                            <input
                              ref={(el) => {
                                importInputRefs.current[id] = el;
                              }}
                              type="file"
                              accept=".gguf"
                              className="hidden"
                              onChange={(e) => {
                                const file = e.target.files?.[0];
                                if (file) {
                                  void handleImportGguf(id, file);
                                  e.target.value = '';
                                }
                              }}
                            />

                            {!modelStatus.installed ? (
                              <>
                                <button
                                  type="button"
                                  disabled={transferState !== null}
                                  onClick={() => void handleDownloadModel(id)}
                                  className="min-h-[38px] px-3 rounded-lg bg-[var(--accent-fill)] text-[var(--accent-ink)] text-xs font-medium hover:opacity-90 disabled:opacity-40"
                                >
                                  {t.settings.modelsSection.downloadModel}
                                </button>
                                <button
                                  type="button"
                                  disabled={transferState !== null}
                                  onClick={() => importInputRefs.current[id]?.click()}
                                  className="min-h-[38px] px-3 rounded-lg border border-[var(--hairline-strong)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] flex items-center gap-1.5 disabled:opacity-40"
                                >
                                  <UploadIcon size={13} />
                                  <span>{t.settings.modelsSection.importGguf}</span>
                                </button>
                              </>
                            ) : (
                              <>
                                {modelStatus.loadedInRam && (
                                  <button
                                    type="button"
                                    disabled={isGenerating}
                                    onClick={() => void handleUnloadRam()}
                                    className="min-h-[38px] px-3 rounded-lg border border-[var(--hairline-strong)] text-xs font-medium text-[var(--ink-primary)] hover:bg-[var(--surface-elevated)] disabled:opacity-40"
                                  >
                                    {t.settings.modelsSection.unloadRam}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={isGenerating}
                                  onClick={() => void handleRemoveModel(id)}
                                  className="min-h-[38px] px-3 rounded-lg border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-500/10 flex items-center gap-1.5 disabled:opacity-40"
                                >
                                  <TrashIcon size={13} />
                                  <span>{t.settings.modelsSection.removeModel}</span>
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Built-In Embedded llama.cpp Engine Verification & Optional External Mode */}
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-5 flex flex-col gap-4">
                <div className="flex flex-wrap sm:flex-nowrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-semibold text-[var(--ink-primary)]">
                      {t.settings.modelsSection.runtimeModeTitle}
                    </h2>
                    <p className="text-xs text-[var(--ink-secondary)] mt-1">
                      {t.settings.modelsSection.runtimeModeHint}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleProbe()}
                    disabled={probing}
                    className="min-h-[40px] px-4 rounded-xl bg-[var(--accent-fill)] text-[var(--accent-ink)] text-xs font-medium hover:opacity-90 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    {probing
                      ? t.settings.modelsSection.verifyingEngine
                      : t.settings.modelsSection.verifyEngine}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)]">
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ runtimeMode: 'embedded' })}
                    aria-pressed={settings.runtimeMode === 'embedded'}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-medium transition-all border ${
                      settings.runtimeMode === 'embedded'
                        ? 'metallic-surface border-[var(--hairline-strong)] text-[var(--ink-primary)]'
                        : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {t.settings.modelsSection.runtimeModeEmbedded}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSettings({ runtimeMode: 'external' })}
                    aria-pressed={settings.runtimeMode === 'external'}
                    className={`min-h-[40px] px-3 rounded-lg text-xs font-medium transition-all border ${
                      settings.runtimeMode === 'external'
                        ? 'metallic-surface border-[var(--hairline-strong)] text-[var(--ink-primary)]'
                        : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {t.settings.modelsSection.runtimeModeExternal}
                  </button>
                </div>

                {healthResult && (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 ${
                      healthResult.reachable
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                        : 'border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300'
                    }`}
                  >
                    <span className="font-medium">
                      {healthResult.reachable
                        ? t.settings.modelsSection.statusConnected
                        : t.settings.modelsSection.statusOffline}{' '}
                      · {healthResult.statusText}
                    </span>
                    <span className="font-mono-tabular">
                      {healthResult.detectedModel
                        ? `${t.settings.modelsSection.detectedModel}: ${healthResult.detectedModel}`
                        : healthResult.endpoint}
                    </span>
                  </div>
                )}

                {settings.runtimeMode === 'embedded' && !isMultiThreadActive() && (
                  <p className="rounded-xl border border-[var(--hairline)] bg-[var(--surface-recessed)]/70 px-3.5 py-2.5 text-xs text-[var(--ink-secondary)] leading-relaxed">
                    {t.settings.modelsSection.singleThreadNotice}
                  </p>
                )}

                {settings.runtimeMode === 'external' && (
                  <div className="pt-3 border-t border-[var(--hairline)] flex flex-col gap-3">
                    <div>
                      <p className="text-xs font-semibold text-[var(--ink-primary)]">
                        {t.settings.modelsSection.endpointTitle}
                      </p>
                      <p className="text-xs text-[var(--ink-secondary)] mt-0.5">
                        {t.settings.modelsSection.endpointHint}
                      </p>
                    </div>

                    <input
                      type="url"
                      dir="ltr"
                      value={settings.llamaEndpoint}
                      onChange={(e) => onUpdateSettings({ llamaEndpoint: e.target.value })}
                      aria-label={t.settings.modelsSection.endpointTitle}
                      className="h-11 px-3.5 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline-strong)] font-mono-tabular text-xs sm:text-sm text-[var(--ink-primary)] focus:outline-none focus:border-[var(--ink-primary)]"
                    />

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="text-xs font-semibold text-[var(--ink-primary)] flex items-center gap-1.5">
                          <CpuIcon size={14} />
                          {t.settings.modelsSection.termuxCommandTitle}
                        </span>
                        <button
                          type="button"
                          onClick={handleCopyCommand}
                          className="min-h-[34px] px-2.5 rounded-lg border border-[var(--hairline)] text-xs text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-1.5"
                        >
                          {copiedCmd ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
                          <span>
                            {copiedCmd
                              ? t.settings.modelsSection.commandCopied
                              : t.settings.modelsSection.copyCommand}
                          </span>
                        </button>
                      </div>
                      <pre
                        dir="ltr"
                        className="p-3 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] font-mono-tabular text-[11px] sm:text-xs text-[var(--ink-primary)] overflow-x-auto"
                      >
                        {termuxCommand}
                      </pre>
                    </div>
                  </div>
                )}
              </section>

              {/* Conservative RAM & CPU Parameters */}
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-5 flex flex-col gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--ink-primary)]">
                    {t.settings.modelsSection.ramBudgetTitle}
                  </h2>
                  <p className="text-xs text-[var(--ink-secondary)] mt-1">
                    {t.settings.modelsSection.ramBudgetDesc}
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                    <span>{t.settings.modelsSection.threads}</span>
                    <select
                      value={settings.threads}
                      onChange={(e) => onUpdateSettings({ threads: Number(e.target.value) })}
                      className="h-10 px-3 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] text-sm font-mono-tabular text-[var(--ink-primary)]"
                    >
                      {[2, 4, 6].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                    <span>{t.settings.modelsSection.contextSize}</span>
                    <select
                      value={settings.contextSize}
                      onChange={(e) => onUpdateSettings({ contextSize: Number(e.target.value) })}
                      className="h-10 px-3 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] text-sm font-mono-tabular text-[var(--ink-primary)]"
                    >
                      {[1024, 2048, 4096].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                    <span>{t.settings.modelsSection.batchSize}</span>
                    <select
                      value={settings.batchSize}
                      onChange={(e) => onUpdateSettings({ batchSize: Number(e.target.value) })}
                      className="h-10 px-3 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] text-sm font-mono-tabular text-[var(--ink-primary)]"
                    >
                      {[128, 256, 512].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                    <span>{t.settings.modelsSection.maxTokens}</span>
                    <select
                      value={settings.maxOutputTokens}
                      onChange={(e) => onUpdateSettings({ maxOutputTokens: Number(e.target.value) })}
                      className="h-10 px-3 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] text-sm font-mono-tabular text-[var(--ink-primary)]"
                    >
                      {[96, 128, 256, 512, 768, 1024].map((v) => (
                        <option key={v} value={v}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                    <span>
                      {t.settings.modelsSection.temperature} ({settings.temperature.toFixed(1)})
                    </span>
                    <input
                      type="range"
                      min="0"
                      max="1"
                      step="0.1"
                      value={settings.temperature}
                      onChange={(e) => onUpdateSettings({ temperature: Number(e.target.value) })}
                      className="h-10 accent-[var(--ink-primary)]"
                    />
                  </label>
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: PERSISTENT LOCAL MEMORY */}
          {activeTab === 'memory' && (
            <div className="flex flex-col gap-5">
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-5 flex flex-col gap-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h2 className="font-display text-base font-semibold text-[var(--ink-primary)]">
                      {t.settings.memorySection.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
                      {t.settings.memorySection.subtitle}
                    </p>
                  </div>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {t.settings.memorySection.memorySavedNotice}
                  </span>
                </div>

                {/* Toggle memory inclusion */}
                <label className="flex items-center justify-between gap-4 p-3.5 rounded-xl bg-[var(--surface-recessed)]/70 border border-[var(--hairline)] cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-[var(--ink-primary)]">
                      {t.settings.memorySection.includeInChat}
                    </p>
                    <p className="text-xs text-[var(--ink-secondary)]">
                      {t.settings.memorySection.includeInChatDesc}
                    </p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.includeMemoryInContext}
                    onChange={(e) => onUpdateSettings({ includeMemoryInContext: e.target.checked })}
                    className="w-5 h-5 accent-[var(--ink-primary)] shrink-0"
                  />
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                    <span>{t.settings.memorySection.nameLabel}</span>
                    <input
                      type="text"
                      value={memory.name}
                      onChange={(e) => onUpdateMemory({ ...memory, name: e.target.value })}
                      placeholder={t.settings.memorySection.namePlaceholder}
                      className="h-11 px-3.5 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--ink-primary)]"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--ink-secondary)]">
                    <span>{t.settings.memorySection.topicLabel}</span>
                    <input
                      type="text"
                      value={memory.interestingTopic}
                      onChange={(e) => onUpdateMemory({ ...memory, interestingTopic: e.target.value })}
                      placeholder={t.settings.memorySection.topicPlaceholder}
                      className="h-11 px-3.5 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--ink-primary)]"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--ink-secondary)] sm:col-span-2">
                    <span>{t.settings.memorySection.selfDescLabel}</span>
                    <textarea
                      rows={2}
                      value={memory.selfDescription}
                      onChange={(e) => onUpdateMemory({ ...memory, selfDescription: e.target.value })}
                      placeholder={t.settings.memorySection.selfDescPlaceholder}
                      className="p-3.5 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--ink-primary)]"
                    />
                  </label>

                  <label className="flex flex-col gap-1.5 text-xs font-medium text-[var(--ink-secondary)] sm:col-span-2">
                    <span>{t.settings.memorySection.charLabel}</span>
                    <input
                      type="text"
                      value={memory.generalCharacteristic}
                      onChange={(e) =>
                        onUpdateMemory({ ...memory, generalCharacteristic: e.target.value })
                      }
                      placeholder={t.settings.memorySection.charPlaceholder}
                      className="h-11 px-3.5 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] text-sm text-[var(--ink-primary)] placeholder:text-[var(--ink-muted)] focus:outline-none focus:border-[var(--ink-primary)]"
                    />
                  </label>
                </div>

                {/* Additional Personal Context Items */}
                <div className="pt-3 border-t border-[var(--hairline)] flex flex-col gap-3">
                  <h3 className="text-xs font-semibold text-[var(--ink-primary)]">
                    {t.settings.memorySection.additionalTitle}
                  </h3>

                  {memory.additionalContext.length > 0 && (
                    <div className="divide-y divide-[var(--hairline)] rounded-xl border border-[var(--hairline)] overflow-hidden">
                      {memory.additionalContext.map((item) => (
                        <div
                          key={item.id}
                          className="px-3.5 py-2.5 bg-[var(--surface-recessed)]/50 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <span className="text-xs font-semibold text-[var(--ink-primary)]">
                              {item.label}:{' '}
                            </span>
                            <span className="text-xs text-[var(--ink-secondary)] break-words">
                              {item.value}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateMemory({
                                ...memory,
                                additionalContext: memory.additionalContext.filter(
                                  (m) => m.id !== item.id
                                ),
                              })
                            }
                            aria-label={`${t.settings.memorySection.deleteNote}: ${item.label}`}
                            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-lg text-[var(--ink-muted)] hover:text-red-600 dark:hover:text-red-400"
                          >
                            <TrashIcon size={14} />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={handleAddMemoryItem} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
                    <input
                      type="text"
                      value={newLabel}
                      onChange={(e) => setNewLabel(e.target.value)}
                      placeholder={t.settings.memorySection.addNoteLabel}
                      className="sm:col-span-2 h-10 px-3 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] text-xs sm:text-sm text-[var(--ink-primary)]"
                    />
                    <input
                      type="text"
                      value={newValue}
                      onChange={(e) => setNewValue(e.target.value)}
                      placeholder={t.settings.memorySection.addNoteValue}
                      className="sm:col-span-2 h-10 px-3 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] text-xs sm:text-sm text-[var(--ink-primary)]"
                    />
                    <button
                      type="submit"
                      disabled={!newLabel.trim() || !newValue.trim()}
                      className="min-h-[40px] px-3 rounded-xl bg-[var(--accent-fill)] text-[var(--accent-ink)] text-xs font-medium disabled:opacity-40 whitespace-nowrap"
                    >
                      {t.settings.memorySection.addNoteBtn}
                    </button>
                  </form>
                </div>

                <div className="pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-[var(--ink-muted)] space-y-0.5">
                    <p className="font-semibold text-[var(--ink-secondary)]">
                      {t.settings.memorySection.distinctionTitle}
                    </p>
                    <p>{t.settings.memorySection.distinction1}</p>
                    <p>{t.settings.memorySection.distinction2}</p>
                    <p>{t.settings.memorySection.distinction3}</p>
                  </div>

                  <button
                    type="button"
                    onClick={handleClearMemory}
                    className="min-h-[40px] px-4 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-500/10"
                  >
                    {confirmClearMem
                      ? t.settings.memorySection.confirmClearMemory
                      : t.settings.memorySection.clearAllMemory}
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: APPEARANCE & LANGUAGE */}
          {activeTab === 'appearance' && (
            <div className="flex flex-col gap-5">
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-5 flex flex-col gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--ink-primary)]">
                    {t.settings.appearanceSection.themeTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
                    {t.settings.appearanceSection.themeDesc}
                  </p>
                </div>

                <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)]">
                  {(
                    [
                      ['auto', t.settings.appearanceSection.themeAuto],
                      ['light', t.settings.appearanceSection.themeLight],
                      ['dark', t.settings.appearanceSection.themeDark],
                    ] as const
                  ).map(([mode, label]) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangeTheme(mode)}
                      aria-pressed={theme === mode}
                      className={`min-h-[42px] px-3 rounded-lg text-xs sm:text-sm font-medium transition-all border ${
                        theme === mode
                          ? 'metallic-surface border-[var(--hairline-strong)] text-[var(--ink-primary)]'
                          : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-5 flex flex-col gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--ink-primary)]">
                    {t.settings.appearanceSection.languageTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1">
                    {t.settings.appearanceSection.languageDesc}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-1.5 p-1.5 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)]">
                  <button
                    type="button"
                    onClick={() => onChangeLanguage('en')}
                    aria-pressed={language === 'en'}
                    className={`min-h-[44px] px-4 rounded-lg text-xs sm:text-sm font-medium transition-all border ${
                      language === 'en'
                        ? 'metallic-surface border-[var(--hairline-strong)] text-[var(--ink-primary)]'
                        : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {t.settings.appearanceSection.langEnglish}
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeLanguage('ar')}
                    aria-pressed={language === 'ar'}
                    className={`min-h-[44px] px-4 rounded-lg text-xs sm:text-sm font-medium transition-all border ${
                      language === 'ar'
                        ? 'metallic-surface border-[var(--hairline-strong)] text-[var(--ink-primary)]'
                        : 'border-transparent text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]'
                    }`}
                  >
                    {t.settings.appearanceSection.langArabic}
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* TAB 4: SEARCH & PRIVACY */}
          {activeTab === 'privacy' && (
            <div className="flex flex-col gap-5">
              <section className="rounded-2xl border border-[var(--hairline)] bg-[var(--surface-panel)] p-5 flex flex-col gap-4">
                <div>
                  <h2 className="font-display text-base font-semibold text-[var(--ink-primary)]">
                    {t.settings.privacySection.accountFreeTitle}
                  </h2>
                  <p className="text-xs sm:text-sm text-[var(--ink-secondary)] mt-1 leading-relaxed">
                    {t.settings.privacySection.accountFreeDesc}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--hairline)]">
                  <h3 className="text-sm font-semibold text-[var(--ink-primary)]">
                    {t.settings.privacySection.syncTitle}
                  </h3>
                  <p className="text-xs text-[var(--ink-secondary)] mt-1">
                    {t.settings.privacySection.syncDesc}
                  </p>
                </div>

                <div className="pt-3 border-t border-[var(--hairline)] flex flex-col gap-2">
                  <label className="flex flex-col gap-1.5">
                    <span className="text-sm font-semibold text-[var(--ink-primary)]">
                      {t.settings.privacySection.searchKeyTitle}
                    </span>
                    <span className="text-xs text-[var(--ink-secondary)]">
                      {t.settings.privacySection.searchKeyDesc}
                    </span>
                    <input
                      type="password"
                      dir="ltr"
                      value={settings.searchApiKey}
                      onChange={(e) => onUpdateSettings({ searchApiKey: e.target.value })}
                      placeholder={t.settings.privacySection.searchKeyPlaceholder}
                      className="mt-1 h-11 px-3.5 rounded-xl bg-[var(--surface-recessed)] border border-[var(--hairline)] font-mono-tabular text-xs sm:text-sm text-[var(--ink-primary)]"
                    />
                  </label>
                </div>

                <div className="pt-3 border-t border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold text-red-600 dark:text-red-400">
                      {t.settings.privacySection.dangerZoneTitle}
                    </h3>
                    {deleteAllDone && (
                      <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
                        {t.settings.privacySection.deleteAllDone}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDeleteAll()}
                    className="min-h-[44px] px-4 rounded-xl border border-red-500/35 text-red-600 dark:text-red-400 text-xs font-medium hover:bg-red-500/10"
                  >
                    {confirmDeleteAll
                      ? t.settings.privacySection.deleteAllConfirm
                      : t.settings.privacySection.deleteAllData}
                  </button>
                </div>
              </section>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
