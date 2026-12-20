package com.solson.app

import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.media.MediaMetadataRetriever
import com.solson.core.experience.api.VisionFrameData
import java.io.File
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Memory-bounded image and video frame sampler for 4 GB RAM devices.
 * NEVER loads an entire video file into memory; extracts a small bounded number
 * of keyframes via [MediaMetadataRetriever] and scales down to [maxEdgePx].
 */
object VideoFrameSampler {

    fun decodeImageAsRgb24(
        file: File,
        maxEdgePx: Int = 384,
        label: String = file.name
    ): VisionFrameData? {
        if (!file.exists() || !file.isFile) return null
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        BitmapFactory.decodeFile(file.absolutePath, bounds)
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null

        var sample = 1
        while ((bounds.outWidth / sample) > maxEdgePx * 2 || (bounds.outHeight / sample) > maxEdgePx * 2) {
            sample *= 2
        }
        val opts = BitmapFactory.Options().apply {
            inSampleSize = sample
            inPreferredConfig = Bitmap.Config.ARGB_8888
        }
        val decoded = BitmapFactory.decodeFile(file.absolutePath, opts) ?: return null
        return try {
            val scaled = scaleDownIfNeeded(decoded, maxEdgePx)
            try {
                bitmapToRgb24(scaled, timestampMs = 0L, sourceLabel = label)
            } finally {
                if (scaled !== decoded && !scaled.isRecycled) scaled.recycle()
            }
        } finally {
            if (!decoded.isRecycled) decoded.recycle()
        }
    }

    fun sampleVideoFramesAsRgb24(
        file: File,
        maxFrames: Int = 4,
        maxEdgePx: Int = 384
    ): List<VisionFrameData> {
        if (!file.exists() || !file.isFile) return emptyList()
        val safeCount = maxFrames.coerceIn(1, 6)
        val retriever = MediaMetadataRetriever()
        val out = mutableListOf<VisionFrameData>()
        try {
            retriever.setDataSource(file.absolutePath)
            val durationMs = retriever
                .extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)
                ?.toLongOrNull()
                ?.coerceAtLeast(0L) ?: 0L

            val timestampsMs = if (durationMs <= 1000L || safeCount == 1) {
                listOf(0L)
            } else {
                // Evenly spaced interior timestamps avoiding black leading/trailing frames
                val start = (durationMs * 0.08).toLong()
                val end = (durationMs * 0.92).toLong().coerceAtLeast(start + 1L)
                val span = (end - start).coerceAtLeast(1L)
                (0 until safeCount).map { idx ->
                    if (safeCount == 1) start else start + (span * idx) / (safeCount - 1)
                }
            }

            timestampsMs.forEachIndexed { idx, tsMs ->
                val rawFrame = runCatching {
                    retriever.getFrameAtTime(tsMs * 1000L, MediaMetadataRetriever.OPTION_CLOSEST_SYNC)
                }.getOrNull() ?: return@forEachIndexed
                try {
                    val scaled = scaleDownIfNeeded(rawFrame, maxEdgePx)
                    try {
                        out += bitmapToRgb24(
                            bitmap = scaled,
                            timestampMs = tsMs,
                            sourceLabel = "${file.name} @ ${tsMs / 1000}s (#${idx + 1})"
                        )
                    } finally {
                        if (scaled !== rawFrame && !scaled.isRecycled) scaled.recycle()
                    }
                } finally {
                    if (!rawFrame.isRecycled) rawFrame.recycle()
                }
            }
        } catch (_: Throwable) {
            // Leave out with any valid decoded frames or empty list
        } finally {
            runCatching { retriever.release() }
        }
        return out
    }

    fun readVideoMetadata(file: File): Triple<Int, Int, Long> {
        val retriever = MediaMetadataRetriever()
        return try {
            retriever.setDataSource(file.absolutePath)
            val w = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_WIDTH)?.toIntOrNull() ?: 0
            val h = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_VIDEO_HEIGHT)?.toIntOrNull() ?: 0
            val d = retriever.extractMetadata(MediaMetadataRetriever.METADATA_KEY_DURATION)?.toLongOrNull() ?: 0L
            Triple(w, h, d)
        } catch (_: Throwable) {
            Triple(0, 0, 0L)
        } finally {
            runCatching { retriever.release() }
        }
    }

    private fun scaleDownIfNeeded(source: Bitmap, maxEdgePx: Int): Bitmap {
        val safeEdge = maxEdgePx.coerceIn(128, 640)
        val longest = max(source.width, source.height)
        if (longest <= safeEdge) return source
        val ratio = safeEdge.toFloat() / longest.toFloat()
        val targetW = max(1, (source.width * ratio).roundToInt())
        val targetH = max(1, (source.height * ratio).roundToInt())
        return Bitmap.createScaledBitmap(source, targetW, targetH, true)
    }

    private fun bitmapToRgb24(
        bitmap: Bitmap,
        timestampMs: Long,
        sourceLabel: String
    ): VisionFrameData {
        val w = bitmap.width
        val h = bitmap.height
        val pixels = IntArray(w * h)
        bitmap.getPixels(pixels, 0, w, 0, 0, w, h)
        val rgb = ByteArray(w * h * 3)
        var dst = 0
        for (px in pixels) {
            rgb[dst++] = ((px shr 16) and 0xFF).toByte()
            rgb[dst++] = ((px shr 8) and 0xFF).toByte()
            rgb[dst++] = (px and 0xFF).toByte()
        }
        return VisionFrameData(
            rgbBytes = rgb,
            width = w,
            height = h,
            timestampMs = timestampMs,
            sourceLabel = sourceLabel
        )
    }
}
