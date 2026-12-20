cmake_minimum_required(VERSION 3.22.1)

project("solson_llama" VERSION 1.0.0 LANGUAGES C CXX)

set(CMAKE_C_STANDARD 11)
set(CMAKE_C_STANDARD_REQUIRED ON)
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)

# Ensure 16 KB ELF LOAD segment alignment on all produced shared libraries
add_link_options(-Wl,-z,max-page-size=16384)

if(DEFINED ANDROID_ABI)
    if(ANDROID_ABI STREQUAL "arm64-v8a")
        set(GGML_SYSTEM_ARCH "ARM")
    else()
        message(FATAL_ERROR "SolSon only targets arm64-v8a, got: ${ANDROID_ABI}")
    endif()
endif()

if(DEFINED LLAMA_CPP_DIR AND EXISTS "${LLAMA_CPP_DIR}/CMakeLists.txt")
    set(LLAMA_SRC "${LLAMA_CPP_DIR}")
elseif(EXISTS "${CMAKE_CURRENT_LIST_DIR}/llama.cpp/CMakeLists.txt")
    set(LLAMA_SRC "${CMAKE_CURRENT_LIST_DIR}/llama.cpp")
else()
    message(FATAL_ERROR "llama.cpp b13267 source not found. Run ./scripts/fetch-llama-cpp.sh or pass -DLLAMA_CPP_DIR=...")
endif()
add_subdirectory("${LLAMA_SRC}" build-llama)

add_library(solson_llama SHARED
    solson_llama_jni.cpp
)

target_include_directories(solson_llama PRIVATE
    "${LLAMA_SRC}"
    "${LLAMA_SRC}/common"
    "${LLAMA_SRC}/include"
    "${LLAMA_SRC}/ggml/include"
    "${LLAMA_SRC}/ggml/src"
)

target_link_options(solson_llama PRIVATE -Wl,-z,max-page-size=16384)

target_link_libraries(solson_llama
    llama
    llama-common
    android
    log
)

# ---------------------------------------------------------------------------
# Strictness options for CI / release builds: fail loudly when enabled
# ---------------------------------------------------------------------------
option(SOLSON_REQUIRE_MTMD "Fail CMake configure if llama.cpp tools/mtmd sources are missing" OFF)
option(SOLSON_REQUIRE_SD "Fail CMake configure if stable-diffusion.cpp sources are missing" OFF)

# ---------------------------------------------------------------------------
# Optional Vision Engine target (llama.cpp multimodal mtmd)
# Built automatically when llama.cpp includes tools/mtmd/mtmd.h
# ---------------------------------------------------------------------------
set(MTMD_DIR "${LLAMA_SRC}/tools/mtmd")
if(EXISTS "${MTMD_DIR}/mtmd.h"
   AND EXISTS "${MTMD_DIR}/mtmd.cpp"
   AND EXISTS "${MTMD_DIR}/mtmd-helper.h"
   AND EXISTS "${MTMD_DIR}/mtmd-helper.cpp"
   AND EXISTS "${MTMD_DIR}/clip.cpp")
    message(STATUS "SolSon Vision: enabling solson_vision (mtmd found at ${MTMD_DIR})")
    add_library(solson_vision SHARED
        solson_vision_jni.cpp
        "${MTMD_DIR}/mtmd.cpp"
        "${MTMD_DIR}/mtmd-helper.cpp"
        "${MTMD_DIR}/clip.cpp"
    )
    target_include_directories(solson_vision PRIVATE
        "${LLAMA_SRC}"
        "${LLAMA_SRC}/common"
        "${LLAMA_SRC}/include"
        "${LLAMA_SRC}/ggml/include"
        "${MTMD_DIR}"
    )
    target_compile_definitions(solson_vision PRIVATE SOLSON_HAS_MTMD=1)
    target_link_options(solson_vision PRIVATE -Wl,-z,max-page-size=16384)
    target_link_libraries(solson_vision
        llama
        llama-common
        android
        log
    )
elseif(SOLSON_REQUIRE_MTMD)
    message(FATAL_ERROR "SOLSON_REQUIRE_MTMD=ON but required mtmd files are missing in ${MTMD_DIR} (need mtmd.h, mtmd.cpp, mtmd-helper.h, mtmd-helper.cpp, clip.cpp).")
else()
    message(WARNING "SolSon Vision: mtmd sources incomplete or missing in ${MTMD_DIR}; solson_vision target skipped.")
endif()

# ---------------------------------------------------------------------------
# Optional Local Image Generation target (stable-diffusion.cpp)
# Run SD_CPP_COMMIT=<40-char-sha> ./scripts/fetch-sd-cpp.sh or pass -DSD_CPP_DIR=...
# ---------------------------------------------------------------------------
if(DEFINED SD_CPP_DIR AND EXISTS "${SD_CPP_DIR}/CMakeLists.txt")
    set(SD_SRC "${SD_CPP_DIR}")
elseif(EXISTS "${CMAKE_CURRENT_LIST_DIR}/stable-diffusion.cpp/CMakeLists.txt")
    set(SD_SRC "${CMAKE_CURRENT_LIST_DIR}/stable-diffusion.cpp")
else()
    set(SD_SRC "")
endif()

if(NOT SD_SRC STREQUAL "")
    if(NOT EXISTS "${SD_SRC}/stable-diffusion.h")
        message(FATAL_ERROR "stable-diffusion.cpp directory ${SD_SRC} is missing stable-diffusion.h.")
    endif()
    message(STATUS "SolSon ImageGen: enabling solson_sd from ${SD_SRC}")
    if(TARGET ggml)
        message(STATUS "SolSon ImageGen: reusing existing ggml target from llama.cpp; verify pinned stable-diffusion.cpp ggml API compatibility.")
    endif()
    # Keep SD CLI/server examples off when embedded inside Android library build
    set(SD_BUILD_EXAMPLES OFF CACHE BOOL "" FORCE)
    add_subdirectory("${SD_SRC}" build-sd EXCLUDE_FROM_ALL)
    add_library(solson_sd SHARED
        solson_sd_jni.cpp
    )
    target_include_directories(solson_sd PRIVATE
        "${SD_SRC}"
        "${SD_SRC}/include"
        "${SD_SRC}/thirdparty"
    )
    target_compile_definitions(solson_sd PRIVATE SOLSON_HAS_SD_CPP=1)
    target_link_options(solson_sd PRIVATE -Wl,-z,max-page-size=16384)
    target_link_libraries(solson_sd
        stable-diffusion
        android
        log
    )
elseif(SOLSON_REQUIRE_SD)
    message(FATAL_ERROR "SOLSON_REQUIRE_SD=ON but stable-diffusion.cpp was not found. Run SD_CPP_COMMIT=<40-char-sha> ./scripts/fetch-sd-cpp.sh or pass -DSD_CPP_DIR=...")
else()
    message(WARNING "SolSon ImageGen: stable-diffusion.cpp not vendored; solson_sd target skipped. Run SD_CPP_COMMIT=<40-char-sha> ./scripts/fetch-sd-cpp.sh to build libsolson_sd.so.")
endif()
