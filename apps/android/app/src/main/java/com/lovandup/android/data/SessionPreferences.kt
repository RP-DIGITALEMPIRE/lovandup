package com.lovandup.android.data

import android.content.Context
import com.lovandup.android.BuildConfig
import com.lovandup.core.generated.ThemeId

/**
 * Persistance locale de la session Android (jeton JWT, URL du backend et dernier thème actif).
 * Permet la reconnexion automatique au lancement et le basculement rapide entre Émulateur et Wi-Fi LAN.
 */
class SessionPreferences(context: Context) {
    private val prefs = context.getSharedPreferences("lovandup_android_session", Context.MODE_PRIVATE)

    fun saveToken(token: String?) {
        prefs.edit().apply {
            if (token.isNullOrBlank()) remove(KEY_TOKEN) else putString(KEY_TOKEN, token)
        }.apply()
    }

    fun loadToken(): String? = prefs.getString(KEY_TOKEN, null)

    fun saveApiBaseUrl(url: String) {
        prefs.edit().putString(KEY_API_URL, url.trim().trimEnd('/')).apply()
    }

    fun loadApiBaseUrl(): String =
        prefs.getString(KEY_API_URL, null)?.takeIf { it.isNotBlank() } ?: BuildConfig.API_BASE_URL

    fun saveTheme(theme: ThemeId) {
        prefs.edit().putString(KEY_THEME, theme.wireValue).apply()
    }

    fun loadTheme(): ThemeId = ThemeId.fromWire(prefs.getString(KEY_THEME, null))

    companion object {
        private const val KEY_TOKEN = "jwt_token"
        private const val KEY_API_URL = "api_base_url"
        private const val KEY_THEME = "active_theme"
    }
}
