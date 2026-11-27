// @lovandup-feature:coach
package com.lovandup.android.ui.coach

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Analytics
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Description
import androidx.compose.material.icons.rounded.EditNote
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.PlayArrow
import androidx.compose.material.icons.rounded.UploadFile
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.lovandup.android.AndroidUiState
import com.lovandup.android.AppSessionViewModel
import com.lovandup.android.ui.components.DISPUTE_LOCATIONS
import com.lovandup.android.ui.components.DISPUTE_REASONS
import com.lovandup.android.ui.components.EmptyStateCard
import com.lovandup.android.ui.components.REPAIR_GESTURES
import com.lovandup.android.ui.components.SectionEyebrow
import com.lovandup.android.ui.components.StatusPill
import com.lovandup.android.util.AndroidMediaUtils
import com.lovandup.android.util.DateFormatters
import com.lovandup.core.generated.AdvisorAnalysis
import com.lovandup.core.generated.Dispute
import com.lovandup.core.generated.DisputeStatus
import kotlinx.coroutines.launch
import kotlin.math.roundToInt

private val ABSOLUTE_WORDS_REGEX = Regex("\\b(toujours|jamais|tout le temps|à chaque fois|n'importe quoi)\\b", RegexOption.IGNORE_CASE)

private val SAMPLE_WHATSAPP_TEXT = """
14/11/2026 08:12 - Raphaël: Coucou, j'ai bien dormi mais un peu stressé par la semaine.
14/11/2026 08:15 - Hortense: Merci de me le dire, on se pose tranquillement ce soir pour en parler.
14/11/2026 19:40 - Raphaël: J'avais l'impression que la vaisselle tombait toujours sur moi cette semaine.
14/11/2026 19:42 - Hortense: Je comprends que ça t'ait pesé, je n'avais pas vu ta fatigue. On réorganise ensemble !
14/11/2026 19:45 - Raphaël: Merci pour ton écoute, ça me fait vraiment du bien.
""".trimIndent()

