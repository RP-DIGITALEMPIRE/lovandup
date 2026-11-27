package com.lovandup.android.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.foundation.shape.RoundedCornerShape
import com.lovandup.core.generated.LovAndUpThemeRegistry
import com.lovandup.core.generated.ThemeId

/**
 * Thème Material 3 natif Android alimenté directement par les tokens générés (`DesignTokens.kt`).
 * Garantit une cohérence chromatique parfaite avec l'app iOS Liquid Glass et l'app Web.
 */
@Composable
fun LovAndUpMaterialTheme(
    themeId: ThemeId,
    content: @Composable () -> Unit,
) {
    val tokens = LovAndUpThemeRegistry.tokens(themeId)
    val colorScheme = if (tokens.isDark) {
        darkColorScheme(
            primary = Color(tokens.primary),
            onPrimary = Color(0xFF121618),
            secondary = Color(tokens.accent),
            tertiary = Color(tokens.success),
            background = Color(tokens.paper),
            onBackground = Color(tokens.ink),
            surface = Color(tokens.surface),
            onSurface = Color(tokens.ink),
            surfaceVariant = Color(tokens.line),
            onSurfaceVariant = Color(tokens.muted),
            outline = Color(tokens.line),
        )
    } else {
        lightColorScheme(
            primary = Color(tokens.primary),
            onPrimary = Color.White,
            secondary = Color(tokens.accent),
            tertiary = Color(tokens.success),
            background = Color(tokens.paper),
            onBackground = Color(tokens.ink),
            surface = Color(tokens.surface),
            onSurface = Color(tokens.ink),
            surfaceVariant = Color(tokens.line),
            onSurfaceVariant = Color(tokens.muted),
            outline = Color(tokens.line),
        )
    }

    val shapes = Shapes(
        small = RoundedCornerShape(12.dp),
        medium = RoundedCornerShape(18.dp),
        large = RoundedCornerShape(24.dp),
    )

    MaterialTheme(
        colorScheme = colorScheme,
        typography = Typography(),
        shapes = shapes,
        content = content,
    )
}
