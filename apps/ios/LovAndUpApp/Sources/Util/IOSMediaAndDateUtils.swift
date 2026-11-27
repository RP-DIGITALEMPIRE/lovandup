import Foundation
import SwiftUI
import LovAndUpCore
#if canImport(ImageIO)
import ImageIO
#endif
#if canImport(UIKit)
import UIKit
#endif

/// Constantes métier d'affichage alignées sur `@lovandup/core` (100 % flat design, zéro emoji).
enum LovAndUpCatalogConstants {
    static let avatarOptions: [(id: String, label: String, symbol: String)] = [
        ("leaf", "Feuille", "leaf.fill"),
        ("sun", "Soleil", "sun.max.fill"),
        ("moon", "Lune", "moon.stars.fill"),
        ("bloom", "Fleur", "camera.macro"),
        ("wave", "Vague", "water.waves"),
        ("compass", "Boussole", "safari.fill"),
        ("feather", "Plume", "sparkles"),
        ("heart", "Cœur", "heart.fill"),
        ("mountain", "Montagne", "mountain.2.fill"),
        ("bird", "Oiseau", "bird.fill"),
        ("gem", "Gemme", "diamond.fill"),
        ("orb", "Astre", "sparkle"),
    ]

    static let coupleStatuses: [(key: String, label: String)] = [
        ("rencontre", "On se découvre"),
        ("en_couple", "En couple"),
        ("sous_le_meme_toit", "Sous le même toit"),
        ("fiances", "Fiancés"),
        ("pacses", "Pacsés"),
        ("maries", "Mariés"),
        ("parents", "Parents"),
        ("distance", "À distance"),
        ("libre", "Relation libre"),
    ]

    static let nativeEventCategories: [(name: String, hex: String)] = [
        ("Première fois", "#D97A54"),
        ("Anniversaire", "#C85D82"),
        ("Voyage", "#4E6E8E"),
        ("Étape clé", "#2C4A3E"),
        ("Petit bonheur", "#5B8A72"),
    ]

    static let customCategoryColors: [String] = [
        "#2A5648", "#DA805A", "#4E6E8E", "#7C6FD6", "#C85D82", "#C88A4B", "#269688", "#64748B",
    ]

    static let disputeReasons: [(id: String, subtitle: String)] = [
        ("Communication", "Malentendu, ton, écoute"),
        ("Décision", "Choix commun, priorité"),
        ("Quotidien", "Organisation, tâches, rythme"),
        ("Jalousie", "Confiance, insécurité"),
        ("Argent", "Budget, dépenses, projets"),
        ("Fatigue", "Charge mentale, stress"),
        ("Autre", "Autre sujet à poser"),
    ]

    static let disputeLocations: [String] = [
        "À la maison", "En voiture", "Au restaurant", "Par message / tél.", "Chez des proches", "En voyage",
    ]

    static let repairGestures: [String] = [
        "Un câlin", "Une excuse sincère", "Une reconnaissance",
        "Une écoute attentive", "Un geste d'attention", "Un compromis concret",
    ]

    static let douceurActionIdeas: [String] = [
        "Prépare-moi ma boisson chaude préférée avec un petit mot",
        "Envoie-moi une photo de quelque chose qui te fait penser à nous",
        "Fais-moi un massage des épaules de 10 minutes ce soir",
        "Choisis notre prochaine sortie surprise de la semaine",
    ]

    static let douceurMotIdeas: [String] = [
        "Écris-moi 3 détails qui t'ont plu chez moi cette semaine",
        "Quel est ton souvenir préféré de nous deux cette année ?",
        "Dis-moi une chose que tu as hâte qu'on vive ensemble",
        "Décris notre couple en trois mots doux et pourquoi",
    ]

    static let sampleWhatsAppText = """
    14/11/2026 08:12 - Raphaël: Coucou, j'ai bien dormi mais un peu stressé par la semaine.
    14/11/2026 08:15 - Hortense: Merci de me le dire, on se pose tranquillement ce soir pour en parler.
    14/11/2026 19:40 - Raphaël: J'avais l'impression que la vaisselle tombait toujours sur moi cette semaine.
    14/11/2026 19:42 - Hortense: Je comprends que ça t'ait pesé, je n'avais pas vu ta fatigue. On réorganise ensemble !
    14/11/2026 19:45 - Raphaël: Merci pour ton écoute, ça me fait vraiment du bien.
    """

