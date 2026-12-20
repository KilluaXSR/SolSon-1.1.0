package com.solson.core.database

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import java.sql.DriverManager

/** JVM SQLite contract tests for the actual migration SQL. Room annotations
 * have binary retention and cannot be inspected with runtime reflection. */
class MigrationContractTest {
    @Test
    fun `migration 1 to 2 creates expected table and foreign key`() {
        DriverManager.getConnection("jdbc:sqlite::memory:").use { db ->
            db.createStatement().use { st ->
                st.execute("PRAGMA foreign_keys=ON")
                st.execute("CREATE TABLE messages (id TEXT NOT NULL PRIMARY KEY)")
                st.execute(SolSonDatabase.MIGRATION_1_2_SQL_TABLE)
                val columns = mutableMapOf<String, Triple<String, Int, Int>>()
                st.executeQuery("PRAGMA table_info(message_attachments)").use { rs ->
                    while (rs.next()) columns[rs.getString("name")] =
                        Triple(rs.getString("type"), rs.getInt("notnull"), rs.getInt("pk"))
                }
                val requiredText = listOf("id", "conversationId", "messageId", "localPath", "displayName", "mimeType", "kind")
                val optionalText = listOf("thumbnailPath", "sourceUriString", "sha256", "ocrText", "visualSummary")
                val integers = listOf("sizeBytes", "widthPx", "heightPx", "durationMs", "createdAtMillis")
                assertEquals((requiredText + optionalText + integers).toSet(), columns.keys)
                requiredText.forEach { assertEquals(Triple("TEXT", 1, if (it == "id") 1 else 0), columns[it]) }
                optionalText.forEach { assertEquals(Triple("TEXT", 0, 0), columns[it]) }
                integers.forEach { assertEquals(Triple("INTEGER", 1, 0), columns[it]) }
                st.executeQuery("PRAGMA foreign_key_list(message_attachments)").use { rs ->
                    assertTrue(rs.next())
                    assertEquals("messages", rs.getString("table"))
                    assertEquals("messageId", rs.getString("from"))
                    assertEquals("id", rs.getString("to"))
                    assertEquals("CASCADE", rs.getString("on_delete"))
                    assertEquals("NO ACTION", rs.getString("on_update"))
                    assertFalse(rs.next())
                }
            }
        }
    }

    @Test
    fun `migration 1 to 2 creates expected indices`() {
        DriverManager.getConnection("jdbc:sqlite::memory:").use { db ->
            db.createStatement().use { st ->
                st.execute("CREATE TABLE messages (id TEXT NOT NULL PRIMARY KEY)")
                st.execute(SolSonDatabase.MIGRATION_1_2_SQL_TABLE)
                st.execute(SolSonDatabase.MIGRATION_1_2_SQL_INDEX_MSG)
                st.execute(SolSonDatabase.MIGRATION_1_2_SQL_INDEX_CONV)
                fun columns(index: String): List<String> {
                    val result = mutableListOf<String>()
                    st.executeQuery("PRAGMA index_info($index)").use { rs ->
                        while (rs.next()) result.add(rs.getString("name"))
                    }
                    return result
                }
                assertEquals(listOf("messageId"), columns("index_message_attachments_messageId"))
                assertEquals(listOf("conversationId", "createdAtMillis"), columns("index_message_attachments_conversationId_createdAtMillis"))
            }
        }
    }

    @Test
    fun `migration 1 to 2 metadata targets schema version 1 to 2`() {
        assertEquals(1, SolSonDatabase.MIGRATION_1_2.startVersion)
        assertEquals(2, SolSonDatabase.MIGRATION_1_2.endVersion)
        assertFalse(SolSonDatabase.MIGRATION_1_2_SQL_TABLE.contains("DROP TABLE", ignoreCase = true))
    }
}
