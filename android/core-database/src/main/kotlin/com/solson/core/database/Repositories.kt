package com.solson.core.database

import com.solson.core.model.AttachmentKind
import com.solson.core.model.ChatAttachment
import com.solson.core.model.ChatMessage
import com.solson.core.model.Conversation
import com.solson.core.model.MemoryNote
import com.solson.core.model.MessageFeedback
import com.solson.core.model.MessageRole
import com.solson.core.model.ModelDownloadStatus
import com.solson.core.model.ModelId
import com.solson.core.model.ModelState
import com.solson.core.model.UserMemoryProfile
import com.solson.core.model.VerifiedModelCatalog
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.map
import java.util.UUID

class ChatRepository(
    private val conversationDao: ConversationDao,
    private val messageDao: MessageDao
) {
    fun observeConversations(): Flow<List<Conversation>> =
        conversationDao.observeAll().map { list -> list.map { it.toDomain() } }

    fun observeMessages(conversationId: String): Flow<List<ChatMessage>> =
        messageDao.observeForConversation(conversationId).map { list -> list.map { it.toDomain() } }

    suspend fun getConversation(id: String): Conversation? =
        conversationDao.getById(id)?.toDomain()

    suspend fun getMessages(conversationId: String): List<ChatMessage> =
        messageDao.getForConversation(conversationId).map { it.toDomain() }

    suspend fun createConversation(
        titleFormatter: (Int) -> String,
        activeModelWireId: String?
    ): Conversation {
        val nextSeq = conversationDao.getMaxSequenceNumber() + 1
        val now = System.currentTimeMillis()
        val entity = ConversationEntity(
            id = UUID.randomUUID().toString(),
            title = titleFormatter(nextSeq),
            sequenceNumber = nextSeq,
            createdAtMillis = now,
            updatedAtMillis = now,
            activeModelWireId = activeModelWireId
        )
        conversationDao.upsert(entity)
        return entity.toDomain()
    }

    suspend fun renameConversation(conversationId: String, newTitle: String) {
        val trimmed = newTitle.trim()
        if (trimmed.isNotEmpty()) {
            conversationDao.rename(conversationId, trimmed, System.currentTimeMillis())
        }
    }

    suspend fun deleteConversation(conversationId: String) {
        conversationDao.deleteById(conversationId)
    }

    suspend fun appendMessage(message: ChatMessage, activeModelWireId: String?) {
        messageDao.upsert(message.toEntity())
        conversationDao.touch(message.conversationId, message.createdAtMillis, activeModelWireId)
    }

    suspend fun updateMessage(message: ChatMessage) {
        messageDao.upsert(message.toEntity())
    }

    suspend fun setFeedback(messageId: String, feedback: MessageFeedback) {
        messageDao.setFeedback(messageId, feedback.wireValue)
    }

    suspend fun deleteMessage(messageId: String) {
        messageDao.deleteById(messageId)
    }

    suspend fun deleteFromTimestamp(conversationId: String, fromCreatedAt: Long) {
        messageDao.deleteFromTimestamp(conversationId, fromCreatedAt)
    }

    private fun ConversationEntity.toDomain() = Conversation(
        id = id,
        title = title,
        sequenceNumber = sequenceNumber,
        createdAtMillis = createdAtMillis,
        updatedAtMillis = updatedAtMillis,
        activeModelWireId = activeModelWireId
    )

    private fun MessageEntity.toDomain() = ChatMessage(
        id = id,
        conversationId = conversationId,
        role = MessageRole.fromWire(role),
        content = content,
        reasoningContent = reasoningContent,
        createdAtMillis = createdAtMillis,
        modelShortCode = modelShortCode,
        tokensPerSecond = tokensPerSecond,
        latencyMs = latencyMs,
        feedback = MessageFeedback.fromWire(feedback),
        isError = isError
    )

    private fun ChatMessage.toEntity() = MessageEntity(
        id = id,
        conversationId = conversationId,
        role = role.wireValue,
        content = content,
        reasoningContent = reasoningContent,
        createdAtMillis = createdAtMillis,
        modelShortCode = modelShortCode,
        tokensPerSecond = tokensPerSecond,
        latencyMs = latencyMs,
        feedback = feedback.wireValue,
        isError = isError
    )
}

