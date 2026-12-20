package com.solson.core.model

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class OutputSanitizerAndPromptTest {

    @Test
    fun `strips think tags when keepThinking is false`() {
        val raw = "<think>\nLet me analyze step by step.\n</think>\n\nHello! How can I help?"
        val result = OutputSanitizer.sanitizeAssistantOutput(
            rawContent = raw,
            nativeReasoning = "internal reasoning",
            keepThinking = false
        )
        assertEquals("Hello! How can I help?", result.visibleText)
        assertNull(result.thinkingText)
    }

    @Test
    fun `extracts think tags and native reasoning when keepThinking is true`() {
        val raw = "<think>First thought</think>Final answer."
        val result = OutputSanitizer.sanitizeAssistantOutput(
            rawContent = raw,
            nativeReasoning = null,
            keepThinking = true
        )
        assertEquals("Final answer.", result.visibleText)
        assertEquals("First thought", result.thinkingText)
    }

    @Test
    fun `handles unclosed think block safely`() {
        val raw = "Answer prefix<think>cut off reasoning"
        val result = OutputSanitizer.sanitizeAssistantOutput(
            rawContent = raw,
            nativeReasoning = null,
            keepThinking = false
        )
        assertEquals("Answer prefix", result.visibleText)
        assertNull(result.thinkingText)
    }

    @Test
    fun `trimRecentHistory respects bounded char budget`() {
        val msgs = (1..8).map { i ->
            ChatMessage(
                id = "m$i",
                conversationId = "c1",
                role = if (i % 2 == 1) MessageRole.USER else MessageRole.ASSISTANT,
                content = "Message $i " + "x".repeat(500),
                createdAtMillis = i * 1000L
            )
        }
        val trimmed = PromptContextBuilder.trimRecentHistory(msgs, maxTurns = 10, maxChars = 1600)
        assertEquals(3, trimmed.size)
        assertEquals("m6", trimmed.first().id)
        assertEquals("m8", trimmed.last().id)
    }
}
