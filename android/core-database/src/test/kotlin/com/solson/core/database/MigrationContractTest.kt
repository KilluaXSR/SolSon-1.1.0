package com.solson.core.database

import androidx.room.Entity
import androidx.room.ForeignKey
import androidx.room.Index
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

/**
 * Pure-JVM contract checks ensuring the v1 -> v2 Room migration SQL stays aligned
 * with MessageAttachmentEntity annotations and avoids destructive fallback paths.
 */
class MigrationContractTest {

    @Test
    fun `migration 1 to 2 creates expected table, columns, primary key, and foreign key cascade`() {
        val sql = SolSonDatabase.MIGRATION_1_2_SQL_TABLE
        val entity = MessageAttachmentEntity::class.java.getAnnotation(Entity::class.java)
        requireNotNull(entity) { "MessageAttachmentEntity must carry @Entity annotation" }

        assertEquals("message_attachments", entity.tableName)
        assertTrue(sql.contains("CREATE TABLE IF NOT EXISTS `message_attachments`"))
        assertTrue(sql.contains("PRIMARY KEY(`id`)"))
        assertTrue(
            sql.contains("FOREIGN KEY(`messageId`) REFERENCES `messages`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE")
        )

        val expectedColumns = listOf(
            "id" to "TEXT NOT NULL",
            "conversationId" to "TEXT NOT NULL",
            "messageId" to "TEXT NOT NULL",
            "localPath" to "TEXT NOT NULL",
            "thumbnailPath" to "TEXT,",
            "sourceUriString" to "TEXT,",
            "displayName" to "TEXT NOT NULL",
            "mimeType" to "TEXT NOT NULL",
            "kind" to "TEXT NOT NULL",
            "sizeBytes" to "INTEGER NOT NULL",
            "widthPx" to "INTEGER NOT NULL",
            "heightPx" to "INTEGER NOT NULL",
            "durationMs" to "INTEGER NOT NULL",
            "sha256" to "TEXT,",
            "ocrText" to "TEXT,",
            "visualSummary" to "TEXT,",
            "createdAtMillis" to "INTEGER NOT NULL"
        )
        for ((column, definition) in expectedColumns) {
            assertTrue(
                "Missing or mismatched column `$column` ($definition) in MIGRATION_1_2_SQL_TABLE",
                sql.contains("`$column` $definition")
            )
        }

        val fk = entity.foreignKeys.single()
        assertEquals(MessageEntity::class, fk.entity)
        assertEquals(listOf("id"), fk.parentColumns.toList())
        assertEquals(listOf("messageId"), fk.childColumns.toList())
        assertEquals(ForeignKey.CASCADE, fk.onDelete)
    }

    @Test
    fun `migration 1 to 2 creates exact indices matching MessageAttachmentEntity`() {
        val entity = MessageAttachmentEntity::class.java.getAnnotation(Entity::class.java)
        requireNotNull(entity)
        val indexColumns = entity.indices.map(Index::value).map { it.toList() }.toSet()

        assertEquals(
            setOf(listOf("messageId"), listOf("conversationId", "createdAtMillis")),
            indexColumns
        )
        assertTrue(
            SolSonDatabase.MIGRATION_1_2_SQL_INDEX_MSG.contains(
                "`index_message_attachments_messageId` ON `message_attachments` (`messageId`)"
            )
        )
        assertTrue(
            SolSonDatabase.MIGRATION_1_2_SQL_INDEX_CONV.contains(
                "`index_message_attachments_conversationId_createdAtMillis` ON `message_attachments` (`conversationId`, `createdAtMillis`)"
            )
        )
    }

    @Test
    fun `migration 1 to 2 metadata targets schema version 1 to 2`() {
        assertEquals(1, SolSonDatabase.MIGRATION_1_2.startVersion)
        assertEquals(2, SolSonDatabase.MIGRATION_1_2.endVersion)
        assertFalse(SolSonDatabase.MIGRATION_1_2_SQL_TABLE.contains("DROP TABLE", ignoreCase = true))
    }
}
