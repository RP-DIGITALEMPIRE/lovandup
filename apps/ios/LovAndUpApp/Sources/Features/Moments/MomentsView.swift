// @lovandup-feature:moments
import SwiftUI
import PhotosUI
import LovAndUpCore

private enum IOSTimelineHorizon: String, CaseIterable, Identifiable {
    case m1 = "1M"
    case m6 = "6M"
    case m12 = "12M"
    case y2 = "2A"
    case y5 = "5A"
    case y10 = "10A"

    var id: String { rawValue }
    var months: Int {
        switch self {
        case .m1: return 1
        case .m6: return 6
        case .m12: return 12
        case .y2: return 24
        case .y5: return 60
        case .y10: return 120
        }
    }
    var buckets: Int {
        switch self {
        case .m1, .m6: return 6
        case .m12, .y2: return 12
        case .y5, .y10: return 10
        }
    }
}

/// Écran Moments complet iOS Liquid Glass (Storyline) :
/// - Graphique temporel multi-échelles (`1M · 6M · 12M · 2A · 5A · 10A`) en SwiftUI Canvas
/// - Recherche + filtres catégories natives et personnalisées (+ création)
/// - Navigation push iOS native (`NavigationLink` -> `MomentDetailView` avec swipe-back bord gauche)
/// - Création / Édition avec `DatePicker`, `PhotosPicker` et localisation structurée
struct MomentsView: View {
    @Bindable var session: AppSessionViewModel
    @Binding var showCreateSheet: Bool
    @Environment(\.screenMetrics) private var metrics

    @State private var selectedCategory: String? = nil
    @State private var searchText = ""
    @State private var horizon: IOSTimelineHorizon = .m12
    @State private var editingEvent: StoryEvent?
    @State private var showNewCategorySheet = false

