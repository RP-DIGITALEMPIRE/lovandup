// @lovandup-feature:offrir
package com.lovandup.android.ui.offrir

import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CardGiftcard
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.LocalFireDepartment
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Shuffle
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.lovandup.android.AndroidUiState
import com.lovandup.android.AppSessionViewModel
import com.lovandup.android.ui.components.EmptyStateCard
import com.lovandup.android.ui.components.LovAndUpDatePickerDialog
import com.lovandup.android.ui.components.SectionEyebrow
import com.lovandup.android.ui.components.StatusPill
import com.lovandup.android.util.DateFormatters
import com.lovandup.core.generated.CouponCategory
import com.lovandup.core.generated.CouponTemplate
import com.lovandup.core.generated.OfferedCoupon
import com.lovandup.core.generated.OfferedCouponStatus

/**
 * Écran Offrir complet Android Material 3 (1 500 coupons) :
 * - 500 Coupons Mignons · 500 Coupons Sortie · 500 Coupons Coquins (1 à 4 HOT)
 * - Tirage aléatoire instantané + recherche + catalogue complet servi par `@lovandup/api`
 * - Sélecteur de date natif Material 3 (`DatePickerDialog`) pour proposer ou changer la date
 * - Cinématique complète : Offrir -> Accepter / Changer date / Refuser -> Marquer utilisé + Historique filtré
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun OffrirScreen(
    state: AndroidUiState,
    viewModel: AppSessionViewModel,
    triggerRandomDraw: Boolean,
    onRandomDrawHandled: () -> Unit,
) {
    val myId = state.user?.memberId
    val me = state.activeMember
    val partner = state.partnerMember
    val allOffered = state.snapshot?.offeredCoupons.orEmpty()

    var subTab by remember { mutableIntStateOf(0) } // 0 = Générer & Offrir · 1 = Historique
    var selectedCategory by remember { mutableStateOf(CouponCategory.MIGNON) }
    var selectedHot by remember { mutableStateOf<Int?>(null) }
    var searchQuery by remember { mutableStateOf("") }
    var historyFilter by remember { mutableStateOf<OfferedCouponStatus?>(null) }

    var offeringTemplate by remember { mutableStateOf<CouponTemplate?>(null) }
    var changingDateCoupon by remember { mutableStateOf<OfferedCoupon?>(null) }

    LaunchedEffect(selectedCategory, selectedHot, searchQuery) {
        viewModel.loadCouponCatalog(selectedCategory, selectedHot, searchQuery)
    }

    LaunchedEffect(triggerRandomDraw) {
        if (triggerRandomDraw) {
            subTab = 0
            viewModel.drawRandomCoupon(selectedCategory, selectedHot)
            onRandomDrawHandled()
        }
    }

    val incomingPending = allOffered.filter { it.toId == myId && it.status == OfferedCouponStatus.PENDING }

    PullToRefreshBox(
        isRefreshing = state.isRefreshing,
        onRefresh = { viewModel.refreshSnapshot(showIndicator = true) },
        modifier = Modifier.fillMaxSize(),
    ) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(start = 16.dp, top = 12.dp, end = 16.dp, bottom = 96.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            item(key = "offrir_header") {
                SectionEyebrow(
                    eyebrow = "1 500 coupons complices",
                    title = "Offrir",
                )
            }

            // Bandeau prioritaire : coupons reçus en attente de ma réponse
            if (incomingPending.isNotEmpty()) {
                item(key = "offrir_pending_label") {
                    Text(
                        text = "À VALIDER (${incomingPending.size})",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.secondary,
                        fontWeight = FontWeight.Bold,
                    )
                }
                items(items = incomingPending, key = { "pending_${it.id}" }) { coupon ->
                    IncomingCouponCard(
                        coupon = coupon,
                        senderName = partner?.name ?: "Ton partenaire",
                        onAccept = { viewModel.respondCoupon(coupon.id, "accept") },
                        onChangeDate = { changingDateCoupon = coupon },
                        onRefuse = { viewModel.respondCoupon(coupon.id, "refuse") },
                    )
                }
            }

            item(key = "offrir_subtabs") {
                SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                    listOf("Générer & Offrir", "Historique (${allOffered.size})").forEachIndexed { idx, label ->
                        SegmentedButton(
                            selected = subTab == idx,
                            onClick = { subTab = idx },
                            shape = SegmentedButtonDefaults.itemShape(idx, 2),
                        ) {
                            Text(label)
                        }
                    }
                }
            }

            if (subTab == 0) {
                // Catégories : Mignon / Sortie / Coquin
                item(key = "offrir_categories") {
                    SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                        val cats = listOf(
                            CouponCategory.MIGNON to "Mignons",
                            CouponCategory.SORTIE to "Sortie",
                            CouponCategory.COQUIN to "Coquins",
                        )
                        cats.forEachIndexed { idx, (cat, label) ->
                            SegmentedButton(
                                selected = selectedCategory == cat,
                                onClick = {
                                    selectedCategory = cat
                                    if (cat != CouponCategory.COQUIN) selectedHot = null
                                },
                                shape = SegmentedButtonDefaults.itemShape(idx, cats.size),
                            ) {
                                Text(label)
                            }
                        }
                    }
                }

                // Niveau 1 à 4 HOT pour les coupons coquins
                if (selectedCategory == CouponCategory.COQUIN) {
                    item(key = "offrir_hot_levels") {
                        Row(
                            modifier = Modifier.horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            FilterChip(
                                selected = selectedHot == null,
                                onClick = { selectedHot = null },
                                label = { Text("Tous (1-4 HOT)") },
                            )
                            (1..4).forEach { lvl ->
                                FilterChip(
                                    selected = selectedHot == lvl,
                                    onClick = { selectedHot = lvl },
                                    leadingIcon = {
                                        Icon(Icons.Rounded.LocalFireDepartment, contentDescription = null, modifier = Modifier.size(16.dp))
                                    },
                                    label = { Text("$lvl HOT") },
                                )
                            }
                        }
                    }
                }

                // Carte Tirage aléatoire
                item(key = "offrir_random_card") {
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
                                Column(modifier = Modifier.weight(1f)) {
                                    Text("TIRAGE SURPRISE", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                    Text(
                                        "${state.couponCatalogTotal} coupons disponibles",
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                                FilledTonalButton(onClick = { viewModel.drawRandomCoupon(selectedCategory, selectedHot) }) {
                                    Icon(Icons.Rounded.Shuffle, contentDescription = null, modifier = Modifier.size(16.dp))
                                    Spacer(Modifier.size(6.dp))
                                    Text("Tirer au sort")
                                }
                            }

                            state.drawnCoupon?.let { drawn ->
                                Card(
                                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.08f)),
                                    shape = MaterialTheme.shapes.medium,
                                ) {
                                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                            Text(drawn.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                                            StatusPill(
                                                label = "${drawn.points} pts" + (drawn.hotLevel?.let { " · $it HOT" } ?: ""),
                                                containerColor = MaterialTheme.colorScheme.primary,
                                                contentColor = MaterialTheme.colorScheme.onPrimary,
                                            )
                                        }
                                        Text(drawn.description, style = MaterialTheme.typography.bodyMedium)
                                        Button(
                                            onClick = { offeringTemplate = drawn },
                                            modifier = Modifier.fillMaxWidth(),
                                        ) {
                                            Text("Offrir ce coupon à ${partner?.name ?: "mon partenaire"}")
                                        }
                                    }
                                }
                            }
                        }
                    }
                }

                // Recherche & liste virtualisée du catalogue
                item(key = "offrir_search") {
                    OutlinedTextField(
                        value = searchQuery,
                        onValueChange = { searchQuery = it },
                        leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                        label = { Text("Rechercher un coupon...") },
                        singleLine = true,
                        modifier = Modifier.fillMaxWidth(),
                    )
                }

                if (state.isLoadingCatalog) {
                    item(key = "offrir_loading") {
                        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.Center) {
                            CircularProgressIndicator()
                        }
                    }
                } else {
                    items(items = state.couponCatalogItems, key = { "tpl_${it.id}" }) { tpl ->
                        Card(
                            colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                            modifier = Modifier
                                .fillMaxWidth()
                                .clickable { offeringTemplate = tpl },
                        ) {
                            Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(tpl.title, style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold, modifier = Modifier.weight(1f))
                                    StatusPill(
                                        label = "${tpl.points} pts" + (tpl.hotLevel?.let { " · $it HOT" } ?: ""),
                                        containerColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.14f),
                                        contentColor = MaterialTheme.colorScheme.primary,
                                    )
                                }
                                Text(tpl.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                            }
                        }
                    }
                }
            } else {
                // Onglet Historique filtrable & virtualisé
                item(key = "offrir_history_filters") {
                    Row(
                        modifier = Modifier.horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        FilterChip(selected = historyFilter == null, onClick = { historyFilter = null }, label = { Text("Tous") })
                        FilterChip(selected = historyFilter == OfferedCouponStatus.PENDING, onClick = { historyFilter = OfferedCouponStatus.PENDING }, label = { Text("En attente") })
                        FilterChip(selected = historyFilter == OfferedCouponStatus.ACCEPTED, onClick = { historyFilter = OfferedCouponStatus.ACCEPTED }, label = { Text("Acceptés") })
                        FilterChip(selected = historyFilter == OfferedCouponStatus.USED, onClick = { historyFilter = OfferedCouponStatus.USED }, label = { Text("Utilisés") })
                        FilterChip(selected = historyFilter == OfferedCouponStatus.REFUSED, onClick = { historyFilter = OfferedCouponStatus.REFUSED }, label = { Text("Refusés") })
                    }
                }

                val filtered = allOffered.filter { historyFilter == null || it.status == historyFilter }
                if (filtered.isEmpty()) {
                    item(key = "offrir_history_empty") {
                        EmptyStateCard(
                            icon = Icons.Rounded.CardGiftcard,
                            title = "Aucun coupon dans cette catégorie",
                            subtitle = "Tire au sort ou choisis un coupon dans le catalogue pour l'offrir à ${partner?.name ?: "ton partenaire"}.",
                        )
                    }
                } else {
                    items(items = filtered, key = { "hist_${it.id}" }) { c ->
                        OfferedCouponHistoryCard(
                            coupon = c,
                            isMineSender = c.fromId == myId,
                            meName = me?.name ?: "Moi",
                            partnerName = partner?.name ?: "Partenaire",
                            onMarkUsed = { viewModel.markCouponUsed(c.id) },
                            onDelete = { viewModel.deleteCoupon(c.id) },
                        )
                    }
                }
            }
        }
    }

    offeringTemplate?.let { tpl ->
        OfferCouponBottomSheet(
            template = tpl,
            partnerName = partner?.name ?: "ton partenaire",
            onConfirm = { dateIso, note ->
                viewModel.offerCoupon(tpl.id, dateIso, note)
                offeringTemplate = null
            },
            onDismiss = { offeringTemplate = null },
        )
    }

    changingDateCoupon?.let { coupon ->
        LovAndUpDatePickerDialog(
            initialIsoDate = coupon.proposedDate,
            onConfirm = { newIso ->
                viewModel.respondCoupon(coupon.id, "accept_new_date", newIso)
                changingDateCoupon = null
            },
            onDismiss = { changingDateCoupon = null },
        )
    }
}

@Composable
private fun IncomingCouponCard(
    coupon: OfferedCoupon,
    senderName: String,
    onAccept: () -> Unit,
    onChangeDate: () -> Unit,
    onRefuse: () -> Unit,
) {
    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.secondary.copy(alpha = 0.12f)),
        shape = MaterialTheme.shapes.large,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text("Offert par $senderName", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.secondary, fontWeight = FontWeight.Bold)
                StatusPill(
                    label = "${coupon.points} pts" + (coupon.hotLevel?.let { " · $it HOT" } ?: ""),
                    containerColor = MaterialTheme.colorScheme.secondary,
                    contentColor = MaterialTheme.colorScheme.onPrimary,
                )
            }
            Text(coupon.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Text(coupon.description, style = MaterialTheme.typography.bodyMedium)
            Text(
                "Date proposée : ${DateFormatters.formatLong(coupon.proposedDate)}",
                style = MaterialTheme.typography.labelMedium,
                color = MaterialTheme.colorScheme.primary,
            )
            coupon.note?.takeIf { it.isNotBlank() }?.let { note ->
                Text("Note : « $note »", style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                Button(onClick = onAccept, modifier = Modifier.weight(1f)) {
                    Text("Accepter")
                }
                OutlinedButton(onClick = onChangeDate, modifier = Modifier.weight(1f)) {
                    Text("Changer date")
                }
            }
            OutlinedButton(
                onClick = onRefuse,
                colors = ButtonDefaults.outlinedButtonColors(contentColor = MaterialTheme.colorScheme.error),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Refuser ce coupon")
            }
        }
    }
}

@Composable
private fun OfferedCouponHistoryCard(
    coupon: OfferedCoupon,
    isMineSender: Boolean,
    meName: String,
    partnerName: String,
    onMarkUsed: () -> Unit,
    onDelete: () -> Unit,
) {
    val (label, color) = when (coupon.status) {
        OfferedCouponStatus.PENDING -> "En attente" to MaterialTheme.colorScheme.secondary
        OfferedCouponStatus.ACCEPTED -> "Accepté" to MaterialTheme.colorScheme.primary
        OfferedCouponStatus.USED -> "Utilisé" to MaterialTheme.colorScheme.tertiary
        OfferedCouponStatus.REFUSED -> "Refusé" to MaterialTheme.colorScheme.error
    }
    val activeDate = coupon.acceptedDate ?: coupon.proposedDate

    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = MaterialTheme.shapes.large,
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                StatusPill(label = label, containerColor = color.copy(alpha = 0.14f), contentColor = color)
                StatusPill(
                    label = "${coupon.points} pts" + (coupon.hotLevel?.let { " · $it HOT" } ?: ""),
                    containerColor = MaterialTheme.colorScheme.surfaceVariant,
                    contentColor = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Text(coupon.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
            Text(coupon.description, style = MaterialTheme.typography.bodySmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            Text(
                text = (if (isMineSender) "$meName -> $partnerName" else "$partnerName -> $meName") +
                    " · Prévu le ${DateFormatters.formatShort(activeDate)}" +
                    if (coupon.dateChangedByPartner == true) " (date ajustée)" else "",
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.primary,
            )
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween, verticalAlignment = Alignment.CenterVertically) {
                if (coupon.status == OfferedCouponStatus.ACCEPTED) {
                    FilledTonalButton(onClick = onMarkUsed) {
                        Icon(Icons.Rounded.CheckCircle, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Marquer utilisé")
                    }
                } else {
                    Spacer(Modifier.size(1.dp))
                }
                if (isMineSender && coupon.status == OfferedCouponStatus.PENDING) {
                    IconButton(onClick = onDelete) {
                        Icon(Icons.Rounded.Delete, contentDescription = "Supprimer", tint = MaterialTheme.colorScheme.onSurfaceVariant)
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun OfferCouponBottomSheet(
    template: CouponTemplate,
    partnerName: String,
    onConfirm: (String, String?) -> Unit,
    onDismiss: () -> Unit,
) {
    var proposedDate by remember { mutableStateOf(DateFormatters.plusDaysIso(2)) }
    var note by remember { mutableStateOf("") }
    var showDatePicker by remember { mutableStateOf(false) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 20.dp, vertical = 12.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text("Offrir à $partnerName", style = MaterialTheme.typography.titleLarge, fontWeight = FontWeight.SemiBold)
            Card(colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.background)) {
                Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(template.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                    Text(template.description, style = MaterialTheme.typography.bodyMedium)
                    Text("${template.points} points", style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.primary)
                }
            }

            OutlinedButton(
                onClick = { showDatePicker = true },
                modifier = Modifier.fillMaxWidth(),
            ) {
                Icon(Icons.Rounded.CalendarMonth, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(8.dp))
                Text("Date d'activation : ${DateFormatters.formatLong(proposedDate)}")
            }

            OutlinedTextField(
                value = note,
                onValueChange = { note = it },
                label = { Text("Petit mot complice (optionnel)") },
                modifier = Modifier.fillMaxWidth(),
                maxLines = 3,
            )

            Button(
                onClick = { onConfirm(proposedDate, note.ifBlank { null }) },
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Envoyer le coupon")
            }
            Spacer(Modifier.height(16.dp))
        }
    }

    if (showDatePicker) {
        LovAndUpDatePickerDialog(
            initialIsoDate = proposedDate,
            onConfirm = {
                proposedDate = it
                showDatePicker = false
            },
            onDismiss = { showDatePicker = false },
        )
    }
}
