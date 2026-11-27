// AUTO-GÉNÉRÉ par `npm run sync:contracts` — NE PAS ÉDITER À LA MAIN.
// Contrat v2.0.0 · Hash: de70c454bcb505ff
package com.lovandup.core.generated

object LovAndUpContract {
    const val VERSION = "2.0.0"
    const val HASH = "de70c454bcb505ff"
    const val BRAND_NAME = "lov&Up"
    const val STATE_VERSION = 1
}

object FeatureFlags {
    const val ENABLE_TROUPLE: Boolean = false
}

/** Politique centralisée de compression photo locale (synchronisée depuis @lovandup/core). */
object MediaPolicy {
    const val MAX_DIMENSION_PX: Int = 960
    const val FALLBACK_DIMENSION_PX: Int = 720
    const val TARGET_MAX_BYTES: Int = 180000
    const val HARD_MAX_BYTES: Int = 350000
    const val INITIAL_QUALITY: Double = 0.8
    const val MIN_QUALITY: Double = 0.44
}

enum class TabId(val wireValue: String) {
    GAMES("games"),
    MOMENTS("moments"),
    TODAY("today"),
    COACH("coach"),
    PARTNERS("partners"),
}

data class CanonicalTabSpec(
    val id: TabId,
    val label: String,
    val materialIcon: String,
    val isCenterHero: Boolean,
    val enabled: Boolean,
)

object CanonicalNavigation {
    val defaultTab: TabId = TabId.TODAY
    val tabs: List<CanonicalTabSpec> = listOf(
        CanonicalTabSpec(id = TabId.GAMES, label = "Douceur", materialIcon = "auto_awesome", isCenterHero = false, enabled = true),
        CanonicalTabSpec(id = TabId.MOMENTS, label = "Moments", materialIcon = "calendar_month", isCenterHero = false, enabled = true),
        CanonicalTabSpec(id = TabId.TODAY, label = "Cockpit", materialIcon = "favorite", isCenterHero = true, enabled = true),
        CanonicalTabSpec(id = TabId.COACH, label = "Coach", materialIcon = "volunteer_activism", isCenterHero = false, enabled = true),
        CanonicalTabSpec(id = TabId.PARTNERS, label = "Offrir", materialIcon = "card_giftcard", isCenterHero = false, enabled = true)
    )
}
