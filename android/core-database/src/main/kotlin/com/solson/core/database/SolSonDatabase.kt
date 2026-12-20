package com.solson.core.database

import android.content.Context
import androidx.room.Database
import androidx.room.Room
import androidx.room.RoomDatabase
import androidx.room.migration.Migration
import androidx.sqlite.db.SupportSQLiteDatabase

/**
 * App-private SQLite storage managed by Android Room.
 * Protected by Android OS app-sandbox directory permissions (with allowBackup="false").
 * Note: This is standard app-private storage, not SQLCipher application-level encryption.
 */
@Database(
    entities = [
        ConversationEntity::class,
        MessageEntity::class,
        UserMemoryProfileEntity::class,
        MemoryNoteEntity::class,
        ModelRecordEntity::class,
        MessageAttachmentEntity::class
    ],
    version = 2,
    exportSchema = true
)
abstract class SolSonDatabase : RoomDatabase() {
    abstract fun conversationDao(): ConversationDao
    abstract fun messageDao(): MessageDao
    abstract fun memoryDao(): MemoryDao
    abstract fun modelRecordDao(): ModelRecordDao
    abstract fun attachmentDao(): AttachmentDao

    companion object {
        const val MIGRATION_1_2_SQL_TABLE: String =
            """CREATE TABLE IF NOT EXISTS `message_attachments` (
                `id` TEXT NOT NULL,
                `conversationId` TEXT NOT NULL,
                `messageId` TEXT NOT NULL,
                `localPath` TEXT NOT NULL,
                `thumbnailPath` TEXT,
                `sourceUriString` TEXT,
                `displayName` TEXT NOT NULL,
                `mimeType` TEXT NOT NULL,
                `kind` TEXT NOT NULL,
                `sizeBytes` INTEGER NOT NULL,
                `widthPx` INTEGER NOT NULL,
                `heightPx` INTEGER NOT NULL,
                `durationMs` INTEGER NOT NULL,
                `sha256` TEXT,
                `ocrText` TEXT,
                `visualSummary` TEXT,
                `createdAtMillis` INTEGER NOT NULL,
                PRIMARY KEY(`id`),
                FOREIGN KEY(`messageId`) REFERENCES `messages`(`id`) ON UPDATE NO ACTION ON DELETE CASCADE
            )"""

        const val MIGRATION_1_2_SQL_INDEX_MSG: String =
            "CREATE INDEX IF NOT EXISTS `index_message_attachments_messageId` ON `message_attachments` (`messageId`)"

        const val MIGRATION_1_2_SQL_INDEX_CONV: String =
            "CREATE INDEX IF NOT EXISTS `index_message_attachments_conversationId_createdAtMillis` ON `message_attachments` (`conversationId`, `createdAtMillis`)"

        /**
         * Non-destructive migration from schema v1 to v2.
         * Preserves all existing conversations, messages, memory profile/notes, and model records.
         */
        val MIGRATION_1_2: Migration = object : Migration(1, 2) {
            override fun migrate(db: SupportSQLiteDatabase) {
                db.execSQL(MIGRATION_1_2_SQL_TABLE)
                db.execSQL(MIGRATION_1_2_SQL_INDEX_MSG)
                db.execSQL(MIGRATION_1_2_SQL_INDEX_CONV)
            }
        }

        @Volatile
        private var instance: SolSonDatabase? = null

        fun getInstance(context: Context): SolSonDatabase {
            return instance ?: synchronized(this) {
                instance ?: Room.databaseBuilder(
                    context.applicationContext,
                    SolSonDatabase::class.java,
                    "solson_private.db"
                )
                    .addMigrations(MIGRATION_1_2)
                    .build()
                    .also { instance = it }
            }
        }
    }
}