class MemoryRepository(private val memoryDao: MemoryDao) {
    fun observeProfile(): Flow<UserMemoryProfile> =
        memoryDao.observeProfile().map { entity ->
            entity?.let {
                UserMemoryProfile(
                    name = it.name,
                    userDescription = it.userDescription,
                    interestingTopic = it.interestingTopic,
                    generalCharacteristic = it.generalCharacteristic,
                    updatedAtMillis = it.updatedAtMillis
                )
            } ?: UserMemoryProfile()
        }

    fun observeNotes(): Flow<List<MemoryNote>> =
        memoryDao.observeNotes().map { list ->
            list.map {
                MemoryNote(
                    id = it.id,
                    title = it.title,
                    content = it.content,
                    createdAtMillis = it.createdAtMillis,
                    updatedAtMillis = it.updatedAtMillis
                )
            }
        }

    suspend fun getProfile(): UserMemoryProfile =
        memoryDao.getProfile()?.let {
            UserMemoryProfile(
                name = it.name,
                userDescription = it.userDescription,
                interestingTopic = it.interestingTopic,
                generalCharacteristic = it.generalCharacteristic,
                updatedAtMillis = it.updatedAtMillis
            )
        } ?: UserMemoryProfile()

    suspend fun getNotes(): List<MemoryNote> =
        memoryDao.getNotes().map {
            MemoryNote(
                id = it.id,
                title = it.title,
                content = it.content,
                createdAtMillis = it.createdAtMillis,
                updatedAtMillis = it.updatedAtMillis
            )
        }

    suspend fun saveProfile(profile: UserMemoryProfile) {
        val now = System.currentTimeMillis()
        memoryDao.upsertProfile(
            UserMemoryProfileEntity(
                id = 1,
                name = profile.name.trim(),
                userDescription = profile.userDescription.trim(),
                interestingTopic = profile.interestingTopic.trim(),
                generalCharacteristic = profile.generalCharacteristic.trim(),
                updatedAtMillis = now
            )
        )
    }

    suspend fun upsertNote(id: String?, title: String, content: String) {
        val now = System.currentTimeMillis()
        val noteId = id ?: UUID.randomUUID().toString()
        memoryDao.upsertNote(
            MemoryNoteEntity(
                id = noteId,
                title = title.trim(),
                content = content.trim(),
                createdAtMillis = now,
                updatedAtMillis = now
            )
        )
    }

    suspend fun deleteNote(noteId: String) {
        memoryDao.deleteNote(noteId)
    }

    suspend fun clearAllMemory() {
        memoryDao.clearProfile()
        memoryDao.clearNotes()
    }
}

class ModelRecordRepository(private val modelRecordDao: ModelRecordDao) {
    fun observeModelStates(): Flow<List<ModelState>> =
        modelRecordDao.observeAll().map { rows ->
            val byWire = rows.associateBy { it.wireId }
            VerifiedModelCatalog.ALL.map { spec ->
                val row = byWire[spec.id.wireId]
                if (row == null) {
                    ModelState(spec = spec, status = ModelDownloadStatus.NOT_DOWNLOADED)
                } else {
                    ModelState(
                        spec = spec,
                        status = runCatching { ModelDownloadStatus.valueOf(row.status) }
                            .getOrDefault(ModelDownloadStatus.NOT_DOWNLOADED),
                        downloadedBytes = row.downloadedBytes,
                        totalBytes = row.totalBytes.takeIf { it > 0L } ?: spec.expectedSizeBytes,
                        eTag = row.eTag,
                        verifiedSha256 = row.verifiedSha256,
                        verifiedNativeGguf = row.verifiedNativeGguf,
                        localFilePath = row.localFilePath,
                        errorReason = row.errorReason
                    )
                }
            }
        }