    var body: some View {
        let tokens = session.tokens
        let events = (session.snapshot?.events ?? []).sorted { $0.date > $1.date }
        let customCats = session.snapshot?.customEventCategories ?? []

        let filtered = events.filter { ev in
            let catOk = selectedCategory == nil || ev.category.caseInsensitiveCompare(selectedCategory ?? "") == .orderedSame
            let q = searchText.trimmingCharacters(in: .whitespacesAndNewlines).lowercased()
            let searchOk = q.isEmpty ||
                ev.title.lowercased().contains(q) ||
                ev.description.lowercased().contains(q) ||
                (ev.location?.city?.lowercased().contains(q) ?? false) ||
                (ev.location?.place?.lowercased().contains(q) ?? false)
            return catOk && searchOk
        }

        AdaptiveScrollContainer(spacing: 14) {
            SectionEyebrowHeader(
                eyebrow: "Storyline · \(events.count) souvenirs",
                title: "Moments",
                tokens: tokens
            )

            // 1. Graphique temporel multi-échelles
            MomentsTimelineGlassCard(events: filtered, horizon: $horizon, tokens: tokens)

            // 2. Recherche
            HStack(spacing: 8) {
                Image(systemName: "magnifyingglass")
                    .foregroundStyle(Color(token: tokens.muted))
                TextField("Rechercher un souvenir, un lieu...", text: $searchText)
                    .textInputAutocapitalization(.never)
            }
            .glassInput(tokens: tokens)

            // 3. Filtres catégories natives + personnalisées + bouton `+ Catégorie`
            ScrollView(.horizontal, showsIndicators: false) {
                HStack(spacing: 8) {
                    categoryChip(label: "Tous (\(events.count))", active: selectedCategory == nil, tokens: tokens) {
                        selectedCategory = nil
                    }
                    ForEach(LovAndUpCatalogConstants.nativeEventCategories, id: \.name) { item in
                        categoryChip(label: item.name, active: selectedCategory == item.name, tokens: tokens) {
                            selectedCategory = selectedCategory == item.name ? nil : item.name
                        }
                    }
                    ForEach(customCats, id: \.name) { cat in
                        categoryChip(label: cat.name, active: selectedCategory == cat.name, tokens: tokens) {
                            selectedCategory = selectedCategory == cat.name ? nil : cat.name
                        }
                    }
                    Button {
                        showNewCategorySheet = true
                    } label: {
                        Label("Catégorie", systemImage: "plus")
                            .font(.caption.weight(.semibold))
                            .padding(.horizontal, 12)
                            .padding(.vertical, 8)
                            .background(Color(token: tokens.primary, opacity: 0.14), in: Capsule())
                            .foregroundStyle(Color(token: tokens.primary))
                    }
                }
            }

            // 4. Liste chronologique avec push iOS natif (swipe-back depuis le bord gauche)
            if filtered.isEmpty {
                EmptyStateGlassCard(
                    symbol: "calendar.badge.clock",
                    title: "Aucun souvenir trouvé",
                    subtitle: "Ajuste tes filtres ou ajoute un moment avec le bouton « + » en haut à droite.",
                    tokens: tokens
                )
            } else {
                ForEach(filtered) { ev in
                    let tint = colorForCategory(ev.category, custom: customCats)
                    NavigationLink {
                        MomentDetailView(
                            event: ev,
                            categoryColor: tint,
                            session: session,
                            onEdit: { editingEvent = ev }
                        )
                    } label: {
                        VStack(alignment: .leading, spacing: 8) {
                            HStack {
                                StatusPill(label: ev.category, tint: tint)
                                Spacer()
                                Text(IOSDateHelper.formatShort(ev.date))
                                    .font(.caption2)
                                    .foregroundStyle(Color(token: tokens.muted))
                                Image(systemName: "chevron.right")
                                    .font(.caption2.weight(.semibold))
                                    .foregroundStyle(Color(token: tokens.muted))
                            }
                            Text(ev.title)
                                .font(.headline)
                                .foregroundStyle(Color(token: tokens.ink))
                                .multilineTextAlignment(.leading)
                            if !ev.description.isEmpty {
                                Text(ev.description)
                                    .font(.caption)
                                    .foregroundStyle(Color(token: tokens.muted))
                                    .lineLimit(3)
                                    .multilineTextAlignment(.leading)
                            }
                            if let locText = formatLocation(ev.location) {
                                Label(locText, systemImage: "mappin.and.ellipse")
                                    .font(.caption2.weight(.semibold))
                                    .foregroundStyle(Color(token: tokens.primary))
                            }
                            Base64PhotoView(dataURL: ev.image, height: 155)
                        }
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .padding(metrics.cardPadding)
                        .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)
                    }
                    .buttonStyle(.plain)
                }
            }
        }
        .refreshable { await session.refreshSnapshot() }
        .sheet(isPresented: $showCreateSheet) {
            EventEditorSheet(initial: nil, customCategories: customCats, tokens: tokens) { title, date, cat, desc, img, loc in
                Task { await session.createEvent(title: title, date: date, category: cat, description: desc, image: img, location: loc) }
                showCreateSheet = false
            }
            .presentationDetents([.large])
            .presentationCornerRadius(32)
        }
        .sheet(item: $editingEvent) { ev in
            EventEditorSheet(initial: ev, customCategories: customCats, tokens: tokens) { title, date, cat, desc, img, loc in
                Task { await session.updateEvent(eventId: ev.id, title: title, date: date, category: cat, description: desc, image: img, location: loc) }
                editingEvent = nil
            }
            .presentationDetents([.large])
            .presentationCornerRadius(32)
        }
        .sheet(isPresented: $showNewCategorySheet) {
            NewCategorySheet(tokens: tokens) { name, hex in
                Task { await session.createCustomCategory(name: name, color: hex) }
                showNewCategorySheet = false
            }
            .presentationDetents([.medium])
            .presentationCornerRadius(32)
        }
    }

    private func categoryChip(label: String, active: Bool, tokens: ThemeTokens, action: @escaping () -> Void) -> some View {
        Button(label, action: action)
            .font(.caption.weight(.semibold))
            .padding(.horizontal, 12)
            .padding(.vertical, 8)
            .background(active ? Color(token: tokens.primary) : Color(token: tokens.paper, opacity: 0.72), in: Capsule())
            .foregroundStyle(active ? .white : Color(token: tokens.ink))
    }

    private func colorForCategory(_ name: String, custom: [CustomEventCategory]) -> Color {
        if let native = LovAndUpCatalogConstants.nativeEventCategories.first(where: { $0.name.caseInsensitiveCompare(name) == .orderedSame }) {
            return Color(hex: native.hex)
        }
        if let c = custom.first(where: { $0.name.caseInsensitiveCompare(name) == .orderedSame }) {
            return Color(hex: c.color)
        }
        return Color(token: session.tokens.primary)
    }

    private func formatLocation(_ loc: EventLocation?) -> String? {
        guard let loc else { return nil }
        let parts = [loc.place, loc.city, loc.country].compactMap { $0?.isEmpty == false ? $0 : nil }
        return parts.isEmpty ? nil : parts.joined(separator: " · ")
    }
}

