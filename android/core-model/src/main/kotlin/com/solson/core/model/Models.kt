package com.solson.core.model

import kotlinx.serialization.Serializable

enum class ModelId(val wireId: String) {
    N1("n1_qwen3_0_6b"),
    N2("n2_qwen3_1_7b")
}

@Serializable
data class ModelSpec(
    val id: ModelId,
    val shortCode: String,
    val displayName: String,
    val quantization: String,
    val fileName: String,
    val downloadUrl: String,
    val sourceRepository: String,
    val expectedSizeBytes: Long,
    val expectedSha256: String,
    val recommendedFreeRamMb: Int,
    val parameterLabel: String
)

object VerifiedModelCatalog {
    val N1 = ModelSpec(
        id = ModelId.N1,
        shortCode = "N1",
        displayName = "Qwen3-0.6B",
        quantization = "Q4_K_M",
        fileName = "qwen3.gguf",
        downloadUrl = "https://huggingface.co/unsloth/Qwen3-0.6B-GGUF/resolve/main/Qwen3-0.6B-Q4_K_M.gguf",
        sourceRepository = "unsloth/Qwen3-0.6B-GGUF",
        expectedSizeBytes = 396_705_472L,
        expectedSha256 = "ac2d97712095a558e31573f62f466a3f9d93990898b0ec79d7c974c1780d524a",
        recommendedFreeRamMb = 900,
        parameterLabel = "0.6B"
    )

    val N2 = ModelSpec(
        id = ModelId.N2,
        shortCode = "N2",
        displayName = "Qwen3-1.7B",
        quantization = "Q4_K_M",
        fileName = "qwen3-1.7b.gguf",
        downloadUrl = "https://huggingface.co/unsloth/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf",
        sourceRepository = "unsloth/Qwen3-1.7B-GGUF",
        expectedSizeBytes = 1_107_409_472L,
        expectedSha256 = "b139949c5bd74937ad8ed8c8cf3d9ffb1e99c866c823204dc42c0d91fa181897",
        recommendedFreeRamMb = 1750,
        parameterLabel = "1.7B"
    )

    val ALL: List<ModelSpec> = listOf(N1, N2)

    fun byId(id: ModelId): ModelSpec = when (id) {
        ModelId.N1 -> N1
        ModelId.N2 -> N2
    }

    fun byWireId(wireId: String?): ModelSpec =
        ALL.firstOrNull { it.id.wireId == wireId } ?: N1
}

enum class ModelDownloadStatus {
    NOT_DOWNLOADED,
    QUEUED,
    DOWNLOADING,
    PAUSED,
    VERIFYING,
    READY,
    FAILED
}

data class ModelState(
    val spec: ModelSpec,
    val status: ModelDownloadStatus,
    val downloadedBytes: Long = 0L,
    val totalBytes: Long = spec.expectedSizeBytes,
    val eTag: String? = null,
    val verifiedSha256: String? = null,
    val verifiedNativeGguf: Boolean = false,
    val localFilePath: String? = null,
    val errorReason: String? = null
) {
    val progressFraction: Float
        get() = if (totalBytes > 0L) (downloadedBytes.toFloat() / totalBytes.toFloat()).coerceIn(0f, 1f) else 0f

    val isReady: Boolean
        get() = status == ModelDownloadStatus.READY && verifiedNativeGguf && !localFilePath.isNullOrBlank()
}
