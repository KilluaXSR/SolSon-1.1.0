# SolSon AI 1.1.0 — Dependencies & Native Engine Pins

## External Native Dependencies (Not Vendored in Source Archive)

Native C/C++ repositories are intentionally excluded by `.gitignore` and fetched reproducibly via `scripts/`.

### 1. `llama.cpp` (Text Inference + Multimodal `mtmd`/`clip` Vision)
- **Repository**: `https://github.com/ggml-org/llama.cpp`
- **Pinned Tag**: `b13267`
- **Pinned Commit**: `fe1563f36b91a9c99b99e1a347e43edde8e5f880`
- **Fetch Archive**: `https://github.com/ggml-org/llama.cpp/archive/fe1563f36b91a9c99b99e1a347e43edde8e5f880.tar.gz`
- **Metadata File**: `inference-native/LLAMA_CPP_COMMIT.txt`
- **Fetch Script**: `scripts/fetch-llama-cpp.sh`
- **Target Path**: `inference-native/src/main/cpp/llama.cpp`
- **JNI Compatibility Notes**:
  - `solson_llama_jni.cpp` and `solson_vision_jni.cpp` target the `llama.cpp` `b13267` API (`llama_process(ctx, LLAMA_PROCESS_TYPE_DECODE, batch)` and `common_batch`).
  - Vision additionally requires `tools/mtmd/{mtmd.h, mtmd.cpp, mtmd-helper.h, mtmd-helper.cpp, clip.cpp}` to exist inside the fetched tree.
  - **Unverified at compile/link time**: no NDK/CMake toolchain was available in the export environment.

### 2. `stable-diffusion.cpp` (Local Image Generation)
- **Repository**: `https://github.com/leejet/stable-diffusion.cpp`
- **Pinned Commit**: **UNPINNED (BLOCKER — owner must supply a verified 40-char Git SHA)**
  - No verified literal commit SHA was fabricated.
  - `scripts/fetch-sd-cpp.sh` intentionally rejects floating branches such as `master` and exits unless `SD_CPP_COMMIT=<40-char-sha>` (or `--commit <sha>`) is supplied.
- **Fetch Script**: `scripts/fetch-sd-cpp.sh`
- **Target Path**: `inference-native/src/main/cpp/stable-diffusion.cpp`
- **Known Integration / Compatibility Concerns**:
  1. `CMakeLists.txt` reuses the existing `ggml` target provided by `llama.cpp` `b13267`. You must verify that the chosen `stable-diffusion.cpp` commit builds cleanly against that `ggml` API version (or resolve any `ggml` CMake target / symbol divergence).
  2. `solson_sd_jni.cpp` uses `sd_ctx_params_t`, `sd_img_gen_params_t`, `sd_sample_params_t`, `sd_tiling_params_t`, and `sd_set_progress_callback(cb, data)` — confirm exact field compatibility with your chosen commit.
  3. Upstream `sd_progress_cb_t` returns `void` (no mid-step abort return value), so `solson_sd_jni.cpp` checks `g_sd_abort` before starting generation rather than aborting inside an individual diffusion step.
  4. When cloning via `scripts/fetch-sd-cpp.sh`, `git` is preferred so recursive submodules (`ggml`, etc.) are populated; the tarball fallback warns if `ggml/CMakeLists.txt` is missing.

## Gradle / Maven Dependencies (`gradle/libs.versions.toml`)

### Plugins
| Alias | ID | Version |
| --- | --- | --- |
| `android-application` | `com.android.application` | `8.7.3` |
| `android-library` | `com.android.library` | `8.7.3` |
| `kotlin-android` | `org.jetbrains.kotlin.android` | `2.0.21` |
| `kotlin-jvm` | `org.jetbrains.kotlin.jvm` | `2.0.21` |
| `kotlin-compose` | `org.jetbrains.kotlin.plugin.compose` | `2.0.21` |
| `kotlin-serialization` | `org.jetbrains.kotlin.plugin.serialization` | `2.0.21` |
| `ksp` | `com.google.devtools.ksp` | `2.0.21-1.0.28` |

### Libraries
| Group / Artifact | Version |
| --- | --- |
| `androidx.core:core-ktx` | `1.15.0` |
| `androidx.appcompat:appcompat` | `1.7.0` |
| `androidx.activity:activity-compose` | `1.9.3` |
| `androidx.lifecycle:lifecycle-runtime-ktx` / `runtime-compose` / `viewmodel-compose` | `2.8.7` |
| `androidx.navigation:navigation-compose` | `2.8.5` |
| `androidx.browser:browser` | `1.8.0` |
| `androidx.compose:compose-bom` (ui, graphics, tooling, preview, material3, foundation) | `2024.12.01` |
| `androidx.room:room-runtime` / `room-ktx` / `room-compiler` / `room-testing` | `2.6.1` |
| `androidx.datastore:datastore-preferences` | `1.1.1` |
| `androidx.work:work-runtime-ktx` | `2.10.0` |
| `com.squareup.okhttp3:okhttp` / `mockwebserver` | `4.12.0` |
| `org.jetbrains.kotlinx:kotlinx-coroutines-core` / `android` / `test` | `1.9.0` |
| `org.jetbrains.kotlinx:kotlinx-serialization-json` | `1.7.3` |
| `junit:junit` | `4.13.2` |
| `androidx.test.ext:junit` | `1.2.1` |

## Runtime-Only Downloads (Not Included in Archive)
- LLM GGUF model weights (downloaded in-app over HTTPS with SHA-256 verification or imported locally by the user).
- Vision model & `mmproj` projector weights (imported/managed separately).
- Stable Diffusion model weights (imported/managed separately).
- Optional Brave Search API key (supplied by user at runtime; stored encrypted via Android Keystore AES-256-GCM; never included in source).

## Generated Artifacts Not Yet Present
- `core-database/schemas/` JSON schema files: configured via KSP (`arg("room.schemaLocation", "$projectDir/schemas")`) in `core-database/build.gradle.kts`, `exportSchema = true`, but not yet generated because KSP/Gradle has not executed in the export container.
