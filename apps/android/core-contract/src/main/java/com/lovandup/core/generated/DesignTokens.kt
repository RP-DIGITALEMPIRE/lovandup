// AUTO-GÉNÉRÉ par `npm run sync:contracts` — NE PAS ÉDITER À LA MAIN.
// Contrat v2.0.0 · Hash: de70c454bcb505ff
package com.lovandup.core.generated

enum class ThemeId(val wireValue: String) {
    EDITORIAL("editorial"),
    SOLAIRE("solaire"),
    POP("pop"),
    NUIT("nuit");

    companion object {
        fun fromWire(value: String?): ThemeId = entries.firstOrNull { it.wireValue == value } ?: EDITORIAL
    }
}

data class ThemeTokens(
    val id: ThemeId,
    val label: String,
    val subtitle: String,
    val isDark: Boolean,
    val paper: Long,
    val surface: Long,
    val line: Long,
    val ink: Long,
    val muted: Long,
    val primary: Long,
    val success: Long,
    val accent: Long,
)

object LovAndUpThemeRegistry {
    val defaultTheme: ThemeId = ThemeId.EDITORIAL

    fun tokens(theme: ThemeId): ThemeTokens = when (theme) {
        ThemeId.EDITORIAL -> ThemeTokens(
            id = ThemeId.EDITORIAL,
            label = "Liquid Glass · Sauge",
            subtitle = "Lumineux · Verre dépoli, sauge & pêche douce",
            isDark = false,
            paper = 0xFFF3F6F5L,
            surface = 0xFFFFFFFFL,
            line = 0xFFD6DEDAL,
            ink = 0xFF18221EL,
            muted = 0xFF606C67L,
            primary = 0xFF2A5648L,
            success = 0xFF428468L,
            accent = 0xFFDA805AL,
        )
        ThemeId.SOLAIRE -> ThemeTokens(
            id = ThemeId.SOLAIRE,
            label = "Liquid Glass · Solaire",
            subtitle = "Chaleureux · Verre clair, corail & sable",
            isDark = false,
            paper = 0xFFFAF6F2L,
            surface = 0xFFFFFFFFL,
            line = 0xFFE8DED4L,
            ink = 0xFF29201BL,
            muted = 0xFF74645AL,
            primary = 0xFFDA664EL,
            success = 0xFF5C8E7AL,
            accent = 0xFFF0A260L,
        )
        ThemeId.POP -> ThemeTokens(
            id = ThemeId.POP,
            label = "Liquid Glass · Rosé",
            subtitle = "Frais · Verre lavande, framboise & menthe",
            isDark = false,
            paper = 0xFFF7F5FCL,
            surface = 0xFFFFFFFFL,
            line = 0xFFDDD7EBL,
            ink = 0xFF211B2EL,
            muted = 0xFF6C647EL,
            primary = 0xFFDE4872L,
            success = 0xFF269688L,
            accent = 0xFFF2BA48L,
        )
        ThemeId.NUIT -> ThemeTokens(
            id = ThemeId.NUIT,
            label = "Liquid Glass · Nocturne",
            subtitle = "Intime · Verre fumé sombre, ambre & or doux",
            isDark = true,
            paper = 0xFF121618L,
            surface = 0xFF1C2225L,
            line = 0xFF30393DL,
            ink = 0xFFF2F5F4L,
            muted = 0xFF9CA7A3L,
            primary = 0xFFEA8E6EL,
            success = 0xFF76B69EL,
            accent = 0xFFF2C076L,
        )
    }

    val all: List<ThemeTokens> = ThemeId.entries.map { tokens(it) }
}
