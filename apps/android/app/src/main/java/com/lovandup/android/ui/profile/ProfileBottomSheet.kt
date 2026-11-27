// @lovandup-feature:profile
package com.lovandup.android.ui.profile

import android.content.Intent
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalClipboardManager
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.AnnotatedString
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.lovandup.android.AndroidUiState
import com.lovandup.android.AppSessionViewModel
import com.lovandup.android.ui.components.AVATAR_OPTIONS
import com.lovandup.android.ui.components.MemberAvatarBadge
import com.lovandup.android.ui.components.avatarIcon
import com.lovandup.core.generated.LovAndUpThemeRegistry
import com.lovandup.core.generated.LoveLanguage
import com.lovandup.core.generated.ThemeId

/**
 * Feuille modale Profil & Paramètres Android Material 3 :
 * - Édition complète du profil (prénom, bio, emblème, langage d'amour, kiffs)
 * - Copie 1-tap + Share Sheet Android (`Intent.ACTION_SEND`) du code d'invitation
 * - Sélecteur des 4 thèmes Material 3 générés depuis `@lovandup/core`
 * - Configuration rapide de l'URL backend & déconnexion
 */
@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
fun ProfileBottomSheet(
    state: AndroidUiState,
    viewModel: AppSessionViewModel,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val clipboard = LocalClipboardManager.current
    val member = state.activeMember

    var name by remember(member) { mutableStateOf(member?.name.orEmpty()) }
    var bio by remember(member) { mutableStateOf(member?.bio.orEmpty()) }
    var emoji by remember(member) { mutableStateOf(member?.emoji ?: "compass") }
    var loveLanguage by remember(member) { mutableStateOf(member?.loveLanguage ?: LoveLanguage.TEMPS) }
    var kiffsText by remember(member) { mutableStateOf(member?.kiffs?.joinToString(", ").orEmpty()) }
    var serverUrl by remember(state.apiBaseUrl) { mutableStateOf(state.apiBaseUrl) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Row(
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                MemberAvatarBadge(emoji, member?.color, size = 50.dp)
                Column(modifier = Modifier.weight(1f)) {
                    Text(member?.name ?: "Mon profil", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
                    Text(state.user?.email.orEmpty(), style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }

            // Code invitation : Copier + Partager Android natif
            state.snapshot?.space?.inviteCode?.let { code ->
                OutlinedCard(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column {
                            Text("CODE D'INVITATION COUPLE", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text(code, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                        }
                        Row {
                            IconButton(
                                onClick = {
                                    clipboard.setText(AnnotatedString(code))
                                    viewModel.showSnackbar("Code $code copié")
                                },
                            ) {
                                Icon(Icons.Rounded.ContentCopy, contentDescription = "Copier le code")
                            }
                            FilledTonalButton(
                                onClick = {
                                    val sendIntent = Intent(Intent.ACTION_SEND).apply {
                                        putExtra(Intent.EXTRA_TEXT, "Rejoins notre espace lov&Up avec le code : $code")
                                        type = "text/plain"
                                    }
                                    context.startActivity(Intent.createChooser(sendIntent, "Inviter mon partenaire"))
                                },
                            ) {
                                Icon(Icons.Rounded.Share, contentDescription = null, modifier = Modifier.size(16.dp))
                                Spacer(Modifier.size(6.dp))
                                Text("Partager")
                            }
                        }
                    }
                }
            }

            HorizontalDivider()

            // Édition profil membre
            Text("MON PROFIL", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.SemiBold)
            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text("Prénom") },
                modifier = Modifier.fillMaxWidth(),
                singleLine = true,
            )
            OutlinedTextField(
                value = bio,
                onValueChange = { bio = it },
                label = { Text("Bio / petit mot") },
                modifier = Modifier.fillMaxWidth(),
                maxLines = 2,
            )
            OutlinedTextField(
                value = kiffsText,
                onValueChange = { kiffsText = it },
                label = { Text("Mes kiffs (séparés par des virgules)") },
                modifier = Modifier.fillMaxWidth(),
                maxLines = 2,
            )

            Text("Emblème", style = MaterialTheme.typography.labelMedium)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                AVATAR_OPTIONS.forEach { (id, label) ->
                    FilterChip(
                        selected = emoji == id,
                        onClick = { emoji = id },
                        leadingIcon = { Icon(avatarIcon(id), contentDescription = null, modifier = Modifier.size(16.dp)) },
                        label = { Text(label) },
                    )
                }
            }

            Text("Langage d'amour", style = MaterialTheme.typography.labelMedium)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                LoveLanguage.entries.forEach { lang ->
                    FilterChip(
                        selected = loveLanguage == lang,
                        onClick = { loveLanguage = lang },
                        label = { Text(lang.label) },
                    )
                }
            }

            Button(
                onClick = {
                    val kiffs = kiffsText.split(",").map { it.trim() }.filter { it.isNotBlank() }
                    viewModel.updateMemberProfile(name, bio, emoji, loveLanguage, kiffs)
                },
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Enregistrer mon profil")
            }

            HorizontalDivider()

            // 4 thèmes Material 3
            Text("THÈME MATERIAL 3", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.SemiBold)
            LovAndUpThemeRegistry.all.forEach { item ->
                val active = state.activeTheme == item.id
                OutlinedCard(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { viewModel.selectTheme(item.id) },
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Box(
                            modifier = Modifier
                                .size(22.dp)
                                .clip(CircleShape)
                                .background(Color(item.primary)),
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(item.label, fontWeight = FontWeight.SemiBold)
                            Text(item.subtitle, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                        }
                        if (active) {
                            Icon(Icons.Rounded.CheckCircle, contentDescription = "Actif", tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }

            HorizontalDivider()

            // Serveur API & Déconnexion
            Text("SYNCHRONISATION SERVEUR", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                verticalAlignment = Alignment.CenterVertically,
            ) {
                OutlinedTextField(
                    value = serverUrl,
                    onValueChange = { serverUrl = it },
                    label = { Text("URL API") },
                    singleLine = true,
                    modifier = Modifier.weight(1f),
                )
                TextButton(onClick = { viewModel.setApiBaseUrl(serverUrl) }) {
                    Text("OK")
                }
            }

            TextButton(
                onClick = {
                    onDismiss()
                    viewModel.logout()
                },
                colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.error),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Se déconnecter")
            }
            Spacer(Modifier.height(20.dp))
        }
    }
}
