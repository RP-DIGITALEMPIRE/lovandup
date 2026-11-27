// @lovandup-feature:shell
package com.lovandup.android.ui.navigation

import android.app.Activity
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CardGiftcard
import androidx.compose.material.icons.rounded.Favorite
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.Shuffle
import androidx.compose.material.icons.rounded.VolunteerActivism
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExtendedFloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableLongStateOf
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.lovandup.android.AndroidUiState
import com.lovandup.android.AppSessionViewModel
import com.lovandup.android.ui.coach.CoachScreen
import com.lovandup.android.ui.cockpit.CockpitScreen
import com.lovandup.android.ui.components.MemberAvatarBadge
import com.lovandup.android.ui.douceur.DouceurScreen
import com.lovandup.android.ui.moments.MomentsScreen
import com.lovandup.android.ui.offrir.OffrirScreen
import com.lovandup.android.ui.profile.ProfileBottomSheet
import com.lovandup.core.generated.CanonicalNavigation
import com.lovandup.core.generated.LovAndUpContract
import com.lovandup.core.generated.OfferedCouponStatus
import com.lovandup.core.generated.TabId
import com.lovandup.core.generated.TruthDareChallengeStatus

/**
 * Coquille de navigation 100 % idiomatique Android Material 3 :
 * - TopAppBar avec indicateur de synchro temps réel SSE, bouton Rafraîchir et capsule Profil
 * - NavigationBar Material 3 à 5 onglets + badges numériques temps réel + haptique Android
 * - Bouton d'action flottant (ExtendedFloatingActionButton) contextuel par écran
 * - Pile d'historique multi-onglets + BackHandler hiérarchique (Predictive Back) + double-retour pour quitter
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AndroidRootShell(
    state: AndroidUiState,
    viewModel: AppSessionViewModel,
) {
    val context = LocalContext.current
    val haptic = LocalHapticFeedback.current
    val snackbarHostState = remember { SnackbarHostState() }

    // Pile d'historique Android multi-onglets (permet au geste Retour de remonter dans l'ordre exact visité)
    val tabBackStack = remember { mutableStateListOf(CanonicalNavigation.defaultTab) }
    var lastRootBackAt by remember { mutableLongStateOf(0L) }

    var profileSheetOpen by remember { mutableStateOf(false) }
    var openNewChallenge by remember { mutableStateOf(false) }
    var openNewEvent by remember { mutableStateOf(false) }
    var openNewDispute by remember { mutableStateOf(false) }
    var triggerCouponDraw by remember { mutableStateOf(false) }

    fun navigateToTab(next: TabId) {
        if (next == state.selectedTab) return
        haptic.performHapticFeedback(HapticFeedbackType.TextHandleMove)
        if (next == CanonicalNavigation.defaultTab) {
            tabBackStack.clear()
            tabBackStack.add(CanonicalNavigation.defaultTab)
        } else {
            tabBackStack.remove(next)
            tabBackStack.add(next)
        }
        viewModel.selectTab(next)
    }

    LaunchedEffect(state.snackbarMessage) {
        val msg = state.snackbarMessage ?: return@LaunchedEffect
        snackbarHostState.showSnackbar(msg)
        viewModel.clearSnackbar()
    }

    // Gestion hiérarchique du bouton / geste Retour système Android :
    // 1. Ferme d'abord toute feuille modale ouverte (Profil, création Souvenir/Douceur/Tension)
    // 2. Remonte dans la pile d'onglets visités (tabBackStack)
    // 3. Sur la racine Cockpit : demande un second appui Retour sous 2 s avant de quitter proprement
    BackHandler(enabled = true) {
        when {
            profileSheetOpen -> profileSheetOpen = false
            openNewChallenge -> openNewChallenge = false
            openNewEvent -> openNewEvent = false
            openNewDispute -> openNewDispute = false
            tabBackStack.size > 1 -> {
                tabBackStack.removeAt(tabBackStack.lastIndex)
                viewModel.selectTab(tabBackStack.last())
            }
            state.selectedTab != CanonicalNavigation.defaultTab -> {
                tabBackStack.clear()
                tabBackStack.add(CanonicalNavigation.defaultTab)
                viewModel.selectTab(CanonicalNavigation.defaultTab)
            }
            else -> {
                val now = System.currentTimeMillis()
                if (now - lastRootBackAt < 2_000L) {
                    (context as? Activity)?.finish()
                } else {
                    lastRootBackAt = now
                    viewModel.showSnackbar("Appuie encore une fois sur Retour pour quitter")
                }
            }
        }
    }

    Scaffold(
        snackbarHost = { SnackbarHost(snackbarHostState) },
        topBar = {
            TopAppBar(
                title = {
                    Row(
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Text(
                            text = LovAndUpContract.BRAND_NAME,
                            fontWeight = FontWeight.SemiBold,
                        )
                        // Pastille discrète indiquant la synchro temps réel SSE active
                        Box(
                            modifier = Modifier
                                .size(8.dp)
                                .clip(CircleShape)
                                .background(
                                    if (state.isRealtimeConnected) MaterialTheme.colorScheme.tertiary
                                    else MaterialTheme.colorScheme.outline,
                                ),
                        )
                    }
                },
                actions = {
                    IconButton(onClick = { viewModel.refreshSnapshot(showIndicator = true) }) {
                        Icon(
                            imageVector = Icons.Rounded.Refresh,
                            contentDescription = "Synchroniser maintenant",
                        )
                    }
                    Surface(
                        color = MaterialTheme.colorScheme.surface,
                        shape = RoundedCornerShape(999.dp),
                        tonalElevation = 2.dp,
                        modifier = Modifier
                            .padding(end = 10.dp)
                            .clickable { profileSheetOpen = true },
                    ) {
                        Row(
                            modifier = Modifier.padding(start = 4.dp, end = 10.dp, top = 4.dp, bottom = 4.dp),
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            MemberAvatarBadge(state.activeMember?.emoji, state.activeMember?.color, size = 26.dp)
                            Text(
                                text = state.activeMember?.name ?: "Profil",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold,
                            )
                        }
                    }
                },
            )
        },
        floatingActionButton = {
            when (state.selectedTab) {
                TabId.GAMES -> ExtendedFloatingActionButton(
                    onClick = { openNewChallenge = true },
                    icon = { Icon(Icons.Rounded.Add, contentDescription = null) },
                    text = { Text("Demander") },
                )
                TabId.MOMENTS -> ExtendedFloatingActionButton(
                    onClick = { openNewEvent = true },
                    icon = { Icon(Icons.Rounded.Add, contentDescription = null) },
                    text = { Text("Souvenir") },
                )
                TabId.COACH -> ExtendedFloatingActionButton(
                    onClick = { openNewDispute = true },
                    icon = { Icon(Icons.Rounded.Add, contentDescription = null) },
                    text = { Text("Poser un sujet") },
                )
                TabId.PARTNERS -> ExtendedFloatingActionButton(
                    onClick = { triggerCouponDraw = true },
                    icon = { Icon(Icons.Rounded.Shuffle, contentDescription = null) },
                    text = { Text("Tirer un coupon") },
                )
                TabId.TODAY -> Unit
            }
        },
        bottomBar = {
            NavigationBar {
                CanonicalNavigation.tabs.filter { it.enabled }.forEach { tab ->
                    val selected = state.selectedTab == tab.id
                    val badge = badgeCount(state, tab.id)
                    NavigationBarItem(
                        selected = selected,
                        onClick = { navigateToTab(tab.id) },
                        label = { Text(tab.label, maxLines = 1) },
                        icon = {
                            BadgedBox(
                                badge = {
                                    if (badge > 0) {
                                        Badge { Text("$badge") }
                                    }
                                },
                            ) {
                                Icon(iconForTab(tab.id), contentDescription = tab.label)
                            }
                        },
                    )
                }
            }
        },
    ) { innerPadding ->
        Box(modifier = Modifier.padding(innerPadding)) {
            when (state.selectedTab) {
                TabId.TODAY -> CockpitScreen(state = state, viewModel = viewModel)
                TabId.GAMES -> DouceurScreen(
                    state = state,
                    viewModel = viewModel,
                    openCreateRequest = openNewChallenge,
                    onCreateSheetDismissed = { openNewChallenge = false },
                )
                TabId.MOMENTS -> MomentsScreen(
                    state = state,
                    viewModel = viewModel,
                    openCreateRequest = openNewEvent,
                    onCreateSheetDismissed = { openNewEvent = false },
                )
                TabId.COACH -> CoachScreen(
                    state = state,
                    viewModel = viewModel,
                    openCreateDispute = openNewDispute,
                    onCreateDisputeDismissed = { openNewDispute = false },
                )
                TabId.PARTNERS -> OffrirScreen(
                    state = state,
                    viewModel = viewModel,
                    triggerRandomDraw = triggerCouponDraw,
                    onRandomDrawHandled = { triggerCouponDraw = false },
                )
            }
        }
    }

    if (profileSheetOpen) {
        ProfileBottomSheet(
            state = state,
            viewModel = viewModel,
            onDismiss = { profileSheetOpen = false },
        )
    }
}

private fun iconForTab(tab: TabId): ImageVector = when (tab) {
    TabId.GAMES -> Icons.Rounded.AutoAwesome
    TabId.MOMENTS -> Icons.Rounded.CalendarMonth
    TabId.TODAY -> Icons.Rounded.Favorite
    TabId.COACH -> Icons.Rounded.VolunteerActivism
    TabId.PARTNERS -> Icons.Rounded.CardGiftcard
}

private fun badgeCount(state: AndroidUiState, tab: TabId): Int {
    val snap = state.snapshot ?: return 0
    val myId = state.user?.memberId ?: return 0
    return when (tab) {
        TabId.COACH -> snap.disputes.count { it.status.isActive }
        TabId.GAMES -> snap.truthDareChallenges.count {
            (it.toId == myId && it.status == TruthDareChallengeStatus.PENDING_ANSWER) ||
                (it.fromId == myId && it.status == TruthDareChallengeStatus.PENDING_VALIDATION)
        }
        TabId.PARTNERS -> snap.offeredCoupons.count {
            it.toId == myId && it.status == OfferedCouponStatus.PENDING
        }
        else -> 0
    }
}
