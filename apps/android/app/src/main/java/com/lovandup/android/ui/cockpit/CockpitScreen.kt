// @lovandup-feature:cockpit
package com.lovandup.android.ui.cockpit

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Insights
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Slider
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.lovandup.android.AndroidUiState
import com.lovandup.android.AppSessionViewModel
import com.lovandup.android.ui.components.COUPLE_STATUS_OPTIONS
import com.lovandup.android.ui.components.MemberAvatarBadge
import com.lovandup.android.ui.components.SectionEyebrow
import com.lovandup.android.ui.components.StatusPill
import com.lovandup.android.ui.components.coupleStatusLabel
import com.lovandup.android.ui.components.parseHexColor
import com.lovandup.android.util.DateFormatters
import com.lovandup.core.generated.EmotionalColor
import com.lovandup.core.generated.IntentionalNeed
import com.lovandup.core.generated.MoodCheckin
import com.lovandup.core.generated.MoodEntry
import kotlin.math.roundToInt

/**
 * Écran Cockpit complet Android Material 3 :
 * - Pull-to-Refresh natif
 * - Carte Statut du couple interactive (proposition & validation mutuelle à deux)
 * - Résumé temps réel de la météo du partenaire
 * - Graphique 14 jours double courbe (Compose Canvas)
 * - Formulaire Météo 5 axes complet pré-rempli si déjà voté aujourd'hui
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CockpitScreen(
    state: AndroidUiState,
    viewModel: AppSessionViewModel,
) {
    val myId = state.user?.memberId
    val me = state.activeMember
    val partner = state.partnerMember
    val moods = state.snapshot?.moods.orEmpty()
    val today = DateFormatters.todayIso()

    val myTodayMood = moods.lastOrNull { it.memberId == myId && it.date == today }
    val latestPartnerMood = moods.lastOrNull { it.memberId == partner?.id }

    var somatic by remember { mutableFloatStateOf(4f) }
    var cognitive by remember { mutableFloatStateOf(4f) }
    var relational by remember { mutableFloatStateOf(5f) }
    var emotional by remember { mutableStateOf(EmotionalColor.SEREIN) }
    var need by remember { mutableStateOf(IntentionalNeed.SAVOURE) }
    var showStatusSheet by remember { mutableStateOf(false) }

    LaunchedEffect(myTodayMood) {
        myTodayMood?.checkin?.let { c ->
            somatic = c.somatic.toFloat()
            cognitive = c.cognitive.toFloat()
            relational = c.relational.toFloat()
            emotional = c.emotional
            need = c.need
        }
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
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            SectionEyebrow(
                eyebrow = DateFormatters.formatLong(today),
                title = "Bonjour ${me?.name.orEmpty()}",
            )

            // 1. Cartes Statut du couple (interactif) & Météo partenaire
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                val confirmed = state.snapshot?.space?.coupleStatus?.confirmed
                val pending = state.snapshot?.space?.coupleStatus?.pending

                Card(
                    modifier = Modifier
                        .weight(1f)
                        .clickable { showStatusSheet = true },
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = MaterialTheme.shapes.large,
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                "STATUT COUPLE",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary,
                                fontWeight = FontWeight.SemiBold,
                            )
                            Icon(
                                Icons.Rounded.Edit,
                                contentDescription = "Modifier le statut",
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.size(16.dp),
                            )
                        }
                        Text(
                            text = coupleStatusLabel(confirmed?.status, confirmed?.customLabel),
                            style = MaterialTheme.typography.titleMedium,
                            fontWeight = FontWeight.SemiBold,
                        )
                        if (pending != null) {
                            StatusPill(
                                label = "Proposition : ${coupleStatusLabel(pending.status, pending.customLabel)}",
                                containerColor = MaterialTheme.colorScheme.secondary.copy(alpha = 0.16f),
                                contentColor = MaterialTheme.colorScheme.secondary,
                            )
                        } else {
                            Text(
                                text = "Depuis le ${DateFormatters.formatShort(state.snapshot?.space?.startDate)}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }

                Card(
                    modifier = Modifier.weight(1f),
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = MaterialTheme.shapes.large,
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                        Row(
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            MemberAvatarBadge(partner?.emoji, partner?.color, size = 24.dp)
                            Text(
                                text = partner?.name?.uppercase() ?: "PARTENAIRE",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.secondary,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                        if (latestPartnerMood != null) {
                            Text(
                                text = "${latestPartnerMood.relation}/20 · ${latestPartnerMood.tag}",
                                style = MaterialTheme.typography.titleMedium,
                                fontWeight = FontWeight.Bold,
                            )
                            Text(
                                text = "Perso ${latestPartnerMood.personal}/20 · ${DateFormatters.formatDayMonth(latestPartnerMood.date)}",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        } else {
                            Text(
                                text = "Pas encore de météo",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }
            }

            // Bandeau de validation mutuelle si le partenaire propose un nouveau statut
            val pendingStatus = state.snapshot?.space?.coupleStatus?.pending
            if (pendingStatus != null && myId != null && myId !in pendingStatus.approvedBy) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondary.copy(alpha = 0.12f)),
                    shape = MaterialTheme.shapes.large,
                ) {
                    Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            text = "${partner?.name ?: "Ton partenaire"} propose le statut « ${coupleStatusLabel(pendingStatus.status, pendingStatus.customLabel)} »",
                            style = MaterialTheme.typography.titleSmall,
                            fontWeight = FontWeight.SemiBold,
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            Button(onClick = { viewModel.approvePendingCoupleStatus() }) {
                                Text("Confirmer ensemble")
                            }
                            OutlinedButton(onClick = { viewModel.cancelPendingCoupleStatus() }) {
                                Text("Refuser")
                            }
                        }
                    }
                }
            }

            // 2. Courbe 14 jours du couple (Canvas Compose natif)
            if (moods.isNotEmpty()) {
                CoupleMoodCurveCard(
                    moods = moods,
                    meName = me?.name ?: "Moi",
                    meColor = parseHexColor(me?.color, MaterialTheme.colorScheme.primary),
                    partnerName = partner?.name ?: "Partenaire",
                    partnerColor = parseHexColor(partner?.color, MaterialTheme.colorScheme.secondary),
                    myId = myId?.wireValue(),
                    partnerId = partner?.id?.wireValue(),
                )
            }

            // 3. Formulaire Météo 5 axes du jour
            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = MaterialTheme.shapes.large,
            ) {
                Column(
                    modifier = Modifier.padding(18.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Column {
                            Text(
                                "MÉTÉO DU JOUR · 5 AXES",
                                style = MaterialTheme.typography.labelSmall,
                                color = MaterialTheme.colorScheme.primary,
                                fontWeight = FontWeight.SemiBold,
                            )
                            Text(
                                "Comment te sens-tu ?",
                                style = MaterialTheme.typography.titleLarge,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                        if (myTodayMood != null) {
                            StatusPill(
                                label = "Voté (${myTodayMood.personal}/20)",
                                containerColor = MaterialTheme.colorScheme.tertiary.copy(alpha = 0.16f),
                                contentColor = MaterialTheme.colorScheme.tertiary,
                            )
                        }
                    }

                    AxisSlider("1. Énergie corporelle (Somatique)", somatic, listOf("Épuisé", "Très fatigué", "Fatigué", "Correct", "En forme", "Plein d'énergie")) { somatic = it }
                    AxisSlider("2. Bande passante mentale (Cognitif)", cognitive, listOf("Saturé", "Très chargé", "Chargé", "Gérable", "Disponible", "Léger")) { cognitive = it }

                    Text("3. Nuance émotionnelle", style = MaterialTheme.typography.labelLarge)
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        EmotionalColor.entries.forEach { item ->
                            FilterChip(
                                selected = emotional == item,
                                onClick = { emotional = item },
                                label = { Text(item.label) },
                            )
                        }
                    }

                    AxisSlider("4. Connexion à l'autre (Relationnel)", relational, listOf("Distant", "Fragile", "Décalé", "Présent", "Complice", "Fusionnel")) { relational = it }

                    Text("5. Besoin prioritaire", style = MaterialTheme.typography.labelLarge)
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        IntentionalNeed.entries.forEach { item ->
                            FilterChip(
                                selected = need == item,
                                onClick = { need = item },
                                label = { Text(item.label) },
                            )
                        }
                    }

                    Button(
                        onClick = {
                            viewModel.saveTodayMood(
                                MoodCheckin(
                                    somatic = somatic.roundToInt(),
                                    cognitive = cognitive.roundToInt(),
                                    emotional = emotional,
                                    relational = relational.roundToInt(),
                                    need = need,
                                ),
                            )
                        },
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        Text(if (myTodayMood != null) "Mettre à jour ma météo du jour" else "Enregistrer ma météo du jour")
                    }
                }
            }

            Spacer(Modifier.height(12.dp))
        }
    }

    if (showStatusSheet) {
        CoupleStatusBottomSheet(
            currentKey = state.snapshot?.space?.coupleStatus?.confirmed?.status ?: "en_couple",
            onPropose = { key, custom ->
                viewModel.proposeCoupleStatus(key, custom)
                showStatusSheet = false
            },
            onDismiss = { showStatusSheet = false },
        )
    }
}

@Composable
private fun AxisSlider(
    label: String,
    value: Float,
    stepLabels: List<String>,
    onChange: (Float) -> Unit,
) {
    val idx = (value.roundToInt() - 1).coerceIn(0, stepLabels.lastIndex)
    Column {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(label, style = MaterialTheme.typography.labelLarge)
            Text(
                "${value.roundToInt()}/6 · ${stepLabels[idx]}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary,
                fontWeight = FontWeight.SemiBold,
            )
        }
        Slider(value = value, onValueChange = onChange, valueRange = 1f..6f, steps = 4)
    }
}

@Composable
private fun CoupleMoodCurveCard(
    moods: List<MoodEntry>,
    meName: String,
    meColor: Color,
    partnerName: String,
    partnerColor: Color,
    myId: String?,
    partnerId: String?,
) {
    val distinctDates = moods.map { it.date }.distinct().sorted().takeLast(14)
    val mePoints = distinctDates.map { d -> moods.lastOrNull { it.date == d && it.memberId.wireValue() == myId }?.relation }
    val partnerPoints = distinctDates.map { d -> moods.lastOrNull { it.date == d && it.memberId.wireValue() == partnerId }?.relation }
    val gridColor = MaterialTheme.colorScheme.outline.copy(alpha = 0.45f)

    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = MaterialTheme.shapes.large,
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(10.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.Insights, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                    Text("Pouls relationnel (14 j)", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                }
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = Alignment.CenterVertically) {
                    LegendDot(meColor, meName)
                    LegendDot(partnerColor, partnerName)
                }
            }

            Canvas(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(130.dp),
            ) {
                val w = size.width
                val h = size.height
                val padY = 12f
                val usableH = h - padY * 2

                // Lignes repères 5, 10, 15, 20
                listOf(5f, 10f, 15f, 20f).forEach { lvl ->
                    val y = padY + usableH * (1f - lvl / 20f)
                    drawLine(gridColor, Offset(0f, y), Offset(w, y), strokeWidth = 1f)
                }

                fun drawSeries(points: List<Int?>, color: Color) {
                    val stepX = if (points.size <= 1) w else w / (points.size - 1)
                    val path = Path()
                    var started = false
                    points.forEachIndexed { idx, score ->
                        if (score == null) {
                            started = false
                            return@forEachIndexed
                        }
                        val x = idx * stepX
                        val y = padY + usableH * (1f - score.coerceIn(0, 20) / 20f)
                        if (!started) {
                            path.moveTo(x, y)
                            started = true
                        } else {
                            path.lineTo(x, y)
                        }
                        drawCircle(color = color, radius = 5f, center = Offset(x, y))
                    }
                    drawPath(path, color = color, style = Stroke(width = 4.5f, cap = StrokeCap.Round))
                }

                drawSeries(mePoints, meColor)
                drawSeries(partnerPoints, partnerColor)
            }

            if (distinctDates.size >= 2) {
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    Text(DateFormatters.formatDayMonth(distinctDates.first()), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                    Text(DateFormatters.formatDayMonth(distinctDates.last()), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
            }
        }
    }
}

@Composable
private fun LegendDot(color: Color, label: String) {
    Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
        Box(
            modifier = Modifier
                .size(8.dp)
                .clip(CircleShape)
                .background(color),
        )
        Text(label, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CoupleStatusBottomSheet(
    currentKey: String,
    onPropose: (String, String?) -> Unit,
    onDismiss: () -> Unit,
) {
    var selected by remember { mutableStateOf(currentKey) }
    var customLabel by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Icon(Icons.Rounded.Favorite, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                Text("Statut de notre couple", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            }
            Text(
                "Le nouveau statut est proposé à ton partenaire puis validé officiellement à deux.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            COUPLE_STATUS_OPTIONS.forEach { (key, label) ->
                val active = selected == key
                Card(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable { selected = key },
                    colors = CardDefaults.cardColors(
                        containerColor = if (active) MaterialTheme.colorScheme.primary.copy(alpha = 0.12f) else MaterialTheme.colorScheme.surface,
                    ),
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(14.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(label, fontWeight = if (active) FontWeight.SemiBold else FontWeight.Normal)
                        if (active) {
                            Icon(Icons.Rounded.CheckCircle, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }

            OutlinedTextField(
                value = customLabel,
                onValueChange = { customLabel = it },
                label = { Text("Intitulé personnalisé (optionnel)") },
                modifier = Modifier.fillMaxWidth(),
                singleLine = true,
            )

            FilledTonalButton(
                onClick = { onPropose(selected, customLabel.ifBlank { null }) },
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Proposer ce statut")
            }
            Spacer(Modifier.height(16.dp))
        }
    }
}