/// Vue détail poussée sur le `NavigationStack` de Moments (geste swipe-back natif iOS actif).
struct MomentDetailView: View {
    let event: StoryEvent
    let categoryColor: Color
    @Bindable var session: AppSessionViewModel
    let onEdit: () -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var showDeleteConfirm = false

    var body: some View {
        let tokens = session.tokens
        let locParts = [event.location?.place, event.location?.city, event.location?.country].compactMap { $0?.isEmpty == false ? $0 : nil }

        ZStack {
            LiquidGlassCanvasBackground(tokens: tokens)

            AdaptiveScrollContainer(spacing: 16) {
                HStack {
                    StatusPill(label: event.category, tint: categoryColor)
                    Spacer()
                    Text(IOSDateHelper.formatLong(event.date))
                        .font(.footnote.weight(.medium))
                        .foregroundStyle(Color(token: tokens.muted))
                }

                Text(event.title)
                    .font(.title2.weight(.semibold))
                    .foregroundStyle(Color(token: tokens.ink))

                if !locParts.isEmpty {
                    Label(locParts.joined(separator: " · "), systemImage: "mappin.and.ellipse")
                        .font(.subheadline.weight(.medium))
                        .foregroundStyle(Color(token: tokens.primary))
                }

                Base64PhotoView(dataURL: event.image, height: 240)

                if !event.description.isEmpty {
                    Text(event.description)
                        .font(.body)
                        .foregroundStyle(Color(token: tokens.ink))
                        .padding(16)
                        .frame(maxWidth: .infinity, alignment: .leading)
                        .liquidGlassCard(tokens: tokens, cornerRadius: 20)
                }

                HStack(spacing: 12) {
                    Button {
                        onEdit()
                        dismiss()
                    } label: {
                        Label("Modifier", systemImage: "pencil")
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 13)
                            .background(Color(token: tokens.primary, opacity: 0.14), in: RoundedRectangle(cornerRadius: 15, style: .continuous))
                            .foregroundStyle(Color(token: tokens.primary))
                    }

                    Button(role: .destructive) {
                        showDeleteConfirm = true
                    } label: {
                        Label("Supprimer", systemImage: "trash")
                            .font(.subheadline.weight(.semibold))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 13)
                            .background(Color.red.opacity(0.12), in: RoundedRectangle(cornerRadius: 15, style: .continuous))
                    }
                }
            }
        }
        .navigationTitle("Souvenir")
        .navigationBarTitleDisplayMode(.inline)
        .confirmationDialog("Supprimer ce souvenir ?", isPresented: $showDeleteConfirm, titleVisibility: .visible) {
            Button("Supprimer définitivement", role: .destructive) {
                Task {
                    await session.deleteEvent(eventId: event.id)
                    dismiss()
                }
            }
            Button("Annuler", role: .cancel) {}
        }
    }
}

private struct MomentsTimelineGlassCard: View {
    @Environment(\.screenMetrics) private var metrics
    let events: [StoryEvent]
    @Binding var horizon: IOSTimelineHorizon
    let tokens: ThemeTokens

