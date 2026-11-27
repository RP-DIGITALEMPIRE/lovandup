// @lovandup-feature:moments
package com.lovandup.android.ui.moments

import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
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
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.Delete
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.PhotoCamera
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Timeline
import androidx.compose.material3.AlertDialog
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
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.lovandup.android.AndroidUiState
import com.lovandup.android.AppSessionViewModel
import com.lovandup.android.ui.components.Base64PhotoImage
import com.lovandup.android.ui.components.CUSTOM_CATEGORY_COLORS
import com.lovandup.android.ui.components.EmptyStateCard
import com.lovandup.android.ui.components.LovAndUpDatePickerDialog
import com.lovandup.android.ui.components.NATIVE_EVENT_CATEGORIES
import com.lovandup.android.ui.components.SectionEyebrow
import com.lovandup.android.ui.components.StatusPill
import com.lovandup.android.ui.components.parseHexColor
import com.lovandup.android.util.AndroidMediaUtils
import com.lovandup.android.util.DateFormatters
import com.lovandup.core.generated.CustomEventCategory
import com.lovandup.core.generated.EventLocation
import com.lovandup.core.generated.StoryEvent
import kotlinx.coroutines.launch
import java.time.LocalDate
import java.time.temporal.ChronoUnit

private enum class TimelineHorizon(val label: String, val months: Long, val buckets: Int) {
    M1("1M", 1, 6),
    M6("6M", 6, 6),
    M12("12M", 12, 12),
    Y2("2A", 24, 12),
    Y5("5A", 60, 10),
    Y10("10A", 120, 10),
}

