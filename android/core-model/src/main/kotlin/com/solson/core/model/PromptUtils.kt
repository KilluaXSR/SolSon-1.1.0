package com.solson.core.model

data class SanitizedOutput(
    val visibleText: String,
    val thinkingText: String?
)

/**
 * Pure Kotlin sanitizer and prompt-layer helpers for Qwen3 / ChatML models.
 * Even when llama.cpp applies enable_thinking=false, some templates or edge prompts
 * can emit <think>...</think> tags. This guarantees clean non-thinking user display
 * while preserving extracted reasoning when enabled or inspecting output safely.
 */
object OutputSanitizer {
    private val THINK_BLOCK_REGEX = Regex("(?s)<think>(.*?)</think>")
    private val UNCLOSED_THINK_REGEX = Regex("(?s)<think>(.*)$")

    fun sanitizeAssistantOutput(
        rawContent: String,
        nativeReasoning: String?,
        keepThinking: Boolean
    ): SanitizedOutput {
        val extracted = mutableListOf<String>()
        if (!nativeReasoning.isNullOrBlank()) {
            extracted += nativeReasoning.trim()
        }

        var working = rawContent
        THINK_BLOCK_REGEX.findAll(working).forEach { match ->
            val inner = match.groupValues.getOrNull(1)?.trim().orEmpty()
            if (inner.isNotEmpty()) {
                extracted += inner
            }
        }
        working = THINK_BLOCK_REGEX.replace(working, "")

        val unclosed = UNCLOSED_THINK_REGEX.find(working)
        if (unclosed != null) {
            val inner = unclosed.groupValues.getOrNull(1)?.trim().orEmpty()
            if (inner.isNotEmpty()) {
                extracted += inner
            }
            working = working.substring(0, unclosed.range.first)
        }

        val cleanedVisible = working
            .replace("<|im_end|>", "")
            .replace("<|endoftext|>", "")
            .trim()

        val combinedThinking = if (keepThinking && extracted.isNotEmpty()) {
            extracted.joinToString(separator = "\n\n")
        } else {
            null
        }

        return SanitizedOutput(
            visibleText = cleanedVisible,
            thinkingText = combinedThinking
        )
    }
}

object PromptContextBuilder {
    fun buildSystemPrompt(
        profile: UserMemoryProfile,
        notes: List<MemoryNote>,
        includeMemory: Boolean,
        language: AppLanguage
    ): String {
        val base = if (language == AppLanguage.AR) {
            "أنت SolSon، مساعد ذكاء اصطناعي محلي يعمل بالكامل على الجهاز. كن دقيقاً وموجزاً ومفيداً، وأجب بنفس لغة المستخدم ما لم يطلب خلاف ذلك."
        } else {
            "You are SolSon, an offline-first on-device AI assistant. Be accurate, concise, and helpful, and reply in the user's language."
        }

        if (!includeMemory) return base

        val memoryLines = buildList {
            if (profile.name.isNotBlank()) add("Name: ${profile.name.trim()}")
            if (profile.userDescription.isNotBlank()) add("User description: ${profile.userDescription.trim()}")
            if (profile.interestingTopic.isNotBlank()) add("Interesting topics: ${profile.interestingTopic.trim()}")
            if (profile.generalCharacteristic.isNotBlank()) add("Preferences / characteristics: ${profile.generalCharacteristic.trim()}")
            notes.take(8).forEach { note ->
                if (note.content.isNotBlank()) {
                    val label = note.title.ifBlank { "Note" }
                    add("$label: ${note.content.trim()}")
                }
            }
        }

        if (memoryLines.isEmpty()) return base

        return buildString {
            append(base)
            append("\n\n[User Memory]\n")
            memoryLines.forEach { line ->
                append("- ").append(line).append('\n')
            }
        }.trim()
    }

    /**
     * Enforces bounded temporary conversation context so memory and prefill latency
     * stay predictable on 3.7 GB RAM hardware. Keeps the most recent turns up to maxChars.
     */
    fun trimRecentHistory(
        messages: List<ChatMessage>,
        maxTurns: Int = 10,
        maxChars: Int = 3600
    ): List<ChatMessage> {
        if (messages.isEmpty()) return emptyList()
        val eligible = messages.filter { !it.isError && it.content.isNotBlank() && it.role != MessageRole.SYSTEM }
        val result = ArrayDeque<ChatMessage>()
        var charCount = 0
        for (msg in eligible.asReversed()) {
            if (result.size >= maxTurns) break
            val nextLen = msg.content.length
            if (result.isNotEmpty() && charCount + nextLen > maxChars) break
            result.addFirst(msg)
            charCount += nextLen
        }
        return result.toList()
    }
}
