package com.synrix.app

import android.content.pm.ActivityInfo
import android.content.res.Configuration
import android.graphics.Color as AndroidColor
import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.SystemBarStyle
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.collectAsState
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalConfiguration
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleEventObserver
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.compose.LocalLifecycleOwner
import com.synrix.app.models.SynrixScreen
import com.synrix.app.screens.AiSettingsScreen
import com.synrix.app.screens.DashboardScreen
import com.synrix.app.screens.PureTerminalScreen
import com.synrix.app.screens.RunningTasksScreen
import com.synrix.app.screens.WorkspaceScreen
import com.synrix.app.ui.theme.SynrixGlassBackdrop
import com.synrix.app.ui.theme.SynrixTheme
import com.synrix.app.viewmodel.SynrixViewModel
import com.synrix.app.viewmodel.SynrixViewModelFactory

/**
 * Точка входа в приложение SYNRIX MVP.
 * Управляет реальным поворотом экрана (`requestedOrientation`),
 * жизненным циклом автосохранения в Room (`onPause`/`onStop`) и навигацией.
 */
class MainActivity : ComponentActivity() {

    private lateinit var synrixViewModel: SynrixViewModel

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        // По умолчанию запускаемся в портретной ориентации
        if (savedInstanceState == null) {
            requestedOrientation = ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
        }

        synrixViewModel = ViewModelProvider(
            this,
            SynrixViewModelFactory(application)
        )[SynrixViewModel::class.java]

        enableEdgeToEdge(
            statusBarStyle = SystemBarStyle.dark(AndroidColor.parseColor("#050810")),
            navigationBarStyle = SystemBarStyle.dark(AndroidColor.parseColor("#050810"))
        )

        setContent {
            SynrixTheme {
                SynrixAppRoot(
                    viewModel = synrixViewModel,
                    onToggleOrientation = { isCurrentlyLandscape ->
                        requestedOrientation = if (isCurrentlyLandscape) {
                            ActivityInfo.SCREEN_ORIENTATION_PORTRAIT
                        } else {
                            ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE
                        }
                    }
                )
            }
        }
    }

    override fun onPause() {
        super.onPause()
        if (::synrixViewModel.isInitialized) {
            synrixViewModel.saveCurrentProjectToDatabase()
        }
    }

    override fun onStop() {
        super.onStop()
        if (::synrixViewModel.isInitialized) {
            synrixViewModel.saveCurrentProjectToDatabase()
        }
    }
}

@Composable
fun SynrixAppRoot(
    viewModel: SynrixViewModel,
    onToggleOrientation: (Boolean) -> Unit
) {
    val uiState by viewModel.uiState.collectAsState()
    val projects by viewModel.projects.collectAsState()
    val lifecycleOwner = LocalLifecycleOwner.current
    val configuration = LocalConfiguration.current
    val isLandscape = configuration.orientation == Configuration.ORIENTATION_LANDSCAPE

    DisposableEffect(lifecycleOwner) {
        val observer = LifecycleEventObserver { _, event ->
            if (event == Lifecycle.Event.ON_PAUSE || event == Lifecycle.Event.ON_STOP) {
                viewModel.saveCurrentProjectToDatabase()
            }
        }
        lifecycleOwner.lifecycle.addObserver(observer)
        onDispose {
            lifecycleOwner.lifecycle.removeObserver(observer)
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        // Единый размытый тёмно-синий фон под стеклянными панелями
        SynrixGlassBackdrop(modifier = Modifier.fillMaxSize())

        AnimatedContent(
            targetState = uiState.currentScreen,
            transitionSpec = {
                fadeIn(tween(200)) togetherWith fadeOut(tween(150))
            },
            label = "SynrixScreenRouter"
        ) { screen ->
            when (screen) {
                SynrixScreen.DASHBOARD -> {
                    DashboardScreen(
                        projects = projects,
                        onOpenProject = viewModel::openProject,
                        onRenameProject = viewModel::renameProject,
                        onDuplicateProject = viewModel::duplicateProject,
                        onDeleteProject = viewModel::deleteProject,
                        onCreateProject = { viewModel.createNewProject() },
                        onOpenAiSettings = viewModel::openAiSettings
                    )
                }

                SynrixScreen.WORKSPACE -> {
                    WorkspaceScreen(
                        projectId = uiState.activeProjectId,
                        projectName = uiState.activeProjectName,
                        workspaceMode = uiState.workspaceMode,
                        selectedMenuItem = uiState.selectedMenuItem,
                        nodes = uiState.nodes,
                        connections = uiState.connections,
                        terminalHistory = uiState.terminalHistory,
                        terminalInput = uiState.terminalInput,
                        isLandscape = isLandscape,
                        onToggleOrientation = { onToggleOrientation(isLandscape) },
                        onBackToDashboard = viewModel::navigateToDashboard,
                        onRenameActiveProject = { newName ->
                            uiState.activeProjectId?.let { id ->
                                viewModel.renameProject(id, newName)
                            }
                        },
                        onSelectDestination = viewModel::selectSidebarDestination,
                        onSelectWorkspaceMode = viewModel::setWorkspaceMode,
                        onAddEmptyNode = viewModel::addEmptyNode,
                        onMoveNode = viewModel::moveNode,
                        onSnapNode = viewModel::snapNodeToGrid,
                        onRenameNode = viewModel::renameNode,
                        onUpdateNodeCode = viewModel::updateNodeCode,
                        onConnectPorts = viewModel::connectNodePorts,
                        onTerminalInputChange = viewModel::updateTerminalInput,
                        onSubmitTerminalCommand = viewModel::submitTerminalCommand,
                        onInterruptTerminal = viewModel::interruptTerminalInput,
                        onClearTerminal = viewModel::clearTerminalOutput
                    )
                }

                SynrixScreen.PURE_TERMINAL -> {
                    PureTerminalScreen(
                        history = uiState.terminalHistory,
                        input = uiState.terminalInput,
                        onInputChange = viewModel::updateTerminalInput,
                        onSubmitCommand = viewModel::submitTerminalCommand,
                        onInterruptTerminal = viewModel::interruptTerminalInput,
                        onClearTerminal = viewModel::clearTerminalOutput,
                        onToggleOrientation = { onToggleOrientation(isLandscape) },
                        onExitPureTerminal = viewModel::returnFromSubscreen
                    )
                }

                SynrixScreen.RUNNING_TASKS -> {
                    RunningTasksScreen(
                        tasks = uiState.runningTasks,
                        onToggleTask = viewModel::toggleTaskRunning,
                        onBack = viewModel::returnFromSubscreen
                    )
                }

                SynrixScreen.AI_SETTINGS -> {
                    AiSettingsScreen(
                        cloudProvider = uiState.cloudProvider,
                        apiKeyInput = uiState.apiKeyInput,
                        settingsSavedBanner = uiState.settingsSavedBanner,
                        selectedLocalModel = uiState.selectedLocalModel,
                        isDownloadingLocalModel = uiState.isDownloadingLocalModel,
                        localDownloadProgress = uiState.localDownloadProgress,
                        downloadedModelNames = uiState.downloadedModelNames,
                        onBack = viewModel::returnFromSubscreen,
                        onSelectCloudProvider = viewModel::selectCloudProvider,
                        onApiKeyChange = viewModel::updateApiKeyInput,
                        onSaveCloudSettings = viewModel::saveCloudAiSettings,
                        onSelectLocalModel = viewModel::selectLocalModel,
                        onDownloadLocalModel = viewModel::startLocalModelDownload
                    )
                }
            }
        }
    }
}
