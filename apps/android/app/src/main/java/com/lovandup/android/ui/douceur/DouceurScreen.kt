// @lovandup-feature:douceur
package com.lovandup.android.ui.douceur

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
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
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.EmojiEvents
import androidx.compose.material.icons.rounded.PhotoCamera
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Send
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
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
import com.lovandup.android.ui.components.Base64PhotoImage
import com.lovandup.android.ui.components.EmptyStateCard
import com.lovandup.android.ui.components.MemberAvatarBadge
import com.lovandup.android.ui.components.SectionEyebrow
import com.lovandup.android.ui.components.StatusPill
import com.lovandup.android.util.AndroidMediaUtils
import com.lovandup.android.util.DateFormatters
import com.lovandup.core.generated.TruthDareChallenge
import com.lovandup.core.generated.TruthDareChallengeStatus
import kotlinx.coroutines.launch
import kotlin.math.ceil
import kotlin.math.max
import kotlin.math.roundToInt

private val DOUCEUR_INSPIRATIONS_ACTION = listOf(
    "Prépare-moi ma boisson chaude préférée avec un petit mot",
    "Envoie-moi une photo de quelque chose qui te fait penser à nous",
    "Fais-moi un massage des épaules de 10 minutes ce soir",
    "Choisis notre prochaine sortie surprise de la semaine",
)

private val DOUCEUR_INSPIRATIONS_MOT = listOf(
    "Écris-moi 3 détails qui t'ont plu chez moi cette semaine",
    "Quel est ton souvenir préféré de nous deux cette année ?",
    "Dis-moi une chose que tu as hâte qu'on vive ensemble",
    "Décris notre couple en trois mots doux et pourquoi",
)

