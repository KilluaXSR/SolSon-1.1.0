package com.solson.app

import com.solson.core.experience.api.OcrBackendKind
import com.solson.core.experience.api.OcrCapabilityState
import com.solson.core.experience.api.OcrResult
import java.io.File

/**
 * Standalone local OCR capability service (strictly separated from VQA!).
 *
 * Honestly reports availability without silently uploading images to cloud APIs
 * or disguising generic VQA answers as OCR output. When a local OCR model/SDK
 * (such as Tesseract/tess-two or bundled ML Kit offline text recognizer) is added
 * later, plug it directly into [extractText].
 */
class LocalOcrService {
    fun probeCapability(): OcrCapabilityState {
        // Optional reflection probe if the app owner later adds an offline OCR engine artifact.
        val hasMlKitBundled = runCatching {
            Class.forName("com.google.mlkit.vision.text.TextRecognition")
            true
        }.getOrDefault(false)

        return if (hasMlKitBundled) {
            OcrCapabilityState(
                backend = OcrBackendKind.ANDROID_LOCAL_ENGINE,
                isAvailable = true,
                detail = "On-device text recognition library detected (separate from Vision VQA)."
            )
        } else {
            OcrCapabilityState(
                backend = OcrBackendKind.NONE_BUNDLED,
                isAvailable = false,
                detail = "Standalone offline OCR engine is not bundled in this APK (Vision VQA is a separate capability). No images are ever uploaded."
            )
        }
    }

    suspend fun extractText(imageFile: File): OcrResult {
        if (!imageFile.exists() || !imageFile.isFile) {
            return OcrResult(
                success = false,
                backend = OcrBackendKind.NONE_BUNDLED,
                error = "Image file is missing or unreadable."
            )
        }
        val cap = probeCapability()
        if (!cap.isAvailable) {
            return OcrResult(
                success = false,
                backend = OcrBackendKind.NONE_BUNDLED,
                error = cap.detail
            )
        }
        return OcrResult(
            success = false,
            backend = cap.backend,
            error = "On-device OCR adapter is detected but not yet bound in this build."
        )
    }
}