    suspend fun getModelState(modelId: ModelId): ModelState {
        val spec = VerifiedModelCatalog.byId(modelId)
        val row = modelRecordDao.getByWireId(modelId.wireId)
            ?: return ModelState(spec = spec, status = ModelDownloadStatus.NOT_DOWNLOADED)
        return ModelState(
            spec = spec,
            status = runCatching { ModelDownloadStatus.valueOf(row.status) }
                .getOrDefault(ModelDownloadStatus.NOT_DOWNLOADED),
            downloadedBytes = row.downloadedBytes,
            totalBytes = row.totalBytes.takeIf { it > 0L } ?: spec.expectedSizeBytes,
            eTag = row.eTag,
            verifiedSha256 = row.verifiedSha256,
            verifiedNativeGguf = row.verifiedNativeGguf,
            localFilePath = row.localFilePath,
            errorReason = row.errorReason
        )
    }

    suspend fun saveModelState(state: ModelState) {
        modelRecordDao.upsert(state.toEntity())
    }

    fun saveModelStateSync(state: ModelState) {
        modelRecordDao.upsertSync(state.toEntity())
    }

    private fun ModelState.toEntity() = ModelRecordEntity(
        wireId = spec.id.wireId,
        status = status.name,
        downloadedBytes = downloadedBytes,
        totalBytes = totalBytes,
        eTag = eTag,
        verifiedSha256 = verifiedSha256,
        verifiedNativeGguf = verifiedNativeGguf,
        localFilePath = localFilePath,
        errorReason = errorReason,
        updatedAtMillis = System.currentTimeMillis()
    )

    suspend fun clearModelRecord(modelId: ModelId) {
        modelRecordDao.deleteByWireId(modelId.wireId)
    }
}

class AttachmentRepository(private val attachmentDao: AttachmentDao) {
    fun observeForConversation(conversationId: String): Flow<List<ChatAttachment>> =
        attachmentDao.observeForConversation(conversationId).map { list -> list.map { it.toDomain() } }

    suspend fun getForConversation(conversationId: String): List<ChatAttachment> =
        attachmentDao.getForConversation(conversationId).map { it.toDomain() }

    suspend fun getForMessage(messageId: String): List<ChatAttachment> =
        attachmentDao.getForMessage(messageId).map { it.toDomain() }

    suspend fun getById(id: String): ChatAttachment? =
        attachmentDao.getById(id)?.toDomain()

    suspend fun getFilePathsForConversation(conversationId: String): List<String> =
        attachmentDao.getLocalPathsForConversation(conversationId) +
            attachmentDao.getThumbnailPathsForConversation(conversationId)

    suspend fun saveAll(attachments: List<ChatAttachment>) {
        if (attachments.isEmpty()) return
        attachmentDao.upsertAll(attachments.map { it.toEntity() })
    }

    suspend fun updateOcrText(id: String, ocrText: String?) {
        attachmentDao.updateOcrText(id, ocrText)
    }

    suspend fun updateVisualSummary(id: String, summary: String?) {
        attachmentDao.updateVisualSummary(id, summary)
    }

    suspend fun deleteById(id: String) {
        attachmentDao.deleteById(id)
    }

    suspend fun deleteForConversation(conversationId: String) {
        attachmentDao.deleteForConversation(conversationId)
    }

    private fun MessageAttachmentEntity.toDomain() = ChatAttachment(
        id = id,
        conversationId = conversationId,
        messageId = messageId,
        localPath = localPath,
        thumbnailPath = thumbnailPath,
        sourceUriString = sourceUriString,
        displayName = displayName,
        mimeType = mimeType,
        kind = AttachmentKind.fromWire(kind),
        sizeBytes = sizeBytes,
        widthPx = widthPx,
        heightPx = heightPx,
        durationMs = durationMs,
        sha256 = sha256,
        ocrText = ocrText,
        visualSummary = visualSummary,
        createdAtMillis = createdAtMillis
    )

    private fun ChatAttachment.toEntity() = MessageAttachmentEntity(
        id = id,
        conversationId = conversationId,
        messageId = messageId,
        localPath = localPath,
        thumbnailPath = thumbnailPath,
        sourceUriString = sourceUriString,
        displayName = displayName,
        mimeType = mimeType,
        kind = kind.wireValue,
        sizeBytes = sizeBytes,
        widthPx = widthPx,
        heightPx = heightPx,
        durationMs = durationMs,
        sha256 = sha256,
        ocrText = ocrText,
        visualSummary = visualSummary,
        createdAtMillis = createdAtMillis
    )
}