/**
 * Écran Douceur complet Android Material 3 (Action ou Mot doux) :
 * - Tableau des points validés pour chaque partenaire
 * - Création avec points max (2..100) et inspirations rapides
 * - Réponse + preuve photo via Android Photo Picker (`PickVisualMedia`)
 * - Validation flexible entre `ceil(max/2)` et `max`, demande de complément ou refus (0 pt)
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DouceurScreen(
    state: AndroidUiState,
    viewModel: AppSessionViewModel,
    openCreateRequest: Boolean,
    onCreateSheetDismissed: () -> Unit,
) {
    val myId = state.user?.memberId
    val me = state.activeMember
    val partner = state.partnerMember
    val all = state.snapshot?.truthDareChallenges.orEmpty()

    var filterIndex by remember { mutableIntStateOf(0) } // 0: À traiter · 1: Envoyées · 2: Terminées
    var answeringTarget by remember { mutableStateOf<TruthDareChallenge?>(null) }
    var validatingTarget by remember { mutableStateOf<TruthDareChallenge?>(null) }

    val myPoints = all.filter { it.toId == myId && it.status == TruthDareChallengeStatus.VALIDATED }
        .sumOf { it.awardedPoints ?: it.points }
    val partnerPoints = all.filter { it.toId == partner?.id && it.status == TruthDareChallengeStatus.VALIDATED }
        .sumOf { it.awardedPoints ?: it.points }

    val toHandle = all.filter {
        (it.toId == myId && it.status == TruthDareChallengeStatus.PENDING_ANSWER) ||
            (it.fromId == myId && it.status == TruthDareChallengeStatus.PENDING_VALIDATION)
    }
    val sentActive = all.filter {
        it.fromId == myId && it.status == TruthDareChallengeStatus.PENDING_ANSWER
    }
    val completed = all.filter {
        it.status == TruthDareChallengeStatus.VALIDATED || it.status == TruthDareChallengeStatus.REFUSED
    }

    val displayed = when (filterIndex) {
        0 -> toHandle
        1 -> sentActive
        else -> completed
    }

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
                eyebrow = "Action ou Mot doux",
                title = "Douceur",
            )

            // Tableau de score du couple
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = MaterialTheme.shapes.large,
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(16.dp),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                        MemberAvatarBadge(me?.emoji, me?.color, size = 38.dp)
                        Column {
                            Text(me?.name ?: "Moi", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text("$myPoints pts", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.primary)
                        }
                    }
                    Icon(Icons.Rounded.EmojiEvents, contentDescription = null, tint = MaterialTheme.colorScheme.secondary)
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                        Column(horizontalAlignment = Alignment.End) {
                            Text(partner?.name ?: "Partenaire", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            Text("$partnerPoints pts", style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.Bold, color = MaterialTheme.colorScheme.secondary)
                        }
                        MemberAvatarBadge(partner?.emoji, partner?.color, size = 38.dp)
                    }
                }
            }

            // Filtres Material 3
            val filterLabels = listOf("À traiter (${toHandle.size})", "En attente (${sentActive.size})", "Terminées (${completed.size})")
            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                filterLabels.forEachIndexed { idx, label ->
                    SegmentedButton(
                        selected = filterIndex == idx,
                        onClick = { filterIndex = idx },
                        shape = SegmentedButtonDefaults.itemShape(idx, filterLabels.size),
                    ) {
                        Text(label, maxLines = 1, style = MaterialTheme.typography.labelSmall)
                    }
                }
            }

            if (displayed.isEmpty()) {
                EmptyStateCard(
                    icon = Icons.Rounded.AutoAwesome,
                    title = when (filterIndex) {
                        0 -> "Rien à traiter pour l'instant"
                        1 -> "Aucune demande en attente"
                        else -> "Aucun historique Douceur"
                    },
                    subtitle = "Utilise le bouton « Demander » pour envoyer une Action ou un Mot doux à ${partner?.name ?: "ton partenaire"}.",
                )
            } else {
                displayed.forEach { item ->
                    ChallengeCard(
                        item = item,
                        isMineSender = item.fromId == myId,
                        senderName = if (item.fromId == myId) (me?.name ?: "Moi") else (partner?.name ?: "Partenaire"),
                        receiverName = if (item.toId == myId) (me?.name ?: "Moi") else (partner?.name ?: "Partenaire"),
                        onAnswer = { answeringTarget = item },
                        onValidate = { validatingTarget = item },
                        onDelete = { viewModel.deleteChallenge(item.id) },
                    )
                }
            }

            Spacer(Modifier.height(84.dp))
        }
    }

    if (openCreateRequest) {
        CreateChallengeBottomSheet(
            partnerName = partner?.name ?: "ton partenaire",
            onSubmit = { type, prompt, points ->
                viewModel.createChallenge(type, prompt, points)
                onCreateSheetDismissed()
            },
            onDismiss = onCreateSheetDismissed,
        )
    }

    answeringTarget?.let { target ->
        AnswerChallengeBottomSheet(
            challenge = target,
            onSubmit = { text, photo ->
                viewModel.answerChallenge(target.id, text, photo)
                answeringTarget = null
            },
            onDismiss = { answeringTarget = null },
        )
    }

    validatingTarget?.let { target ->
        ValidateChallengeBottomSheet(
            challenge = target,
            partnerName = partner?.name ?: "ton partenaire",
            onValidate = { pts ->
                viewModel.validateChallenge(target.id, pts)
                validatingTarget = null
            },
            onComplement = {
                viewModel.requestChallengeComplement(target.id)
                validatingTarget = null
            },
            onRefuse = {
                viewModel.refuseChallenge(target.id)
                validatingTarget = null
            },
            onDismiss = { validatingTarget = null },
        )
    }
}

@Composable
private fun ChallengeCard(
    item: TruthDareChallenge,
    isMineSender: Boolean,
    senderName: String,
    receiverName: String,
    onAnswer: () -> Unit,
    onValidate: () -> Unit,
    onDelete: () -> Unit,
) {
    val isAction = item.type == "action"
    val (statusLabel, statusColor) = when (item.status) {
        TruthDareChallengeStatus.PENDING_ANSWER -> "En attente de réponse" to MaterialTheme.colorScheme.secondary
        TruthDareChallengeStatus.PENDING_VALIDATION -> "À valider" to MaterialTheme.colorScheme.primary
        TruthDareChallengeStatus.VALIDATED -> "Validée · +${item.awardedPoints ?: item.points} pts" to MaterialTheme.colorScheme.tertiary
        TruthDareChallengeStatus.REFUSED -> "Refusée · 0 pt" to MaterialTheme.colorScheme.error
    }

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
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                    StatusPill(
                        label = if (isAction) "Action" else "Mot doux",
                        containerColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.14f),
                        contentColor = MaterialTheme.colorScheme.primary,
                    )
                    StatusPill(
                        label = "Max ${item.points} pts",
                        containerColor = MaterialTheme.colorScheme.surfaceVariant,
                        contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                StatusPill(
                    label = statusLabel,
                    containerColor = statusColor.copy(alpha = 0.14f),
                    contentColor = statusColor,
                )
            }

            Text(
                text = "$senderName -> $receiverName · ${DateFormatters.formatDayMonth(item.createdAt)}",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            Text(
                text = item.prompt,
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.SemiBold,
            )

            if (!item.responseText.isNullOrBlank()) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background),
                    shape = MaterialTheme.shapes.medium,
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Column(modifier = Modifier.padding(12.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Text("Réponse de $receiverName", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                        Text(item.responseText!!, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }

            if (!item.proofImage.isNullOrBlank()) {
                Base64PhotoImage(
                    dataUrl = item.proofImage,
                    contentDescription = "Preuve photo",
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(180.dp),
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                if (!isMineSender && item.status == TruthDareChallengeStatus.PENDING_ANSWER) {
                    Button(onClick = onAnswer) {
                        Icon(Icons.Rounded.Send, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Répondre / Preuve")
                    }
                } else if (isMineSender && item.status == TruthDareChallengeStatus.PENDING_VALIDATION) {
                    Button(onClick = onValidate) {
                        Icon(Icons.Rounded.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Évaluer & attribuer les points")
                    }
                } else {
                    Spacer(Modifier.size(1.dp))
                }

                if (isMineSender && item.status == TruthDareChallengeStatus.PENDING_ANSWER) {
                    IconButton(onClick = onDelete) {
                        Icon(Icons.Rounded.Delete, contentDescription = "Supprimer", tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
private fun CreateChallengeBottomSheet(
    partnerName: String,
    onSubmit: (String, String, Int) -> Unit,
    onDismiss: () -> Unit,
) {
    var typeIndex by remember { mutableIntStateOf(0) } // 0 = action, 1 = verite (Mot doux)
    var prompt by remember { mutableStateOf("") }
    var points by remember { mutableFloatStateOf(20f) }

    val typeWire = if (typeIndex == 0) "action" else "verite"
    val maxPts = points.roundToInt()
    val minPts = max(1, ceil(maxPts / 2.0).toInt())
    val inspirations = if (typeIndex == 0) DOUCEUR_INSPIRATIONS_ACTION else DOUCEUR_INSPIRATIONS_MOT

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text("Demander une douceur à $partnerName", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)

            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                listOf("Action", "Mot doux").forEachIndexed { idx, label ->
                    SegmentedButton(
                        selected = typeIndex == idx,
                        onClick = { typeIndex = idx },
                        shape = SegmentedButtonDefaults.itemShape(idx, 2),
                    ) {
                        Text(label)
                    }
                }
            }

            OutlinedTextField(
                value = prompt,
                onValueChange = { prompt = it },
                label = { Text(if (typeIndex == 0) "Quelle action souhaites-tu ?" else "Quel mot doux souhaites-tu ?") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
            )

            Text("Inspirations rapides", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                inspirations.forEach { idea ->
                    AssistChip(onClick = { prompt = idea }, label = { Text(idea, maxLines = 1) })
                }
            }

            Column {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Points max en jeu", style = MaterialTheme.typography.labelLarge)
                    Text("$maxPts pts (validation libre $minPts..$maxPts)", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.SemiBold, style = MaterialTheme.typography.labelMedium)
                }
                Slider(value = points, onValueChange = { points = it }, valueRange = 2f..100f)
            }

            Button(
                onClick = { onSubmit(typeWire, prompt, maxPts) },
                enabled = prompt.isNotBlank(),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Envoyer la demande")
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AnswerChallengeBottomSheet(
    challenge: TruthDareChallenge,
    onSubmit: (String?, String?) -> Unit,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()
    var responseText by remember { mutableStateOf(challenge.responseText.orEmpty()) }
    var proofImage by remember { mutableStateOf(challenge.proofImage) }

    val photoPicker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) {
            scope.launch {
                proofImage = AndroidMediaUtils.uriToCompressedDataUrl(context, uri)
            }
        }
    }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text("Répondre à la demande", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            Text(challenge.prompt, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)

            OutlinedTextField(
                value = responseText,
                onValueChange = { responseText = it },
                label = { Text("Ta réponse ou ton mot doux") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
            )

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                FilledTonalButton(
                    onClick = {
                        photoPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly))
                    },
                ) {
                    Icon(Icons.Rounded.PhotoCamera, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.size(6.dp))
                    Text(if (proofImage == null) "Ajouter une photo preuve" else "Changer la photo")
                }
                if (proofImage != null) {
                    TextButton(onClick = { proofImage = null }) {
                        Icon(Icons.Rounded.Close, contentDescription = null, modifier = Modifier.size(16.dp))
                        Text("Retirer")
                    }
                }
            }

            if (proofImage != null) {
                Base64PhotoImage(
                    dataUrl = proofImage,
                    contentDescription = "Aperçu preuve",
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(180.dp),
                )
                AndroidMediaUtils.describeCompressedDataUrl(proofImage)?.let { sizeInfo ->
                    Text(
                        "Photo compressée localement · $sizeInfo",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            Button(
                onClick = { onSubmit(responseText.ifBlank { null }, proofImage) },
                enabled = responseText.isNotBlank() || proofImage != null,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Envoyer pour validation")
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun ValidateChallengeBottomSheet(
    challenge: TruthDareChallenge,
    partnerName: String,
    onValidate: (Int) -> Unit,
    onComplement: () -> Unit,
    onRefuse: () -> Unit,
    onDismiss: () -> Unit,
) {
    val minPts = max(1, ceil(challenge.points / 2.0).toInt())
    val maxPts = challenge.points
    var selectedPts by remember { mutableFloatStateOf(maxPts.toFloat()) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text("Valider la réponse de $partnerName", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            Text(challenge.prompt, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)

            if (!challenge.responseText.isNullOrBlank()) {
                Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background)) {
                    Text(challenge.responseText!!, modifier = Modifier.padding(14.dp))
                }
            }
            if (!challenge.proofImage.isNullOrBlank()) {
                Base64PhotoImage(
                    dataUrl = challenge.proofImage,
                    contentDescription = "Preuve photo partenaire",
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(200.dp),
                )
            }

            Column {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text("Points attribués ($minPts à $maxPts)", style = MaterialTheme.typography.labelLarge)
                    Text("${selectedPts.roundToInt()} pts", color = MaterialTheme.colorScheme.primary, fontWeight = FontWeight.Bold)
                }
                if (maxPts > minPts) {
                    Slider(
                        value = selectedPts,
                        onValueChange = { selectedPts = it },
                        valueRange = minPts.toFloat()..maxPts.toFloat(),
                        steps = (maxPts - minPts - 1).coerceAtLeast(0),
                    )
                }
            }

            Button(
                onClick = { onValidate(selectedPts.roundToInt()) },
                modifier = Modifier.fillMaxWidth(),
            ) {
                Icon(Icons.Rounded.CheckCircle, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(6.dp))
                Text("Valider avec ${selectedPts.roundToInt()} points")
            }

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedButton(
                    onClick = onComplement,
                    modifier = Modifier.weight(1f),
                ) {
                    Icon(Icons.Rounded.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.size(4.dp))
                    Text("Complément")
                }
                OutlinedButton(
                    onClick = onRefuse,
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                    modifier = Modifier.weight(1f),
                ) {
                    Text("Refuser (0 pt)")
                }
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}