/**
 * Écran Moments complet Android Material 3 (Storyline) :
 * - Graphique temporel multi-échelles (`1M · 6M · 12M · 2A · 5A · 10A`) en Canvas Compose
 * - Recherche + filtres par catégories natives et personnalisées (+ création de catégorie)
 * - Création / Édition / Suppression de souvenirs avec DatePickerDialog, Photo Picker Android et localisation
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun MomentsScreen(
    state: AndroidUiState,
    viewModel: AppSessionViewModel,
    openCreateRequest: Boolean,
    onCreateSheetDismissed: () -> Unit,
) {
    val rawEvents = state.snapshot?.events
    val events = remember(rawEvents) { rawEvents.orEmpty().sortedByDescending { it.date } }
    val customCats = state.snapshot?.customEventCategories.orEmpty()

    var selectedCategory by remember { mutableStateOf<String?>(null) }
    var searchQuery by remember { mutableStateOf("") }
    var selectedHorizon by remember { mutableStateOf(TimelineHorizon.M12) }

    var detailEvent by remember { mutableStateOf<StoryEvent?>(null) }
    var editingEvent by remember { mutableStateOf<StoryEvent?>(null) }
    var deletingEvent by remember { mutableStateOf<StoryEvent?>(null) }
    var showNewCategoryDialog by remember { mutableStateOf(false) }

    fun colorForCategory(cat: String): Color {
        NATIVE_EVENT_CATEGORIES.firstOrNull { it.first.equals(cat, ignoreCase = true) }?.let {
            return Color(it.second)
        }
        customCats.firstOrNull { it.name.equals(cat, ignoreCase = true) }?.let {
            return parseHexColor(it.color)
        }
        return Color(0xFF2A5648)
    }

    val filtered = remember(events, selectedCategory, searchQuery) {
        val q = searchQuery.trim().lowercase()
        events.filter { ev ->
            val matchesCat = selectedCategory == null || ev.category.equals(selectedCategory, ignoreCase = true)
            val matchesSearch = q.isBlank() ||
                ev.title.lowercase().contains(q) ||
                ev.description.lowercase().contains(q) ||
                (ev.location?.city?.lowercase()?.contains(q) == true) ||
                (ev.location?.place?.lowercase()?.contains(q) == true)
            matchesCat && matchesSearch
        }
    }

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
            item(key = "moments_header") {
                SectionEyebrow(
                    eyebrow = "Storyline · ${events.size} souvenirs",
                    title = "Moments",
                )
            }

            // 1. Graphique temporel multi-échelles (1M · 6M · 12M · 2A · 5A · 10A)
            item(key = "moments_chart") {
                MomentsTimelineChartCard(
                    events = filtered,
                    horizon = selectedHorizon,
                    onSelectHorizon = { selectedHorizon = it },
                )
            }

            // 2. Recherche & filtres catégories (natives + personnalisées)
            item(key = "moments_search") {
                OutlinedTextField(
                    value = searchQuery,
                    onValueChange = { searchQuery = it },
                    leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                    label = { Text("Rechercher un souvenir, un lieu...") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
            }

            item(key = "moments_categories") {
                Row(
                    modifier = Modifier.horizontalScroll(rememberScrollState()),
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    FilterChip(
                        selected = selectedCategory == null,
                        onClick = { selectedCategory = null },
                        label = { Text("Tous (${events.size})") },
                    )
                    NATIVE_EVENT_CATEGORIES.forEach { (name, _) ->
                        FilterChip(
                            selected = selectedCategory == name,
                            onClick = { selectedCategory = if (selectedCategory == name) null else name },
                            label = { Text(name) },
                        )
                    }
                    customCats.forEach { cat ->
                        FilterChip(
                            selected = selectedCategory == cat.name,
                            onClick = { selectedCategory = if (selectedCategory == cat.name) null else cat.name },
                            label = { Text(cat.name) },
                        )
                    }
                    FilterChip(
                        selected = false,
                        onClick = { showNewCategoryDialog = true },
                        leadingIcon = { Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp)) },
                        label = { Text("Catégorie") },
                    )
                }
            }

            // 3. Fil chronologique virtualisé des souvenirs (clé stable = ev.id)
            if (filtered.isEmpty()) {
                item(key = "moments_empty") {
                    EmptyStateCard(
                        icon = Icons.Rounded.CalendarMonth,
                        title = "Aucun souvenir trouvé",
                        subtitle = "Ajuste tes filtres ou ajoute un nouveau moment marquant avec le bouton « Souvenir ».",
                    )
                }
            } else {
                items(items = filtered, key = { it.id }) { ev ->
                    val catColor = colorForCategory(ev.category)
                    Card(
                        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                        shape = MaterialTheme.shapes.large,
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { detailEvent = ev },
                    ) {
                        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.SpaceBetween,
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                StatusPill(
                                    label = ev.category,
                                    containerColor = catColor.copy(alpha = 0.15f),
                                    contentColor = catColor,
                                )
                                Text(
                                    DateFormatters.formatShort(ev.date),
                                    style = MaterialTheme.typography.labelSmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            Text(ev.title, style = MaterialTheme.typography.titleMedium, fontWeight = FontWeight.SemiBold)
                            if (ev.description.isNotBlank()) {
                                Text(
                                    ev.description,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 3,
                                )
                            }
                            formatLocationLabel(ev.location)?.let { loc ->
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp), verticalAlignment = Alignment.CenterVertically) {
                                    Icon(Icons.Rounded.LocationOn, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(14.dp))
                                    Text(loc, style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.primary)
                                }
                            }
                            if (!ev.image.isNullOrBlank()) {
                                Base64PhotoImage(
                                    dataUrl = ev.image,
                                    contentDescription = ev.title,
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(160.dp),
                                )
                            }
                        }
                    }
                }
            }
        }
    }

    // Détail d'un souvenir
    detailEvent?.let { ev ->
        ModalBottomSheet(onDismissRequest = { detailEvent = null }) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .verticalScroll(rememberScrollState())
                    .padding(horizontal = 20.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                val catColor = colorForCategory(ev.category)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                    StatusPill(ev.category, catColor.copy(alpha = 0.15f), catColor)
                    Text(DateFormatters.formatLong(ev.date), style = MaterialTheme.typography.labelMedium, color = MaterialTheme.colorScheme.onSurfaceVariant)
                }
                Text(ev.title, style = MaterialTheme.typography.headlineSmall, fontWeight = FontWeight.SemiBold)
                formatLocationLabel(ev.location)?.let { loc ->
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                        Icon(Icons.Rounded.LocationOn, contentDescription = null, tint = MaterialTheme.colorScheme.primary, modifier = Modifier.size(18.dp))
                        Text(loc, style = MaterialTheme.typography.bodyMedium, color = MaterialTheme.colorScheme.primary)
                    }
                }
                if (!ev.image.isNullOrBlank()) {
                    Base64PhotoImage(
                        dataUrl = ev.image,
                        contentDescription = ev.title,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(220.dp),
                    )
                }
                Text(ev.description, style = MaterialTheme.typography.bodyMedium)
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    FilledTonalButton(
                        onClick = {
                            editingEvent = ev
                            detailEvent = null
                        },
                        modifier = Modifier.weight(1f),
                    ) {
                        Icon(Icons.Rounded.Edit, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Modifier")
                    }
                    OutlinedButton(
                        onClick = {
                            deletingEvent = ev
                            detailEvent = null
                        },
                        modifier = Modifier.weight(1f),
                    ) {
                        Icon(Icons.Rounded.Delete, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(Modifier.size(6.dp))
                        Text("Supprimer")
                    }
                }
                Spacer(Modifier.height(16.dp))
            }
        }
    }

    // Confirmation suppression Material 3
    deletingEvent?.let { ev ->
        AlertDialog(
            onDismissRequest = { deletingEvent = null },
            title = { Text("Supprimer ce souvenir ?") },
            text = { Text("« ${ev.title} » sera retiré de votre Storyline sur tous vos appareils.") },
            confirmButton = {
                TextButton(onClick = {
                    viewModel.deleteEvent(ev.id)
                    deletingEvent = null
                }) {
                    Text("Supprimer", color = MaterialTheme.colorScheme.error)
                }
            },
            dismissButton = {
                TextButton(onClick = { deletingEvent = null }) { Text("Annuler") }
            },
        )
    }

    // Création / Édition d'un souvenir
    if (openCreateRequest || editingEvent != null) {
        EventEditorBottomSheet(
            initial = editingEvent,
            customCategories = customCats,
            onSave = { title, date, cat, desc, image, location ->
                val cur = editingEvent
                if (cur != null) {
                    viewModel.updateEvent(cur.id, title, date, cat, desc, image, location)
                } else {
                    viewModel.createEvent(title, date, cat, desc, image, location)
                }
                editingEvent = null
                onCreateSheetDismissed()
            },
            onDismiss = {
                editingEvent = null
                onCreateSheetDismissed()
            },
        )
    }

    if (showNewCategoryDialog) {
        NewCategoryDialog(
            onCreate = { name, color ->
                viewModel.createCustomCategory(name, color)
                showNewCategoryDialog = false
            },
            onDismiss = { showNewCategoryDialog = false },
        )
    }
}

@Composable
private fun MomentsTimelineChartCard(
    events: List<StoryEvent>,
    horizon: TimelineHorizon,
    onSelectHorizon: (TimelineHorizon) -> Unit,
) {
    val today = LocalDate.now()
    val start = today.minusMonths(horizon.months)
    val totalDays = ChronoUnit.DAYS.between(start, today).coerceAtLeast(1)

    val counts = IntArray(horizon.buckets)
    var inWindowCount = 0
    events.forEach { ev ->
        val parsed = runCatching { LocalDate.parse(ev.date.take(10)) }.getOrNull() ?: return@forEach
        if (!parsed.isBefore(start) && !parsed.isAfter(today)) {
            val offset = ChronoUnit.DAYS.between(start, parsed).coerceIn(0, totalDays)
            val idx = ((offset.toDouble() / totalDays.toDouble()) * (horizon.buckets - 1)).toInt().coerceIn(0, horizon.buckets - 1)
            counts[idx] += 1
            inWindowCount += 1
        }
    }
    val maxBucket = (counts.maxOrNull() ?: 1).coerceAtLeast(1)
    val primary = MaterialTheme.colorScheme.primary
    val track = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.55f)

    Card(
        colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
        shape = MaterialTheme.shapes.large,
    ) {
        Column(modifier = Modifier.padding(16.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalAlignment = Alignment.CenterVertically) {
                    Icon(Icons.Rounded.Timeline, contentDescription = null, tint = primary, modifier = Modifier.size(18.dp))
                    Text("Frise temporelle", style = MaterialTheme.typography.titleSmall, fontWeight = FontWeight.SemiBold)
                }
                Text(
                    "$inWindowCount sur ${horizon.label}",
                    style = MaterialTheme.typography.labelMedium,
                    color = primary,
                    fontWeight = FontWeight.SemiBold,
                )
            }

            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                TimelineHorizon.entries.forEachIndexed { idx, h ->
                    SegmentedButton(
                        selected = horizon == h,
                        onClick = { onSelectHorizon(h) },
                        shape = SegmentedButtonDefaults.itemShape(idx, TimelineHorizon.entries.size),
                    ) {
                        Text(h.label, maxLines = 1, style = MaterialTheme.typography.labelSmall)
                    }
                }
            }

            Canvas(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(92.dp),
            ) {
                val gap = 10f
                val barW = ((size.width - gap * (horizon.buckets - 1)) / horizon.buckets).coerceAtLeast(8f)
                counts.forEachIndexed { idx, count ->
                    val x = idx * (barW + gap)
                    drawRoundRect(
                        color = track,
                        topLeft = Offset(x, 0f),
                        size = Size(barW, size.height),
                        cornerRadius = CornerRadius(10f, 10f),
                    )
                    if (count > 0) {
                        val barH = (size.height * (count.toFloat() / maxBucket.toFloat())).coerceAtLeast(16f)
                        drawRoundRect(
                            color = primary,
                            topLeft = Offset(x, size.height - barH),
                            size = Size(barW, barH),
                            cornerRadius = CornerRadius(10f, 10f),
                        )
                    }
                }
            }

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                Text(DateFormatters.formatShort(start.toString()), style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
                Text("Aujourd'hui", style = MaterialTheme.typography.labelSmall, color = MaterialTheme.colorScheme.onSurfaceVariant)
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class, ExperimentalLayoutApi::class)
@Composable
private fun EventEditorBottomSheet(
    initial: StoryEvent?,
    customCategories: List<CustomEventCategory>,
    onSave: (String, String, String, String, String?, EventLocation?) -> Unit,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var title by remember(initial) { mutableStateOf(initial?.title.orEmpty()) }
    var date by remember(initial) { mutableStateOf(initial?.date ?: DateFormatters.todayIso()) }
    var category by remember(initial) { mutableStateOf(initial?.category ?: "Petit bonheur") }
    var description by remember(initial) { mutableStateOf(initial?.description.orEmpty()) }
    var image by remember(initial) { mutableStateOf(initial?.image) }
    var place by remember(initial) { mutableStateOf(initial?.location?.place.orEmpty()) }
    var city by remember(initial) { mutableStateOf(initial?.location?.city.orEmpty()) }
    var country by remember(initial) { mutableStateOf(initial?.location?.country.orEmpty()) }
    var showDatePicker by remember { mutableStateOf(false) }

    val photoPicker = rememberLauncherForActivityResult(ActivityResultContracts.PickVisualMedia()) { uri ->
        if (uri != null) {
            scope.launch { image = AndroidMediaUtils.uriToCompressedDataUrl(context, uri) }
        }
    }

    val allCategories = NATIVE_EVENT_CATEGORIES.map { it.first } + customCategories.map { it.name }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(
                if (initial == null) "Nouveau souvenir" else "Modifier le souvenir",
                style = MaterialTheme.typography.titleLarge,
                fontWeight = FontWeight.SemiBold,
            )

            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Titre du moment") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedButton(onClick = { showDatePicker = true }, modifier = Modifier.fillMaxWidth()) {
                Icon(Icons.Rounded.CalendarMonth, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.size(8.dp))
                Text("Date : ${DateFormatters.formatLong(date)}")
            }

            Text("Catégorie", style = MaterialTheme.typography.labelLarge)
            FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                allCategories.distinct().forEach { cat ->
                    FilterChip(
                        selected = category == cat,
                        onClick = { category = cat },
                        label = { Text(cat) },
                    )
                }
            }

            OutlinedTextField(
                value = description,
                onValueChange = { description = it },
                label = { Text("Ce que vous voulez retenir") },
                minLines = 3,
                modifier = Modifier.fillMaxWidth(),
            )

            Text("Lieu (optionnel)", style = MaterialTheme.typography.labelLarge)
            OutlinedTextField(value = place, onValueChange = { place = it }, label = { Text("Lieu précis (restaurant, plage, hôtel...)") }, singleLine = true, modifier = Modifier.fillMaxWidth())
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                OutlinedTextField(value = city, onValueChange = { city = it }, label = { Text("Ville") }, singleLine = true, modifier = Modifier.weight(1f))
                OutlinedTextField(value = country, onValueChange = { country = it }, label = { Text("Pays") }, singleLine = true, modifier = Modifier.weight(1f))
            }

            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                FilledTonalButton(
                    onClick = { photoPicker.launch(PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)) },
                ) {
                    Icon(Icons.Rounded.PhotoCamera, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.size(6.dp))
                    Text(if (image == null) "Ajouter une photo" else "Changer la photo")
                }
                if (image != null) {
                    TextButton(onClick = { image = null }) {
                        Icon(Icons.Rounded.Close, contentDescription = null, modifier = Modifier.size(16.dp))
                        Text("Retirer")
                    }
                }
            }

            if (image != null) {
                Base64PhotoImage(
                    dataUrl = image,
                    contentDescription = "Aperçu souvenir",
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(170.dp),
                )
                AndroidMediaUtils.describeCompressedDataUrl(image)?.let { sizeInfo ->
                    Text(
                        "Photo compressée localement · $sizeInfo",
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            Button(
                onClick = {
                    val loc = if (place.isNotBlank() || city.isNotBlank() || country.isNotBlank()) {
                        EventLocation(
                            place = place.ifBlank { null },
                            city = city.ifBlank { null },
                            country = country.ifBlank { null },
                        )
                    } else {
                        null
                    }
                    onSave(title, date, category, description, image, loc)
                },
                enabled = title.isNotBlank(),
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text(if (initial == null) "Enregistrer ce souvenir" else "Sauvegarder les modifications")
            }
            Spacer(Modifier.height(16.dp))
        }
    }

    if (showDatePicker) {
        LovAndUpDatePickerDialog(
            initialIsoDate = date,
            onConfirm = {
                date = it
                showDatePicker = false
            },
            onDismiss = { showDatePicker = false },
        )
    }
}

@Composable
private fun NewCategoryDialog(
    onCreate: (String, String) -> Unit,
    onDismiss: () -> Unit,
) {
    var name by remember { mutableStateOf("") }
    var selectedColor by remember { mutableStateOf(CUSTOM_CATEGORY_COLORS.first()) }

    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text("Nouvelle catégorie de souvenirs") },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                OutlinedTextField(
                    value = name,
                    onValueChange = { name = it },
                    label = { Text("Nom (ex. Concerts, Week-ends...)") },
                    singleLine = true,
                    modifier = Modifier.fillMaxWidth(),
                )
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    CUSTOM_CATEGORY_COLORS.forEach { hex ->
                        val active = selectedColor == hex
                        Box(
                            modifier = Modifier
                                .size(if (active) 30.dp else 24.dp)
                                .clip(CircleShape)
                                .background(parseHexColor(hex))
                                .clickable { selectedColor = hex },
                        )
                    }
                }
            }
        },
        confirmButton = {
            TextButton(
                onClick = { onCreate(name, selectedColor) },
                enabled = name.isNotBlank(),
            ) {
                Text("Créer")
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) { Text("Annuler") }
        },
    )
}

private fun formatLocationLabel(loc: EventLocation?): String? {
    if (loc == null) return null
    val parts = listOfNotNull(
        loc.place?.takeIf { it.isNotBlank() },
        loc.city?.takeIf { it.isNotBlank() },
        loc.country?.takeIf { it.isNotBlank() },
    )
    return parts.takeIf { it.isNotEmpty() }?.joinToString(" · ")
}
