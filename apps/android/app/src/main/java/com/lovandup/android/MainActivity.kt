package com.lovandup.android

import android.graphics.Color
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.viewModels
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Surface
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import com.lovandup.android.ui.auth.AuthFlowScreen
import com.lovandup.android.ui.navigation.AndroidRootShell
import com.lovandup.android.ui.theme.LovAndUpMaterialTheme
import com.lovandup.core.generated.LovAndUpThemeRegistry

class MainActivity : ComponentActivity() {
    private val viewModel: AppSessionViewModel by viewModels()

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            val state by viewModel.uiState.collectAsState()
            val isDark = LovAndUpThemeRegistry.tokens(state.activeTheme).isDark

            // Adapte dynamiquement la couleur des icônes de la barre système Android (Edge-to-Edge)
            LaunchedEffect(isDark) {
                val style = if (isDark) {
                    SystemBarStyle.dark(Color.TRANSPARENT)
                } else {
                    SystemBarStyle.light(Color.TRANSPARENT, Color.TRANSPARENT)
                }
                enableEdgeToEdge(statusBarStyle = style, navigationBarStyle = style)
            }

            LovAndUpMaterialTheme(themeId = state.activeTheme) {
                Surface(modifier = Modifier.fillMaxSize()) {
                    when {
                        state.isRestoringSession -> {
                            Box(Modifier.fillMaxSize(), contentAlignment = Alignment.Center) {
                                CircularProgressIndicator()
                            }
                        }
                        state.user != null && state.snapshot != null -> {
                            AndroidRootShell(state = state, viewModel = viewModel)
                        }
                        else -> {
                            AuthFlowScreen(state = state, viewModel = viewModel)
                        }
                    }
                }
            }
        }
    }
}