    static func sfSymbol(forAvatar id: String?) -> String {
        avatarOptions.first(where: { $0.id == id })?.symbol ?? "sparkle"
    }

    static func coupleStatusLabel(_ key: String?, customLabel: String? = nil) -> String {
        if let customLabel, !customLabel.isEmpty { return customLabel }
        return coupleStatuses.first(where: { $0.key == key })?.label ?? "En couple"
    }
}

/// Formatage homogène des dates en français (ISO YYYY-MM-DD <-> Date <-> libellés FR).
enum IOSDateHelper {
    private static let isoFormatter: DateFormatter = {
        let f = DateFormatter()
        f.dateFormat = "yyyy-MM-dd"
        f.locale = Locale(identifier: "en_US_POSIX")
        return f
    }()

    private static let longFR: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "fr_FR")
        f.dateFormat = "d MMMM yyyy"
        return f
    }()

    private static let shortFR: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "fr_FR")
        f.dateFormat = "d MMM yyyy"
        return f
    }()

    private static let dayMonthFR: DateFormatter = {
        let f = DateFormatter()
        f.locale = Locale(identifier: "fr_FR")
        f.dateFormat = "d MMM"
        return f
    }()

    static func todayISO() -> String {
        isoFormatter.string(from: Date())
    }

    static func date(fromISO iso: String?) -> Date? {
        guard let iso, iso.count >= 10 else { return nil }
        return isoFormatter.date(from: String(iso.prefix(10)))
    }

    static func iso(from date: Date) -> String {
        isoFormatter.string(from: date)
    }

    static func plusDaysISO(_ days: Int) -> String {
        let next = Calendar.current.date(byAdding: .day, value: days, to: Date()) ?? Date()
        return isoFormatter.string(from: next)
    }

    static func formatLong(_ iso: String?) -> String {
        guard let d = date(fromISO: iso) else { return iso ?? "-" }
        return longFR.string(from: d)
    }

    static func formatShort(_ iso: String?) -> String {
        guard let d = date(fromISO: iso) else { return iso ?? "-" }
        return shortFR.string(from: d)
    }

    static func formatDayMonth(_ iso: String?) -> String {
        guard let d = date(fromISO: iso) else { return iso ?? "-" }
        return dayMonthFR.string(from: d)
    }
}

/// Utilitaires médias natifs iOS haute performance :
/// - Downsampling matériel ImageIO (`CGImageSourceCreateThumbnailAtIndex`) préservant
///   l'orientation EXIF et divisant par ~10 l'empreinte RAM sur les photos iPhone 48 Mpx
/// - Boucle adaptative sur la qualité JPEG respectant `MediaPolicy.targetMaxBytes` (180 Ko)
/// - Cache mémoire thread-safe `NSCache<NSString, UIImage>` évitant tout redécodage au scroll
enum IOSMediaHelper {
    #if canImport(UIKit)
    private static let decodedCache: NSCache<NSString, UIImage> = {
        let cache = NSCache<NSString, UIImage>()
        cache.countLimit = 28
        cache.totalCostLimit = 24 * 1024 * 1024
        return cache
    }()

    /// Downsample directement les octets bruts via ImageIO sans jamais décoder l'image pleine résolution en RAM.
    private static func downsampleUIImage(data: Data, maxPixelSize: Int) -> UIImage? {
        #if canImport(ImageIO)
        let sourceOpts: [CFString: Any] = [kCGImageSourceShouldCache: false]
        if let source = CGImageSourceCreateWithData(data as CFData, sourceOpts as CFDictionary) {
            let thumbOpts: [CFString: Any] = [
                kCGImageSourceCreateThumbnailFromImageAlways: true,
                kCGImageSourceShouldCacheImmediately: true,
                kCGImageSourceCreateThumbnailWithTransform: true,
                kCGImageSourceThumbnailMaxPixelSize: maxPixelSize,
            ]
            if let cgImg = CGImageSourceCreateThumbnailAtIndex(source, 0, thumbOpts as CFDictionary) {
                return UIImage(cgImage: cgImg)
            }
        }
        #endif

        guard let original = UIImage(data: data) else { return nil }
        let maxSide = max(original.size.width, original.size.height)
        let scale = min(1.0, CGFloat(maxPixelSize) / max(maxSide, 1.0))
        let targetSize = CGSize(width: original.size.width * scale, height: original.size.height * scale)
        let renderer = UIGraphicsImageRenderer(size: targetSize)
        return renderer.image { _ in
            original.draw(in: CGRect(origin: .zero, size: targetSize))
        }
    }
    #endif