    var body: some View {
        let now = Date()
        let start = Calendar.current.date(byAdding: .month, value: -horizon.months, to: now) ?? now
        let span = max(1.0, now.timeIntervalSince(start))

        var counts = Array(repeating: 0, count: horizon.buckets)
        var inWindow = 0
        for ev in events {
            guard let d = IOSDateHelper.date(fromISO: ev.date), d >= start, d <= now else { continue }
            let ratio = d.timeIntervalSince(start) / span
            let idx = max(0, min(horizon.buckets - 1, Int(ratio * Double(horizon.buckets - 1))))
            counts[idx] += 1
            inWindow += 1
        }
        let maxCount = max(1, counts.max() ?? 1)
        let primary = Color(token: tokens.primary)
        let track = Color(token: tokens.line, opacity: 0.45)

        VStack(alignment: .leading, spacing: 12) {
            HStack {
                Label("Frise temporelle", systemImage: "chart.bar.xaxis")
                    .font(.subheadline.weight(.semibold))
                    .foregroundStyle(Color(token: tokens.ink))
                Spacer()
                Text("\(inWindow) sur \(horizon.rawValue)")
                    .font(.caption.weight(.semibold))
                    .foregroundStyle(primary)
            }

            Picker("Période", selection: $horizon) {
                ForEach(IOSTimelineHorizon.allCases) { h in
                    Text(h.rawValue).tag(h)
                }
            }
            .pickerStyle(.segmented)

            Canvas { ctx, size in
                let gap: CGFloat = 6
                let barW = max(6, (size.width - gap * CGFloat(horizon.buckets - 1)) / CGFloat(horizon.buckets))
                for (idx, count) in counts.enumerated() {
                    let x = CGFloat(idx) * (barW + gap)
                    ctx.fill(
                        Path(roundedRect: CGRect(x: x, y: 0, width: barW, height: size.height), cornerRadius: 6),
                        with: .color(track)
                    )
                    if count > 0 {
                        let h = max(12, size.height * (CGFloat(count) / CGFloat(maxCount)))
                        ctx.fill(
                            Path(roundedRect: CGRect(x: x, y: size.height - h, width: barW, height: h), cornerRadius: 6),
                            with: .color(primary)
                        )
                    }
                }
            }
            .frame(height: 86)

            HStack {
                Text(IOSDateHelper.formatShort(IOSDateHelper.iso(from: start)))
                Spacer()
                Text("Aujourd'hui")
            }
            .font(.caption2)
            .foregroundStyle(Color(token: tokens.muted))
        }
        .padding(metrics.cardPadding)
        .liquidGlassCard(tokens: tokens, cornerRadius: metrics.cardCornerRadius)
    }
}

private struct EventEditorSheet: View {
    let initial: StoryEvent?
    let customCategories: [CustomEventCategory]
    let tokens: ThemeTokens
    let onSave: (String, String, String, String, String?, EventLocation?) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var title = ""
    @State private var selectedDate = Date()
    @State private var category = "Petit bonheur"
    @State private var description = ""
    @State private var image: String?
    @State private var pickerItem: PhotosPickerItem?
    @State private var place = ""
    @State private var city = ""
    @State private var country = ""

