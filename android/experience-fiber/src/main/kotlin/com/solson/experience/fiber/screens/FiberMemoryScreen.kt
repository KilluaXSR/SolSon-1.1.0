package com.solson.experience.fiber.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.solson.core.experience.api.ExperienceMemoryPort
import com.solson.core.localization.R
import com.solson.core.model.MemoryNote
import com.solson.core.model.UserMemoryProfile
import com.solson.experience.fiber.icons.FiberOpticIcons
import com.solson.experience.fiber.primitives.FiberAnchorButton
import com.solson.experience.fiber.primitives.FiberDialog
import com.solson.experience.fiber.primitives.FiberOrbIconButton
import com.solson.experience.fiber.primitives.FiberRecessedTextField
import com.solson.experience.fiber.primitives.FiberSecondaryButton
import com.solson.experience.fiber.primitives.fiberPlate
import com.solson.experience.fiber.theme.LocalFiberPalette
import com.solson.experience.fiber.theme.LocalFiberTypography

@Composable
fun FiberMemoryScreen(
    memoryPort: ExperienceMemoryPort,
    onBack: () -> Unit
) {
    val palette = LocalFiberPalette.current
    val typography = LocalFiberTypography.current
    val profile by memoryPort.profile.collectAsState()
    val notes by memoryPort.notes.collectAsState()

    var name by remember { mutableStateOf(profile.name) }
    var description by remember { mutableStateOf(profile.userDescription) }
    var topic by remember { mutableStateOf(profile.interestingTopic) }
    var characteristic by remember { mutableStateOf(profile.generalCharacteristic) }
    var savedIndicator by remember { mutableStateOf(false) }

    LaunchedEffect(profile) {
        name = profile.name
        description = profile.userDescription
        topic = profile.interestingTopic
        characteristic = profile.generalCharacteristic
    }

    var editingNote by remember { mutableStateOf<MemoryNote?>(null) }
    var showNewNoteDialog by remember { mutableStateOf(false) }
    var showClearConfirm by remember { mutableStateOf(false) }

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(palette.m0Canvas)
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 10.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            FiberOrbIconButton(
                icon = FiberOpticIcons.Back,
                contentDescription = stringResource(R.string.nav_back),
                onClick = onBack,
                size = 42.dp
            )
            Text(
                text = stringResource(R.string.memory_title),
                style = typography.titlePage,
                color = palette.inkPrimary
            )
        }

        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 8.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .fiberPlate(cornerRadius = 16.dp)
                        .padding(16.dp),
                    verticalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = stringResource(R.string.memory_subtitle),
                        style = typography.bodyCompact,
                        color = palette.inkSecondary
                    )
                    FiberRecessedTextField(
                        value = name,
                        onValueChange = { name = it; savedIndicator = false },
                        label = stringResource(R.string.memory_field_name),
                        placeholder = stringResource(R.string.memory_field_name),
                        singleLine = true
                    )
                    FiberRecessedTextField(
                        value = description,
                        onValueChange = { description = it; savedIndicator = false },
                        label = stringResource(R.string.memory_field_description),
                        placeholder = stringResource(R.string.memory_field_description),
                        singleLine = false,
                        minLines = 2
                    )
                    FiberRecessedTextField(
                        value = topic,
                        onValueChange = { topic = it; savedIndicator = false },
                        label = stringResource(R.string.memory_field_topic),
                        placeholder = stringResource(R.string.memory_field_topic),
                        singleLine = false,
                        minLines = 2
                    )
                    FiberRecessedTextField(
                        value = characteristic,
                        onValueChange = { characteristic = it; savedIndicator = false },
                        label = stringResource(R.string.memory_field_characteristic),
                        placeholder = stringResource(R.string.memory_field_characteristic),
                        singleLine = false,
                        minLines = 2
                    )

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        FiberAnchorButton(
                            text = stringResource(R.string.memory_save_profile),
                            onClick = {
                                memoryPort.saveProfile(
                                    UserMemoryProfile(
                                        name = name.trim(),
                                        userDescription = description.trim(),
                                        interestingTopic = topic.trim(),
                                        generalCharacteristic = characteristic.trim()
                                    )
                                )
                                savedIndicator = true
                            }
                        )
                        if (savedIndicator) {
                            Text(
                                text = stringResource(R.string.memory_saved_toast),
                                style = typography.monoTelemetry,
                                color = palette.statusReady
                            )
                        }
                    }
                }
            }

            item {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 6.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = stringResource(R.string.memory_notes_header),
                        style = typography.titleSection,
                        color = palette.inkPrimary
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        FiberSecondaryButton(
                            text = stringResource(R.string.memory_add_note),
                            onClick = { showNewNoteDialog = true }
                        )
                        FiberSecondaryButton(
                            text = stringResource(R.string.memory_clear_all),
                            tint = palette.statusDanger,
                            onClick = { showClearConfirm = true }
                        )
                    }
                }
            }

            if (notes.isEmpty()) {
                item(key = "notes_empty") {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .fiberPlate(cornerRadius = 14.dp)
                            .padding(18.dp),
                        horizontalAlignment = Alignment.CenterHorizontally
                    ) {
                        Text(
                            text = stringResource(R.string.memory_notes_empty),
                            style = typography.bodyCompact,
                            color = palette.inkTertiary
                        )
                    }
                }
            } else {
                items(notes, key = { it.id }) { note ->
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .fiberPlate(cornerRadius = 14.dp)
                        .padding(14.dp),
                    verticalAlignment = Alignment.Top,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Column(
                        modifier = Modifier.weight(1f),
                        verticalArrangement = Arrangement.spacedBy(4.dp)
                    ) {
                        if (note.title.isNotBlank()) {
                            Text(
                                text = note.title,
                                style = typography.labelControl,
                                color = palette.inkPrimary
                            )
                        }
                        Text(
                            text = note.content,
                            style = typography.bodyCompact,
                            color = palette.inkSecondary
                        )
                    }
                    FiberOrbIconButton(
                        icon = FiberOpticIcons.Edit,
                        contentDescription = stringResource(R.string.chat_rename),
                        onClick = { editingNote = note },
                        size = 38.dp
                    )
                    FiberOrbIconButton(
                        icon = FiberOpticIcons.Delete,
                        contentDescription = stringResource(R.string.chat_delete),
                        onClick = { memoryPort.deleteNote(note.id) },
                        size = 38.dp,
                        tint = palette.statusDanger
                    )
                }
            }
            }

            item { Spacer(modifier = Modifier.height(20.dp)) }
        }
    }

    if (showNewNoteDialog || editingNote != null) {
        val target = editingNote
        var noteTitle by remember(target?.id) { mutableStateOf(target?.title.orEmpty()) }
        var noteContent by remember(target?.id) { mutableStateOf(target?.content.orEmpty()) }

        FiberDialog(
            title = stringResource(R.string.memory_notes_header),
            onDismiss = {
                showNewNoteDialog = false
                editingNote = null
            },
            body = {
                Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                    FiberRecessedTextField(
                        value = noteTitle,
                        onValueChange = { noteTitle = it },
                        label = stringResource(R.string.memory_note_title),
                        placeholder = stringResource(R.string.memory_note_title),
                        singleLine = true
                    )
                    FiberRecessedTextField(
                        value = noteContent,
                        onValueChange = { noteContent = it },
                        label = stringResource(R.string.memory_note_content),
                        placeholder = stringResource(R.string.memory_note_content),
                        singleLine = false,
                        minLines = 3
                    )
                }
            },
            confirmText = stringResource(R.string.chat_save),
            onConfirm = {
                if (noteContent.isNotBlank()) {
                    memoryPort.upsertNote(target?.id, noteTitle.trim(), noteContent.trim())
                }
                showNewNoteDialog = false
                editingNote = null
            },
            dismissText = stringResource(R.string.chat_cancel)
        )
    }

    if (showClearConfirm) {
        FiberDialog(
            title = stringResource(R.string.fiber_clear_memory_title),
            onDismiss = { showClearConfirm = false },
            body = {
                Text(
                    text = stringResource(R.string.fiber_clear_memory_body),
                    style = typography.bodyCompact,
                    color = palette.inkSecondary
                )
            },
            confirmText = stringResource(R.string.memory_clear_all),
            onConfirm = {
                memoryPort.clearAllMemory()
                showClearConfirm = false
            },
            dismissText = stringResource(R.string.chat_cancel),
            destructive = true
        )
    }
}
