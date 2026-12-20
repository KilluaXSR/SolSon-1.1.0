# SolSon AI 1.1.0 (Android)

SolSon AI is a local-first, privacy-focused Android AI application targeting `arm64-v8a` devices (designed with tight memory budgets such as Realme RMX3834, Android 15, 4 GB physical RAM in mind). It combines on-device LLM inference, optional multimodal vision inference, optional local image generation, voice input, local media management, persistent memory, optional Brave web search, and full English/Arabic (RTL) localization.

## Architecture Overview

SolSon AI uses **two independent presentation systems** that share application-scoped backend services without sharing UI modules:

- **Fiber (`:experience:fiber`)**: Independent visual identity, navigation, layouts, iconography, animations, and resource-aware presentation built strictly against UI-free contracts in `:core:experience-api`. It has zero dependencies on Classic `:feature:*` modules and never receives raw secrets (only `braveSearchConfigured: Boolean`).
- **Classic (`:feature:*`)**: Separate, complete interface system preserving the original screens, layouts, and controls (`:feature:chat`, `:feature:media`, `:feature:memory`, `:feature:model-manager`, `:feature:settings`, `:feature:web-search`).
- **`:app` adapter & lifecycle host**: Bridges shared application services (`SharedImageGenService`, `SharedVisionService`, `SharedVoiceService`, `SharedAttachmentService`, `WorkloadCoordinator`, repositories, Room DB, and `inferenceEngine`) to both Fiber and Classic. Active inference jobs are owned outside either UI tree, so switching presentation systems does not cancel active inference.
- **Startup migration policy**: Clean installs default to `FIBER`; upgrades with existing preferences or database preserve `CLASSIC`; explicit or unknown stored values are never overwritten.

## Module Structure

```text
android/
├── app/                     # Android application entry point, ViewModel, Fiber adapter, shared services
├── core-model/              # Pure domain models, prompt context builder, output sanitizer
├── core-ui/                 # Shared base UI helpers for Classic
├── core-database/           # Room database v2 (entities, DAOs, MIGRATION_1_2, contract tests)
├── core-settings/           # DataStore preferences & Android Keystore AES-256-GCM credential cipher
├── core-localization/       # English (values) and Arabic RTL (values-ar) string resources (315 keys)
├── core-resources/          # ResourceBudgetManager, TrimMemoryClassifier, WorkloadCoordinator
├── core-experience-api/     # UI-free DTOs and port contracts between :app and :experience:fiber
├── inference-api/           # Engine-agnostic inference, benchmark, and PerformanceAdvisor contracts
├── inference-native/        # JNI bridges & CMake build for llama.cpp, mtmd/clip, and stable-diffusion.cpp
├── experience-fiber/        # Independent Fiber experience UI
├── feature-chat/            # Classic chat screen and ChatCoordinator
├── feature-media/           # Classic media library and local image editing studio
├── feature-memory/          # Classic user profile & memory notes management
├── feature-model-manager/   # GGUF model catalog, resumable HTTPS downloader, local import/validation
├── feature-settings/        # Classic settings screen (theme, language, inference, offline mode)
├── feature-web-search/      # Optional Brave Search HTTP client (disabled in offline-only mode)
├── gradle/                  # Gradle Wrapper & libs.versions.toml version catalog
├── scripts/                 # Reproducible fetch scripts for llama.cpp and stable-diffusion.cpp
├── build.gradle.kts         # Root Gradle plugin declarations
├── settings.gradle.kts      # Module registry and directory mappings
├── gradle.properties        # Memory/build defaults
├── gradlew / gradlew.bat    # Gradle Wrapper scripts
└── .gitignore               # Excludes native vendor trees, weights, keystores, builds, temp files
```

## Key Capabilities

- **On-Device Text Inference**: `llama.cpp` JNI bridge (`solson_llama`) with streaming progress, cancellation, KV-cache fallback reporting (`actualKvCacheType`), `ttftMs`, prompt truncation reporting (`truncated` / `droppedPromptTokens`), and live `VmRSS` vs peak `VmHWM` memory reporting.
- **Multimodal Vision**: `llama.cpp` `mtmd`/`clip` JNI bridge (`solson_vision`) with frame/dimension bounds checks, memory-safe buffer handling, and explicit compatibility gating.
- **Local Image Generation**: `stable-diffusion.cpp` JNI bridge (`solson_sd`) with step progress callbacks, cancellation flag handling, and output bounds validation. Requires supplying a verified `SD_CPP_COMMIT` SHA before fetching native sources (see `DEPENDENCIES.md`).
- **Model Management**: Resumable HTTP Range downloader with `If-Range`/`ETag` checks, HTTPS-only enforcement for remote URLs (`followSslRedirects = false`), SHA-256 verification before atomic rename, `offlineOnlyMode` enforcement, and canonical-path/size-capped local file imports.
- **Voice, Memory, & Web Search**: On-device voice service (`Locale.forLanguageTag("ar")` safe), persistent Room profile/notes memory, and optional Brave Search API client gated by `offlineOnlyMode`.
- **Security & Privacy**: `allowBackup="false"`, explicit backup/data extraction exclusions, Android Keystore AES-256-GCM encrypted API key envelope (`enc_v1:`) without plaintext fallback, and no raw API key exposure to presentation layers.

## Opening the Project

1. Fetch pinned native dependencies first (see `BUILD_GUIDE.md` and `DEPENDENCIES.md`).
2. Open the `android/` directory directly in **Android Studio** (with JDK 17, Android SDK 35, NDK `27.2.12479018`, and CMake `3.22.1` installed).
3. Sync Gradle and configure `local.properties` (excluded from source delivery) with your local `sdk.dir`.

See `BUILD_GUIDE.md` for exact commands, `DEPENDENCIES.md` for pinned native commits and unresolved blockers, and `PROJECT_STATUS.md` for honest verification status.
