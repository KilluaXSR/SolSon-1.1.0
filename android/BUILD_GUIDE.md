# SolSon AI 1.1.0 — Build Guide

> Note: This project has **not** been compiled with Gradle/NDK inside the source-export container (no JDK, Gradle, Android SDK/NDK, `cmake`, `clang++`, or `adb` were available). Perform the steps below on a properly equipped workstation.

## Required Toolchain

| Tool | Required Version / Setting | Source |
| --- | --- | --- |
| JDK | **17** (`sourceCompatibility` / `targetCompatibility` / `jvmTarget`) | `app/build.gradle.kts`, `inference-native/build.gradle.kts`, `core-database/build.gradle.kts` |
| Gradle (Wrapper) | **8.10.2** (`gradle-8.10.2-bin.zip`) | `gradle/wrapper/gradle-wrapper.properties` |
| Android Gradle Plugin | **8.7.3** | `gradle/libs.versions.toml` |
| Kotlin / KSP | **2.0.21** / **2.0.21-1.0.28** | `gradle/libs.versions.toml` |
| Android SDK | `compileSdk = 35`, `targetSdk = 35`, `minSdk = 29` | `app/build.gradle.kts` |
| Android NDK | **27.2.12479018** | `app/build.gradle.kts`, `inference-native/build.gradle.kts` |
| CMake | **3.22.1** | `inference-native/build.gradle.kts`, `CMakeLists.txt` |
| Supported ABI | **`arm64-v8a`** only | `CMakeLists.txt` fails loudly on any other ABI |
| App Version | `applicationId = "com.solson.app"`, `versionCode = 2`, `versionName = "1.1.0"` | `app/build.gradle.kts` |

## Native Build Flags Configured

`inference-native/build.gradle.kts` configures CMake with:
- `-DCMAKE_BUILD_TYPE=Release`
- `-DANDROID_STL=c++_shared`
- `-DANDROID_SUPPORT_FLEXIBLE_PAGE_SIZES=ON`
- `-DCMAKE_SHARED_LINKER_FLAGS=-Wl,-z,max-page-size=16384` (16 KB ELF LOAD alignment)
- `packaging.jniLibs.useLegacyPackaging = false`
- `-DBUILD_SHARED_LIBS=ON`
- `-DLLAMA_BUILD_COMMON=ON`, `-DLLAMA_BUILD_APP=OFF`, `-DLLAMA_BUILD_TESTS=OFF`, `-DLLAMA_BUILD_EXAMPLES=OFF`, `-DLLAMA_BUILD_TOOLS=OFF`, `-DLLAMA_OPENSSL=OFF`, `-DLLAMA_SUBPROCESS=OFF`
- `-DGGML_NATIVE=OFF`, `-DGGML_BACKEND_DL=OFF`, `-DGGML_CPU_ALL_VARIANTS=OFF`, `-DGGML_CPU_KLEIDIAI=ON`, `-DGGML_OPENMP=ON`, `-DGGML_LLAMAFILE=OFF`
- `-DSD_BUILD_SHARED_LIBS=ON`, `-DSD_BUILD_EXAMPLES=OFF`

Optional strictness options in `inference-native/src/main/cpp/CMakeLists.txt`:
- `-DSOLSON_REQUIRE_MTMD=ON`: fail CMake configure if `llama.cpp/tools/mtmd` sources are incomplete.
- `-DSOLSON_REQUIRE_SD=ON`: fail CMake configure if `stable-diffusion.cpp` sources are missing.

## Step 1: Fetch External Native Sources

Run from the `android/` directory:

```bash
# 1. Fetch pinned llama.cpp (tag b13267, commit fe1563f36b91a9c99b99e1a347e43edde8e5f880)
./scripts/fetch-llama-cpp.sh

# 2. Fetch pinned stable-diffusion.cpp (REQUIRED: supply a verified 40-char commit SHA)
# Floating branches such as "master" are intentionally rejected by the script.
SD_CPP_COMMIT=<40-char-sha> ./scripts/fetch-sd-cpp.sh
```

Alternatively, pass pre-fetched local directories via CMake arguments:
`-DLLAMA_CPP_DIR=/path/to/llama.cpp` and `-DSD_CPP_DIR=/path/to/stable-diffusion.cpp`.

> Note: AI model weights (`.gguf`, `.safetensors`, etc.) are **not** bundled with the project or APK. They are downloaded or imported separately inside the app.

## Step 2: Run Pure-JVM Unit Tests

```bash
./gradlew testDebugUnitTest --stacktrace
```

This runs the 10 JUnit test files (65 `@Test` methods) across `:core:database`, `:core:experience-api`, `:core:model`, `:core:resources`, `:core:settings`, `:feature:model-manager`, and `:feature:web-search`.

## Step 3: Build APKs

```bash
# Debug APK (no minification)
./gradlew :app:assembleDebug --stacktrace

# Release APK (R8 minification + resource shrinking enabled)
./gradlew :app:assembleRelease --stacktrace
```

To force CMake to fail loudly if `mtmd` or `stable-diffusion.cpp` are absent, pass `-DSOLSON_REQUIRE_MTMD=ON` and `-DSOLSON_REQUIRE_SD=ON` via Gradle/CMake configuration.

### Release Signing Note
No keystores or `keystore.properties` files are included in this archive. Configure your own signing config locally before shipping a signed release APK.

## Step 4: Verify 16 KB Page-Size Alignment

```bash
unzip -l app/build/outputs/apk/release/app-release-unsigned.apk | grep 'lib/arm64-v8a/'
# Extract the .so files into a temp dir, then inspect ELF LOAD segment alignment:
$ANDROID_HOME/ndk/27.2.12479018/toolchains/llvm/prebuilt/*/bin/llvm-readelf -l <extracted_dir>/*.so | grep -E 'File:|LOAD|Align'
```

Confirm all packaged `arm64-v8a` shared libraries report `Align` >= `0x4000` (16384 bytes).

## Step 5: Install & Smoke Test on Device (e.g. Realme RMX3834, Android 15, 4 GB RAM)

```bash
adb install -r app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb logcat | grep -E 'SolSon|AndroidRuntime|libc|DEBUG|lowmemorykiller'
```

## Gradle Memory Configuration

`gradle.properties` sets `org.gradle.daemon=false`, `org.gradle.parallel=true`, `org.gradle.workers.max=2`, `org.gradle.caching=true`, and `org.gradle.jvmargs=-Xmx3072m -XX:MaxMetaspaceSize=768m -Dfile.encoding=UTF-8`. Adjust locally if your build host has more or less RAM.
