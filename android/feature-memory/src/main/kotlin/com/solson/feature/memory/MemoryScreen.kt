package com.solson.feature.memory

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.unit.dp
import com.solson.core.localization.R
import com.solson.core.model.MemoryNote
import com.solson.core.model.UserMemoryProfile
import com.solson.core.ui.LocalSolSonPalette
import com.solson.core.ui.MetallicCard
import com.solson.core.ui.SolSonIcons
import com.solson.core.ui.SolSonTopBar

@Composable
fun MemoryScreen(
    profile: UserMemoryProfile,
    notes: List<MemoryNote>,
    onBackClick: () -> Unit,
    onSaveProfile: (UserMemoryProfile) -> Unit,
    onUpsertNote: (id: String?, title: String, content: String) -> Unit,
    onDeleteNote: (String) -> Unit,
    onClearAll: () -> Unit
) {
    val palette = LocalSolSonPalette.current
    var name by remember { mutableStateOf(profile.name) }
    var description by remember { mutableStateOf(profile.userDescription) }
    var topic by remember { mutableStateOf(profile.interestingTopic) }
    var characteristic by remember { mutableStateOf(profile.generalCharacteristic) }
    var savedBanner by remember { mutableStateOf(false) }

    LaunchedEffect(profile) {
        name = profile.name
        description = profile.userDescription
        topic = profile.interestingTopic
        characteristic = profile.generalCharacteristic
    }

    var editingNote by remember { mutableStateOf<MemoryNote?>(null) }
    var showNewNoteDialog by remember { mutableStateOf(false) }

    Scaffold(
        containerColor = palette.backgroundCanvas,
        topBar = {
            SolSonTopBar(
                title = stringResource(R.string.memory_title),
                isRootScreen = false,
                onMenuOrBackClick = onBackClick
            )
        }
    ) { innerPadding ->
        LazyColumn(
            modifier = Modifier
                .fillMaxSize()
                .background(palette.backgroundCanvas)
                .padding(innerPadding)
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            item {
                MetallicCard(modifier = Modifier.fillMaxWidth()) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            text = stringResource(R.string.memory_subtitle),
                            style = MaterialTheme.typography.bodyMedium,
                            color = palette.inkSecondary
                        )
                        OutlinedTextField(
                            value = name,
                            onValueChange = { name = it; savedBanner = false },
                            label = { Text(stringResource(R.string.memory_field_name)) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = description,
                            onValueChange = { description = it; savedBanner = false },
                            label = { Text(stringResource(R.string.memory_field_description)) },
                            minLines = 2,
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = topic,
                            onValueChange = { topic = it; savedBanner = false },
                            label = { Text(stringResource(R.string.memory_field_topic)) },
                            minLines = 2,
                            modifier = Modifier.fillMaxWidth()
                        )
                        OutlinedTextField(
                            value = characteristic,
                            onValueChange = { characteristic = it; savedBanner = false },
                            label = { Text(stringResource(R.string.memory_field_characteristic)) },
                            minLines = 2,
                            modifier = Modifier.fillMaxWidth()
                        )

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Button(
                                onClick = {
                                    onSaveProfile(
                                        UserMemoryProfile(
                                            name = name,
                                            userDescription = description,
                                            interestingTopic = topic,
                                            generalCharacteristic = characteristic
                                        )
                                    )
                                    savedBanner = true
                                },
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = palette.accentSilver,
                                    contentColor = palette.backgroundCanvas
                                )
                            ) {
                                Text(stringResource(R.string.memory_save_profile))
                            }
                            if (savedBanner) {
                                Text(
                                    text = stringResource(R.string.memory_saved_toast),
                                    style = MaterialTheme.typography.labelMedium,
                                    color = palette.successInk
                                )
                            }
                        }
                    }
                }
            }

            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = stringResource(R.string.memory_notes_header),
                        style = MaterialTheme.typography.titleMedium,
                        color = palette.inkPrimary
                    )
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        OutlinedButton(onClick = { showNewNoteDialog = true }) {
                            Text(stringResource(R.string.memory_add_note))
                        }
                        OutlinedButton(onClick = onClearAll) {
                            Text(stringResource(R.string.memory_clear_all), color = palette.dangerInk)
                        }
                    }
                }
            }

            items(notes, key = { it.id }) { note ->
                MetallicCard(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.Top
                    ) {
                        Column(
                            modifier = Modifier.weight(1f),
                            verticalArrangement = Arrangement.spacedBy(4.dp)
                        ) {
                            if (note.title.isNotBlank()) {
                                Text(
                                    text = note.title,
                                    style = MaterialTheme.typography.titleMedium,
                                    color = palette.inkPrimary
                                )
                            }
                            Text(
                                text = note.content,
                                style = MaterialTheme.typography.bodyMedium,
                                color = palette.inkSecondary
                            )
                        }
                        IconButton(onClick = { editingNote = note }) {
                            Icon(
                                SolSonIcons.Edit,
                                contentDescription = stringResource(R.string.chat_rename),
                                tint = palette.chromeHighlight
                            )
                        }
                        IconButton(onClick = { onDeleteNote(note.id) }) {
                            Icon(
                                SolSonIcons.Delete,
                                contentDescription = stringResource(R.string.chat_delete),
                                tint = palette.dangerInk
                            )
                        }
                    }
                }
            }

            item { Spacer(modifier = Modifier.height(24.dp)) }
        }
    }

    if (showNewNoteDialog || editingNote != null) {
        val current = editingNote
        var noteTitle by remember(current) { mutableStateOf(current?.title.orEmpty()) }
        var noteContent by remember(current) { mutableStateOf(current?.content.orEmpty()) }

        AlertDialog(
            onDismissRequest = {
                showNewNoteDialog = false
                editingNote = null
            },
            title = { Text(stringResource(R.string.memory_notes_header)) },
            text = {
                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    OutlinedTextField(
                        value = noteTitle,
                        onValueChange = { noteTitle = it },
                        label = { Text(stringResource(R.string.memory_note_title)) },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth()
                    )
                    OutlinedTextField(
                        value = noteContent,
                        onValueChange = { noteContent = it },
                        label = { Text(stringResource(R.string.memory_note_content)) },
                        minLines = 3,
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            },
            confirmButton = {
                TextButton(
                    onClick = {
                        if (noteContent.isNotBlank()) {
                            onUpsertNote(current?.id, noteTitle, noteContent)
                        }
                        showNewNoteDialog = false
                        editingNote = null
                    }
                ) {
                    Text(stringResource(R.string.chat_save))
                }
            },
            dismissButton = {
                TextButton(
                    onClick = {
                        showNewNoteDialog = false
                        editingNote = null
                    }
                ) {
                    Text(stringResource(R.string.chat_cancel))
                }
            }
        )
    }
}
