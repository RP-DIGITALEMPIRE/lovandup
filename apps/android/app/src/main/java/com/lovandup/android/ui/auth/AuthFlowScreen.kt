// @lovandup-feature:auth
package com.lovandup.android.ui.auth

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Dns
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.AssistChip
import androidx.compose.material3.Button
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.FilterChip
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import com.lovandup.android.AndroidUiState
import com.lovandup.android.AppSessionViewModel
import com.lovandup.android.ui.components.AVATAR_OPTIONS
import com.lovandup.android.ui.components.avatarIcon
import com.lovandup.core.generated.LovAndUpContract
import com.lovandup.core.generated.LoveLanguage
import kotlinx.coroutines.launch

/**
 * Parcours d'authentification complet Android Material 3 :
 * - Connexion avec raccourcis démo Raphaël & Hortense
 * - Création d'espace ou adhésion par code d'invitation (avec vérification en direct)
 * - Réinitialisation de mot de passe 3 étapes par code OTP 6 chiffres
 * - Configuration rapide de l'adresse du backend (Émulateur 10.0.2.2 vs Wi-Fi LAN)
 */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun AuthFlowScreen(
    state: AndroidUiState,
    viewModel: AppSessionViewModel,
) {
    val scope = rememberCoroutineScope()
    val snackbarHostState = remember { SnackbarHostState() }
    val modes = listOf("Connexion", "Rejoindre", "Oubli MDP")

    var selectedMode by remember { mutableIntStateOf(0) }
    var email by remember { mutableStateOf("hortense@lovandup.app") }
    var password by remember { mutableStateOf("Lov&Up#2026") }
    var passwordVisible by remember { mutableStateOf(false) }
    var name by remember { mutableStateOf("") }
    var avatarId by remember { mutableStateOf("bloom") }
    var loveLanguage by remember { mutableStateOf(LoveLanguage.TEMPS) }
    var inviteCode by remember { mutableStateOf("") }
    var inviteStatusText by remember { mutableStateOf<String?>(null) }

    var otpCode by remember { mutableStateOf("") }
    var newPassword by remember { mutableStateOf("") }
    var resetStep by remember { mutableIntStateOf(1) }
    var infoMessage by remember { mutableStateOf<String?>(null) }
    var localError by remember { mutableStateOf<String?>(null) }

    var showServerConfig by remember { mutableStateOf(false) }
    var serverInput by remember(state.apiBaseUrl) { mutableStateOf(state.apiBaseUrl) }

    LaunchedEffect(state.snackbarMessage) {
        val msg = state.snackbarMessage ?: return@LaunchedEffect
        snackbarHostState.showSnackbar(msg)
        viewModel.clearSnackbar()
    }

    Scaffold(
        snackbarHost = { SnackbarHost(snackbarHostState) },
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
                .imePadding()
                .padding(horizontal = 20.dp)
                .verticalScroll(rememberScrollState()),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            Spacer(Modifier.height(16.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Row(
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Favorite,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(32.dp),
                    )
                    Column {
                        Text(
                            text = LovAndUpContract.BRAND_NAME,
                            style = MaterialTheme.typography.headlineMedium,
                            fontWeight = FontWeight.SemiBold,
                            color = MaterialTheme.colorScheme.primary,
                        )
                        Text(
                            text = "Le pouls de votre relation",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
                IconButton(onClick = { showServerConfig = !showServerConfig }) {
                    Icon(
                        imageVector = Icons.Rounded.Dns,
                        contentDescription = "Configurer le serveur API",
                        tint = if (showServerConfig) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }

            AnimatedVisibility(visible = showServerConfig) {
                Card(
                    colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                    shape = MaterialTheme.shapes.medium,
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Text(
                            text = "SERVEUR BACKEND UNIFIÉ",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.primary,
                            fontWeight = FontWeight.SemiBold,
                        )
                        OutlinedTextField(
                            value = serverInput,
                            onValueChange = { serverInput = it },
                            label = { Text("URL API (ex. http://10.0.2.2:4000)") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            AssistChip(
                                onClick = { serverInput = "http://10.0.2.2:4000" },
                                label = { Text("Émulateur") },
                            )
                            AssistChip(
                                onClick = { serverInput = "http://192.168.1.22:4000" },
                                label = { Text("Wi-Fi LAN") },
                            )
                            Spacer(Modifier.weight(1f))
                            TextButton(onClick = {
                                viewModel.setApiBaseUrl(serverInput)
                                showServerConfig = false
                            }) {
                                Text("Appliquer")
                            }
                        }
                    }
                }
            }

            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                modes.forEachIndexed { index, label ->
                    SegmentedButton(
                        selected = selectedMode == index,
                        onClick = {
                            selectedMode = index
                            localError = null
                            infoMessage = null
                            viewModel.clearError()
                        },
                        shape = SegmentedButtonDefaults.itemShape(index, modes.size),
                    ) {
                        Text(label, maxLines = 1)
                    }
                }
            }

            Card(
                colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
                shape = MaterialTheme.shapes.large,
            ) {
                Column(
                    modifier = Modifier.padding(20.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    if (selectedMode == 0) {
                        Text(
                            text = "Accès rapide démo (couple Raphaël & Hortense)",
                            style = MaterialTheme.typography.labelMedium,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            AssistChip(
                                onClick = {
                                    email = "raphael@lovandup.app"
                                    password = "Lov&Up#2026"
                                },
                                label = { Text("Raphaël") },
                            )
                            AssistChip(
                                onClick = {
                                    email = "hortense@lovandup.app"
                                    password = "Lov&Up#2026"
                                },
                                label = { Text("Hortense") },
                            )
                        }
                    }

                    if (selectedMode == 1) {
                        OutlinedTextField(
                            value = name,
                            onValueChange = { name = it },
                            label = { Text("Ton prénom") },
                            modifier = Modifier.fillMaxWidth(),
                            singleLine = true,
                        )

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            OutlinedTextField(
                                value = inviteCode,
                                onValueChange = {
                                    inviteCode = it.uppercase()
                                    inviteStatusText = null
                                },
                                label = { Text("Code d'invitation (optionnel)") },
                                modifier = Modifier.weight(1f),
                                singleLine = true,
                            )
                            OutlinedButton(
                                onClick = {
                                    if (inviteCode.length >= 4) {
                                        scope.launch {
                                            runCatching { viewModel.checkInviteCode(inviteCode) }
                                                .onSuccess { res ->
                                                    inviteStatusText = when (res.status) {
                                                        "valid" -> "Code valide : ${res.spaceName ?: "Espace ouvert"}"
                                                        "full" -> "Cet espace couple est déjà complet."
                                                        else -> "Code introuvable."
                                                    }
                                                }
                                                .onFailure { inviteStatusText = it.message }
                                        }
                                    }
                                },
                            ) {
                                Text("Vérifier")
                            }
                        }

                        inviteStatusText?.let { status ->
                            Text(
                                text = status,
                                style = MaterialTheme.typography.bodySmall,
                                color = if (status.startsWith("Code valide")) MaterialTheme.colorScheme.tertiary else MaterialTheme.colorScheme.error,
                            )
                        }

                        Text("Choisis ton emblème", style = MaterialTheme.typography.labelLarge)
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            AVATAR_OPTIONS.take(8).forEach { (id, label) ->
                                FilterChip(
                                    selected = avatarId == id,
                                    onClick = { avatarId = id },
                                    leadingIcon = { Icon(avatarIcon(id), contentDescription = null, modifier = Modifier.size(16.dp)) },
                                    label = { Text(label) },
                                )
                            }
                        }

                        Text("Ton langage d'amour", style = MaterialTheme.typography.labelLarge)
                        FlowRow(horizontalArrangement = Arrangement.spacedBy(6.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            LoveLanguage.entries.forEach { lang ->
                                FilterChip(
                                    selected = loveLanguage == lang,
                                    onClick = { loveLanguage = lang },
                                    label = { Text(lang.label) },
                                )
                            }
                        }
                    }

                    OutlinedTextField(
                        value = email,
                        onValueChange = { email = it },
                        label = { Text("Adresse e-mail") },
                        keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Email),
                        modifier = Modifier.fillMaxWidth(),
                        singleLine = true,
                    )

                    if (selectedMode != 2) {
                        OutlinedTextField(
                            value = password,
                            onValueChange = { password = it },
                            label = { Text("Mot de passe") },
                            visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                            trailingIcon = {
                                IconButton(onClick = { passwordVisible = !passwordVisible }) {
                                    Icon(
                                        imageVector = if (passwordVisible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                                        contentDescription = "Afficher ou masquer",
                                    )
                                }
                            },
                            modifier = Modifier.fillMaxWidth(),
                            singleLine = true,
                        )
                    } else if (resetStep == 2) {
                        OutlinedTextField(
                            value = otpCode,
                            onValueChange = { otpCode = it.filter(Char::isDigit).take(6) },
                            label = { Text("Code OTP (6 chiffres)") },
                            keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                            modifier = Modifier.fillMaxWidth(),
                            singleLine = true,
                        )
                        OutlinedTextField(
                            value = newPassword,
                            onValueChange = { newPassword = it },
                            label = { Text("Nouveau mot de passe (6+ car.)") },
                            visualTransformation = PasswordVisualTransformation(),
                            modifier = Modifier.fillMaxWidth(),
                            singleLine = true,
                        )
                    }

                    (localError ?: state.errorMessage)?.let { err ->
                        Text(err, color = MaterialTheme.colorScheme.error, style = MaterialTheme.typography.bodySmall)
                    }
                    infoMessage?.let { msg ->
                        Text(msg, color = MaterialTheme.colorScheme.tertiary, style = MaterialTheme.typography.bodySmall)
                    }

                    Button(
                        onClick = {
                            localError = null
                            infoMessage = null
                            when (selectedMode) {
                                0 -> viewModel.login(email, password)
                                1 -> {
                                    if (name.isBlank()) {
                                        localError = "Indique ton prénom."
                                    } else {
                                        viewModel.register(email, password, name, avatarId, loveLanguage, inviteCode.ifBlank { null })
                                    }
                                }
                                2 -> scope.launch {
                                    runCatching {
                                        if (resetStep == 1) {
                                            val res = viewModel.requestPasswordReset(email)
                                            resetStep = 2
                                            infoMessage = "Code envoyé pour ${res.accountName}" +
                                                (res.devCode?.let { " · Code local : $it" } ?: "")
                                        } else {
                                            viewModel.confirmPasswordReset(email, otpCode, newPassword)
                                            infoMessage = "Mot de passe mis à jour. Tu peux te connecter."
                                            password = newPassword
                                            resetStep = 1
                                            selectedMode = 0
                                        }
                                    }.onFailure { err ->
                                        localError = err.message ?: "Erreur lors de la réinitialisation"
                                    }
                                }
                            }
                        },
                        enabled = !state.isLoading,
                        modifier = Modifier.fillMaxWidth(),
                    ) {
                        if (state.isLoading) {
                            CircularProgressIndicator(strokeWidth = 2.dp, modifier = Modifier.size(18.dp))
                        } else {
                            Text(
                                when (selectedMode) {
                                    0 -> "Se connecter"
                                    1 -> if (inviteCode.isBlank()) "Créer notre espace couple" else "Rejoindre mon partenaire"
                                    else -> if (resetStep == 1) "Recevoir le code OTP" else "Valider le nouveau mot de passe"
                                },
                            )
                        }
                    }
                }
            }

            Spacer(Modifier.height(24.dp))
        }
    }
}