/**
 * Écran Coach unifié Android Material 3 :
 * 1) Tensions (cycle complet 5 statuts : draft_1, draft_2, open, resolved, abandoned)
 *    - Double vision partenaire en lecture seule, validation mutuelle des réparations
 * 2) Analyseur WhatsApp (import fichier .txt via `OpenDocument` Android + analyse serveur `@lovandup/core`)
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CoachScreen(
    state: AndroidUiState,
    viewModel: AppSessionViewModel,
    openCreateDispute: Boolean,
    onCreateDisputeDismissed: () -> Unit,
) {
    val myId = state.user?.memberId
    val me = state.activeMember
    val partner = state.partnerMember
    val disputes = state.snapshot?.disputes.orEmpty()

    var subTab by remember { mutableIntStateOf(0) } // 0: Tensions · 1: Analyseur WhatsApp
    var showClosed by remember { mutableStateOf(false) }

    var partnerVisionTarget by remember { mutableStateOf<Dispute?>(null) }
    var repairTarget by remember { mutableStateOf<Dispute?>(null) }
    var abandonTarget by remember { mutableStateOf<Dispute?>(null) }

    val activeDisputes = disputes.filter { it.status.isActive }
    val closedDisputes = disputes.filter { !it.status.isActive }
    val visibleDisputes = if (showClosed) closedDisputes else activeDisputes

    PullToRefreshBox(
        isRefreshing = state.isRefreshing,
        onRefresh = { viewModel.refreshSnapshot(showIndicator = true) },
        modifier = Modifier.fillMaxSize(),
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            SectionEyebrow(
                eyebrow = "Médiation & Clarté",
                title = "Coach",
            )

            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                listOf("Tensions (${activeDisputes.size})", "Analyseur WhatsApp").forEachIndexed { idx, label ->
                    SegmentedButton(
                        selected = subTab == idx,
                        onClick = { subTab = idx },
                        shape = SegmentedButtonDefaults.itemShape(idx, 2),
                    ) {
                        Text(label)
                    }
                }
            }

            if (subTab == 0) {
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    FilterChip(
                        selected = !showClosed,
                        onClick = { showClosed = false },
                        label = { Text("En cours (${activeDisputes.size})") },
                    )
                    FilterChip(
                        selected = showClosed,
                        onClick = { showClosed = true },
                        label = { Text("Clôturées (${closedDisputes.size})") },
                    )
                }

                if (visibleDisputes.isEmpty()) {
                    EmptyStateCard(
                        icon = Icons.Rounded.VolunteerActivism,
                        title = if (showClosed) "Aucune tension archivée" else "Ciel dégagé entre vous",
                        subtitle = if (showClosed) {
                            "Les sujets résolus ou abandonnés apparaîtront ici."
                        } else {
                            "Si un frottement survient, utilise « Poser un sujet » pour le traiter sereinement en 5 étapes."
                        },
                    )
                } else {
                    visibleDisputes.forEach { dispute ->
                        DisputeCardAndroid(
                            dispute = dispute,
                            myId = myId?.wireValue().orEmpty(),
                            meName = me?.name ?: "Moi",
                            partnerName = partner?.name ?: "Partenaire",
                            partnerId = partner?.id?.wireValue().orEmpty(),
                            onAddPartnerVision = { partnerVisionTarget = dispute },
                            onOpenResolution = { viewModel.openDispute(dispute.id) },
                            onValidateRepair = { repairTarget = dispute },
                            onAbandon = { abandonTarget = dispute },
                        )
                    }
                }
            } else {
                WhatsAppAnalyzerSection(
                    analysis = state.chatAnalysis,
                    isAnalyzing = state.isAnalyzingChat,
                    onAnalyze = { viewModel.analyzeWhatsAppChat(it) },
                )
            }

            Spacer(Modifier.height(84.dp))
        }
    }

    if (openCreateDispute) {
        NewDisputeBottomSheet(
            onSubmit = { reason, tension, desc, loc ->
                viewModel.createDispute(reason, tension, desc, loc)
                onCreateDisputeDismissed()
            },
            onDismiss = onCreateDisputeDismissed,
        )
    }

    partnerVisionTarget?.let { target ->
        PartnerVisionBottomSheet(
            dispute = target,
            creatorName = if (target.createdBy == myId) (me?.name ?: "Moi") else (partner?.name ?: "Ton partenaire"),
            onSubmit = { vision ->
                viewModel.addPartnerDisputeVision(target.id, vision)
                partnerVisionTarget = null
            },
            onDismiss = { partnerVisionTarget = null },
        )
    }

    repairTarget?.let { target ->
        RepairValidationBottomSheet(
            dispute = target,
            partnerName = partner?.name ?: "ton partenaire",
            onSubmit = { gestures, note, understanding ->
                viewModel.validateDisputeRepair(target.id, gestures, note, understanding)
                repairTarget = null
            },
            onDismiss = { repairTarget = null },
        )
    }

    abandonTarget?.let { target ->
        AlertDialog(
            onDismissRequest = { abandonTarget = null },
            title = { Text("Abandonner ce sujet ?") },
            text = { Text("Le sujet passera au statut « Abandonnée » dans votre historique Coach.") },
            confirmButton = {
                TextButton(onClick = {
                    viewModel.abandonDispute(target.id)
                    abandonTarget = null
                }) {
                    Text("Confirmer l'abandon")
                }
            },
            dismissButton = {
                TextButton(onClick = { abandonTarget = null }) { Text("Annuler") }
            },
        )
    }
}

@Composable
private fun DisputeCardAndroid(
    dispute: Dispute,
    myId: String,
    meName: String,
    partnerName: String,
    partnerId: String,
    onAddPartnerVision: () -> Unit,
    onOpenResolution: () -> Unit,
    onValidateRepair: () -> Unit,
    onAbandon: () -> Unit,
) {
    val isCreator = dispute.createdBy.wireValue() == myId
    val creatorLabel = if (isCreator) meName else partnerName
    val otherLabel = if (isCreator) partnerName else meName
    val otherKey = if (isCreator) partnerId else myId

    val (statusLabel, statusColor) = when (dispute.status) {
        DisputeStatus.DRAFT_1 -> "1/4 · Création 1 (attente)" to MaterialTheme.colorScheme.secondary
        DisputeStatus.DRAFT_2 -> "2/4 · Visions posées" to MaterialTheme.colorScheme.secondary
        DisputeStatus.OPEN -> "3/4 · Tension ouverte" to MaterialTheme.colorScheme.primary
        DisputeStatus.RESOLVED -> "4/4 · Résolue" to MaterialTheme.colorScheme.tertiary
        DisputeStatus.ABANDONED -> "Abandonnée" to MaterialTheme.colorScheme.onSurfaceVariant
    }

    val myVisionAdded = isCreator || !dispute.partnerVersions[myId].isNullOrBlank()
    val myRepairDone = dispute.repairsReceived.containsKey(myId)

    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = MaterialTheme.shapes.large,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                StatusPill(statusLabel, statusColor.copy(alpha = 0.14f), statusColor)
                StatusPill(
                    label = "${dispute.reason} · ${dispute.tension}/5",
                    containerColor = MaterialTheme.colorScheme.surfaceVariant,
                    contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                Text(DateFormatters.formatShort(dispute.date), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                dispute.location?.takeIf { it.isNotBlank() }?.let { loc ->
                    Row(horizontalArrangement = Arrangement.spacedBy(2.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.LocationOn, contentDescription = null, modifier = Modifier.size(13.dp), tint = MaterialTheme.colorScheme.primary)
                        Text(loc, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                    }
                }
            }

            // Vision initiale du créateur (lecture seule pour le partenaire)
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background), modifier = Modifier.fillMaxWidth()) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Vision de $creatorLabel", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.SemiBold)
                    Text(dispute.description, style = MaterialTheme.typography.bodyMedium)
                }
            }

            // Vision complémentaire du partenaire (lecture seule)
            val partnerVision = dispute.partnerVersions[otherKey]
            if (!partnerVision.isNullOrBlank()) {
                Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background), modifier = Modifier.fillMaxWidth()) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text("Vision de $otherLabel", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.secondary, fontWeight = FontWeight.SemiBold)
                        Text(partnerVision, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }

            // Réparations validées
            if (dispute.repairsReceived.isNotEmpty()) {
                Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(
                        "Réparations validées (${dispute.repairsReceived.size}/2)",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.tertiary,
                        fontWeight = FontWeight.SemiBold,
                    )
                    dispute.repairsReceived.forEach { (memberKey, validation) ->
                        val who = if (memberKey == myId) meName else partnerName
                        Text(
                            "$who : ${validation.gestures.joinToString(", ")} — ${validation.note}",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }

            if (dispute.status.isActive) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    if (!myVisionAdded && dispute.status == DisputeStatus.DRAFT_1) {
                        Button(onClick = onAddPartnerVision, modifier = Modifier.weight(1f)) {
                            Icon(Icons.Rounded.EditNote, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text("Poser ma vision")
                        }
                    } else if (dispute.status == DisputeStatus.DRAFT_2) {
                        Button(onClick = onOpenResolution, modifier = Modifier.weight(1f)) {
                            Icon(Icons.Rounded.PlayArrow, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(4.dp))
                            Text("Ouvrir la résolution")
                        }
                    } else if (!myRepairDone) {
                        Button(onClick = onValidateRepair, modifier = Modifier.weight(1f)) {
                            Icon(Icons.Rounded.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                            Spacer(Modifier.size(6.dp))
                            Text("Valider ma réparation")
                        }
                    }
                    OutlinedButton(onClick = onAbandon) {
                        Text("Abandonner")
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
private fun NewDisputeBottomSheet(
    onSubmit: (String, Int, String, String?) -> Unit,
    onDismiss: () -> Unit,
) {
    var reason by remember { mutableStateOf(DISPUTE_REASONS.first().first) }
    var tension by remember { mutableFloatStateOf(3f) }
    var location by remember { mutableStateOf(DISPUTE_LOCATIONS.first()) }
    var description by remember { mutableStateOf("") }

    val hasAbsoluteWord = ABSOLUTE_WORDS_REGEX.containsMatchIn(description)

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Poser un sujet avec calme", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)

            Text("Motif", style = MaterialTheme.typography.labelLarge)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                DISPUTE_REASONS.forEach { (id, _) ->
                    FilterChip(selected = reason == id, onClick = { reason = id }, label = { Text(id) })
                }
            }

            Column {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Niveau de tension", style = MaterialTheme.typography.labelLarge)
                    Text("${tension.roundToInt()}/5", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                }
                Slider(value = tension, onValueChange = { tension = it }, valueRange = 1f..5f, steps = 3)
            }

            Text("Lieu", style = MaterialTheme.typography.labelLarge)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                DISPUTE_LOCATIONS.forEach { loc ->
                    FilterChip(selected = location == loc, onClick = { location = loc }, label = { Text(loc) })
                }
            }

            OutlinedTextField(
                value = description,
                onValueChange = { description = it },
                label = { Text("Décris ton ressenti (« Je ressens... »)") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
            )

            if (hasAbsoluteWord) {
                Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondary.copy(alpha = 0.14f))) {
                    Row(modifier = Modifier.padding(12.dp), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.WarningAmber, contentDescription = null, tint = MaterialTheme.colorScheme.secondary)
                        Text(
                            "Astuce Coach : évite « toujours / jamais » et formule plutôt ce que tu as ressenti dans cette situation précise.",
                            style = MaterialTheme.typography.bodySmall,
                        )
                    }
                }
            }

            Button(
                onClick = { onSubmit(reason, tension.roundToInt(), description, location) },
                enabled = description.trim().length >= 5,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Créer et inviter mon partenaire à poser sa vision")
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun PartnerVisionBottomSheet(
    dispute: Dispute,
    creatorName: String,
    onSubmit: (String) -> Unit,
    onDismiss: () -> Unit,
) {
    var vision by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Ajouter ma vision", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background)) {
                Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text("Vision de $creatorName (lecture seule)", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                    Text(dispute.description, style = MaterialTheme.typography.bodyMedium)
                }
            }
            OutlinedTextField(
                value = vision,
                onValueChange = { vision = it },
                label = { Text("Comment as-tu vécu ce moment ?") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onSubmit(vision) },
                enabled = vision.trim().length >= 5,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Enregistrer ma vision")
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
private fun RepairValidationBottomSheet(
    dispute: Dispute,
    partnerName: String,
    onSubmit: (List<String>, String, String?) -> Unit,
    onDismiss: () -> Unit,
) {
    var selectedGestures by remember { mutableStateOf(setOf(REPAIR_GESTURES.first())) }
    var note by remember { mutableStateOf("") }
    var understanding by remember { mutableStateOf(dispute.understanding) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Valider la réparation reçue", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            Text(
                "Quels gestes de $partnerName t'ont aidé à apaiser cette tension ? Dès que vous avez tous les deux validé, le sujet passe en Résolue.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                REPAIR_GESTURES.forEach { g ->
                    val active = g in selectedGestures
                    FilterChip(
                        selected = active,
                        onClick = {
                            selectedGestures = if (active) selectedGestures - g else selectedGestures + g
                        },
                        label = { Text(g) },
                    )
                }
            }

            OutlinedTextField(
                value = note,
                onValueChange = { note = it },
                label = { Text("Ce qui a concrètement arrangé les choses") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = understanding,
                onValueChange = { understanding = it },
                label = { Text("Ce qu'on retient ensemble (optionnel)") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
            )

            Button(
                onClick = { onSubmit(selectedGestures.toList(), note, understanding.ifBlank { null }) },
                enabled = selectedGestures.isNotEmpty() && note.trim().length >= 5,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Valider la réparation de mon côté")
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}

@Composable
private fun WhatsAppAnalyzerSection(
    analysis: AdvisorAnalysis?,
    isAnalyzing: Boolean,
    onAnalyze: (String) -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var rawText by remember { mutableStateOf("") }

    val docPicker = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) {
            scope.launch {
                val content = AndroidMediaUtils.readTextDocument(context, uri)
                if (!content.isNullOrBlank()) rawText = content
            }
        }
    }

    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = MaterialTheme.shapes.large,
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.Analytics, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                Text("Analyseur de conversation WhatsApp", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            }
            Text(
                "Importe un export .txt WhatsApp ou colle un extrait : le moteur Coach de @lovandup/core analyse l'équilibre, la tonalité et propose des pistes concrètes.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                FilledTonalButton(
                    onClick = { docPicker.launch(arrayOf("text/plain", "*/*")) },
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(Icons.Rounded.UploadFile, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text("Importer .txt")
                }
                OutlinedButton(
                    onClick = { rawText = SAMPLE_WHATSAPP_TEXT },
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(Icons.Rounded.Description, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(6.dp))
                    Text("Exemple")
                }
            }

            OutlinedTextField(
                value = rawText,
                onValueChange = { rawText = it },
                label = { Text("Extrait WhatsApp / SMS") },
                minLines = 4,
                maxLines = 8,
                modifier = Modifier.fillMaxWidth(),
            )

            Button(
                onClick = { onAnalyze(rawText) },
                enabled = !isAnalyzing && rawText.isNotBlank(),
                modifier = Modifier.fillMaxWidth(),
            ) {
                if (isAnalyzing) {
                    CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.size(18.dp))
                } else {
                    Text("Lancer l'analyse Coach")
                }
            }
        }
    }

    analysis?.let { result ->
        Card(
            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
            shape = MaterialTheme.shapes.large,
            modifier = Modifier.fillMaxWidth(),
        ) {
            Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                    Text(result.tone, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, color = MaterialTheme.colorScheme.primary)
                    StatusPill("${result.toneScore}/100", MaterialTheme.colorScheme.primary.copy(alpha = 0.14f), MaterialTheme.colorScheme.primary)
                }
                Text(result.toneDescription, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

                if (result.shares.isNotEmpty()) {
                    Text("Répartition de la parole (${result.meta.totalMessages} messages)", style = MaterialTheme.typography.labelLarge)
                    result.shares.forEach { share ->
                        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Text(share.name, style = MaterialTheme.typography.bodySmall, fontWeight = FontWeight.SemiBold)
                                Text("${share.percentage}% (${share.count} msgs)", style = MaterialTheme.typography.bodySmall)
                            }
                            LinearProgressIndicator(
                                progress = { (share.percentage / 100f).coerceIn(0f, 1f) },
                                modifier = Modifier.fillMaxWidth(),
                            )
                        }
                    }
                }

                if (result.frictions.isNotEmpty()) {
                    Text("Points d'attention repérés", style = MaterialTheme.typography.labelLarge)
                    result.frictions.forEach { f ->
                        Text("• ${f.topic} (${f.frequency}×) : ${f.description}", style = MaterialTheme.typography.bodySmall)
                    }
                }

                if (result.actions.isNotEmpty()) {
                    Text("Pistes d'action recommandées", style = MaterialTheme.typography.labelLarge, color = MaterialTheme.colorScheme.tertiary)
                    result.actions.forEach { act ->
                        Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background), modifier = Modifier.fillMaxWidth()) {
                            Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(2.dp)) {
                                Text(act.title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                                Text(act.detail, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            }
        }
    }
}