    static func compressToDataURL(
        imageData: Data,
        maxDimension: Int = MediaPolicy.maxDimensionPx,
        targetMaxBytes: Int = MediaPolicy.targetMaxBytes
    ) -> String? {
        #if canImport(UIKit)
        guard let primary = downsampleUIImage(data: imageData, maxPixelSize: maxDimension) else { return nil }
        let qualitySteps: [CGFloat] = [
            CGFloat(MediaPolicy.initialQuality),
            0.68,
            0.56,
            CGFloat(MediaPolicy.minQuality),
        ]

        var bestJpeg: Data?
        for q in qualitySteps {
            guard let candidate = primary.jpegData(compressionQuality: q) else { continue }
            bestJpeg = candidate
            if candidate.count <= targetMaxBytes {
                return "data:image/jpeg;base64,\(candidate.base64EncodedString())"
            }
        }

        // Second palier dimensionnel (720 px) si la photo haute fréquence dépasse encore 180 Ko
        if maxDimension > MediaPolicy.fallbackDimensionPx,
           let smaller = downsampleUIImage(data: imageData, maxPixelSize: MediaPolicy.fallbackDimensionPx) {
            for q in [CGFloat(0.66), CGFloat(0.52), CGFloat(MediaPolicy.minQuality)] {
                guard let candidate = smaller.jpegData(compressionQuality: q) else { continue }
                bestJpeg = candidate
                if candidate.count <= targetMaxBytes { break }
            }
        }

        guard let finalData = bestJpeg else { return nil }
        return "data:image/jpeg;base64,\(finalData.base64EncodedString())"
        #else
        return "data:image/jpeg;base64,\(imageData.base64EncodedString())"
        #endif
    }

    static func decodeSwiftUIImage(fromDataURL dataURL: String?) -> Image? {
        guard let dataURL, !dataURL.isEmpty else { return nil }
        #if canImport(UIKit)
        let cacheKey = "\(dataURL.count)_\(dataURL.hashValue)" as NSString
        if let cached = decodedCache.object(forKey: cacheKey) {
            return Image(uiImage: cached)
        }
        let clean = dataURL.contains(",") ? String(dataURL.split(separator: ",", maxSplits: 1).last ?? "") : dataURL
        guard let data = Data(base64Encoded: clean, options: .ignoreUnknownCharacters),
              let uiImage = UIImage(data: data) else { return nil }
        let cost = Int(uiImage.size.width * uiImage.size.height * uiImage.scale * uiImage.scale * 4)
        decodedCache.setObject(uiImage, forKey: cacheKey, cost: max(1, cost))
        return Image(uiImage: uiImage)
        #else
        return nil
        #endif
    }

    /// Retourne un résumé lisible du format et de la taille compressée (ex: "JPEG · 62 Ko").
    static func describeCompressedDataURL(_ dataURL: String?) -> String? {
        guard let dataURL, dataURL.hasPrefix("data:image/"),
              let commaIdx = dataURL.firstIndex(of: ",") else { return nil }
        let header = dataURL[dataURL.index(dataURL.startIndex, offsetBy: 5)..<commaIdx].lowercased()
        let formatLabel = header.contains("webp") ? "WebP" : (header.contains("png") ? "PNG" : "JPEG")
        let b64Len = dataURL.distance(from: dataURL.index(after: commaIdx), to: dataURL.endIndex)
        let approxBytes = max(1, (b64Len * 3) / 4)
        let ko = max(1, Int((Double(approxBytes) / 1024.0).rounded()))
        return "\(formatLabel) · \(ko) Ko"
    }

    static func copyToClipboard(_ value: String) {
        #if canImport(UIKit)
        UIPasteboard.general.string = value
        #endif
    }
}