    var body: some View {
        let allCategories = LovAndUpCatalogConstants.nativeEventCategories.map(\.name) + customCategories.map(\.name)

        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    TextField("Titre du moment", text: $title)
                        .glassInput(tokens: tokens)

                    DatePicker("Date du souvenir", selection: $selectedDate, displayedComponents: .date)
                        .tint(Color(token: tokens.primary))
                        .padding(12)
                        .liquidGlassCard(tokens: tokens, cornerRadius: 16)

                    Text("Catégorie")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.muted))
                    ScrollView(.horizontal, showsIndicators: false) {
                        HStack(spacing: 8) {
                            ForEach(Array(Set(allCategories)).sorted(), id: \.self) { cat in
                                Button(cat) { category = cat }
                                    .font(.caption.weight(.semibold))
                                    .padding(.horizontal, 12)
                                    .padding(.vertical, 8)
                                    .background(category == cat ? Color(token: tokens.primary) : Color(token: tokens.paper, opacity: 0.72), in: Capsule())
                                    .foregroundStyle(category == cat ? .white : Color(token: tokens.ink))
                            }
                        }
                    }

                    TextField("Ce que vous voulez retenir...", text: $description, axis: .vertical)
                        .lineLimit(3...6)
                        .glassInput(tokens: tokens)

                    Text("Lieu (optionnel)")
                        .font(.caption.weight(.semibold))
                        .foregroundStyle(Color(token: tokens.muted))
                    TextField("Lieu précis (restaurant, plage, hôtel...)", text: $place)
                        .glassInput(tokens: tokens)
                    HStack(spacing: 10) {
                        TextField("Ville", text: $city).glassInput(tokens: tokens)
                        TextField("Pays", text: $country).glassInput(tokens: tokens)
                    }

                    HStack(spacing: 12) {
                        PhotosPicker(selection: $pickerItem, matching: .images) {
                            Label(image == nil ? "Ajouter une photo" : "Changer la photo", systemImage: "photo.badge.plus")
                                .font(.footnote.weight(.semibold))
                                .padding(.horizontal, 14)
                                .padding(.vertical, 10)
                                .background(Color(token: tokens.primary, opacity: 0.14), in: Capsule())
                                .foregroundStyle(Color(token: tokens.primary))
                        }
                        if image != nil {
                            Button("Retirer", role: .destructive) { image = nil }
                                .font(.footnote.weight(.semibold))
                        }
                    }

                    Base64PhotoView(dataURL: image, height: 180)
                    if let meta = IOSMediaHelper.describeCompressedDataURL(image) {
                        Text("Photo compressée localement · \(meta)")
                            .font(.caption2)
                            .foregroundStyle(Color(token: tokens.muted))
                    }

                    Button {
                        let hasLoc = !place.isEmpty || !city.isEmpty || !country.isEmpty
                        let loc = hasLoc ? EventLocation(
                            place: place.isEmpty ? nil : place,
                            city: city.isEmpty ? nil : city,
                            country: country.isEmpty ? nil : country
                        ) : nil
                        onSave(title, IOSDateHelper.iso(from: selectedDate), category, description, image, loc)
                    } label: {
                        Text(initial == nil ? "Enregistrer ce souvenir" : "Sauvegarder les modifications")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 14)
                            .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                            .foregroundStyle(.white)
                    }
                    .disabled(title.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                }
                .padding(20)
            }
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle(initial == nil ? "Nouveau souvenir" : "Modifier le souvenir")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Fermer") { dismiss() } }
            }
            .onAppear {
                if let ev = initial {
                    title = ev.title
                    selectedDate = IOSDateHelper.date(fromISO: ev.date) ?? Date()
                    category = ev.category
                    description = ev.description
                    image = ev.image
                    place = ev.location?.place ?? ""
                    city = ev.location?.city ?? ""
                    country = ev.location?.country ?? ""
                }
            }
            .onChange(of: pickerItem) { _, next in
                guard let next else { return }
                Task {
                    if let data = try? await next.loadTransferable(type: Data.self) {
                        // Compression hors thread principal pour préserver le 120 Hz ProMotion
                        let compressed = await Task.detached(priority: .userInitiated) {
                            IOSMediaHelper.compressToDataURL(imageData: data)
                        }.value
                        image = compressed
                    }
                }
            }
        }
    }
}

private struct NewCategorySheet: View {
    let tokens: ThemeTokens
    let onCreate: (String, String) -> Void

    @Environment(\.dismiss) private var dismiss
    @State private var name = ""
    @State private var selectedHex = "#2A5648"

    var body: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 18) {
                TextField("Nom de la catégorie (ex. Concerts, Escapades...)", text: $name)
                    .glassInput(tokens: tokens)

                HStack(spacing: 12) {
                    ForEach(LovAndUpCatalogConstants.customCategoryColors, id: \.self) { hex in
                        Circle()
                            .fill(Color(hex: hex))
                            .frame(width: selectedHex == hex ? 32 : 24, height: selectedHex == hex ? 32 : 24)
                            .overlay(Circle().strokeBorder(.white, lineWidth: selectedHex == hex ? 2.5 : 0))
                            .onTapGesture { selectedHex = hex }
                    }
                }

                Button {
                    onCreate(name, selectedHex)
                } label: {
                    Text("Créer cette catégorie")
                        .font(.headline)
                        .frame(maxWidth: .infinity)
                        .padding(.vertical, 14)
                        .background(Color(token: tokens.primary), in: RoundedRectangle(cornerRadius: 16, style: .continuous))
                        .foregroundStyle(.white)
                }
                .disabled(name.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)

                Spacer()
            }
            .padding(20)
            .background(LiquidGlassCanvasBackground(tokens: tokens))
            .navigationTitle("Nouvelle catégorie")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarTrailing) { Button("Fermer") { dismiss() } }
            }
        }
    }
}
