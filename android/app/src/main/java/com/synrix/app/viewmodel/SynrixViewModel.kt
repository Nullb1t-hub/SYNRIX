package com.synrix.app.viewmodel

import android.app.Application
import androidx.lifecycle.AndroidViewModel
import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.synrix.app.database.AiSettingsEntity
import com.synrix.app.database.AppDatabase
import com.synrix.app.database.LocalModelEntity
import com.synrix.app.database.ProjectEntity
import com.synrix.app.models.CloudAiProvider
import com.synrix.app.models.LocalAiModelOption
import com.synrix.app.models.NodeConnection
import com.synrix.app.models.PortSide
import com.synrix.app.models.RunningProcessItem
import com.synrix.app.models.SynrixCommandSimulator
import com.synrix.app.models.SynrixNavDestination
import com.synrix.app.models.SynrixNodeData
import com.synrix.app.models.SynrixProjectSerializer
import com.synrix.app.models.SynrixScreen
import com.synrix.app.models.WorkspaceMode
import com.synrix.app.models.snapToGridStep
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharingStarted
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.stateIn
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

/**
 * Единое UI-состояние рабочей среды SYNRIX.
 */
data class SynrixUiState(
    val currentScreen: SynrixScreen = SynrixScreen.DASHBOARD,
    val activeProjectId: Long? = null,
    val activeProjectName: String = "",
    val workspaceMode: WorkspaceMode = WorkspaceMode.NODES,
    val selectedMenuItem: SynrixNavDestination = SynrixNavDestination.NEW_SESSION,
    val nodes: List<SynrixNodeData> = SynrixProjectSerializer.defaultNodes(),
    val connections: List<NodeConnection> = emptyList(),
    val terminalHistory: List<String> = SynrixProjectSerializer.defaultTerminalHistory(),
    val terminalInput: String = "",
    // Имитация активных процессов для Running Tasks
    val runningTasks: List<RunningProcessItem> = SynrixProjectSerializer.defaultRunningTasks(),
    // Настройки Cloud AI (API)
    val cloudProvider: CloudAiProvider = CloudAiProvider.GEMINI,
    val apiKeyInput: String = "",
    val settingsSavedBanner: Boolean = false,
    // Настройки Local AI (Beta)
    val selectedLocalModel: LocalAiModelOption = LocalAiModelOption.PHI_3,
    val isDownloadingLocalModel: Boolean = false,
    val localDownloadProgress: Float = 0f,
    val downloadedModelNames: Set<String> = emptySet(),
    val isLocalModelPreferred: Boolean = false
)

/**
 * ViewModel приложения SYNRIX:
 * - Загружает проекты и настройки ИИ из Room [AppDatabase] при старте.
 * - Поддерживает переименование проектов, Pure Terminal, Running Tasks и автосохранение в onPause/onStop.
 */
class SynrixViewModel(application: Application) : AndroidViewModel(application) {

    private val database = AppDatabase.getInstance(application)
    private val projectDao = database.projectDao()
    private val aiSettingsDao = database.aiSettingsDao()
    private val localModelDao = database.localModelDao()

    private val _uiState = MutableStateFlow(SynrixUiState())
    val uiState: StateFlow<SynrixUiState> = _uiState.asStateFlow()

    val projects: StateFlow<List<ProjectEntity>> = projectDao
        .observeAllProjects()
        .stateIn(
            scope = viewModelScope,
            started = SharingStarted.WhileSubscribed(5_000),
            initialValue = emptyList()
        )

    private var downloadJob: Job? = null

    init {
        loadInitialDataFromDatabase()
    }

    private fun loadInitialDataFromDatabase() {
        viewModelScope.launch {
            withContext(Dispatchers.IO) {
                val existingProjects = projectDao.getAllProjectsOnce()
                if (existingProjects.isEmpty()) {
                    val initialNodes = SynrixProjectSerializer.defaultNodes()
                    val initialHistory = SynrixProjectSerializer.defaultTerminalHistory()
                    projectDao.upsertProject(
                        ProjectEntity(
                            name = "SYNRIX Starter",
                            lastModified = System.currentTimeMillis(),
                            terminalHistory = SynrixProjectSerializer.encodeTerminalHistory(initialHistory),
                            nodesData = SynrixProjectSerializer.encodeNodesData(initialNodes, emptyList())
                        )
                    )
                }

                val savedAi = aiSettingsDao.getSettingsOnce()
                if (savedAi != null) {
                    val provider = CloudAiProvider.entries.firstOrNull {
                        it.displayName.equals(savedAi.providerName, ignoreCase = true)
                    } ?: CloudAiProvider.GEMINI
                    _uiState.update {
                        it.copy(
                            cloudProvider = provider,
                            apiKeyInput = savedAi.apiKey,
                            isLocalModelPreferred = savedAi.isLocalModel
                        )
                    }
                }
            }

            localModelDao.observeModels().collect { models ->
                val downloaded = models.filter { it.isDownloaded }.map { it.modelName }.toSet()
                _uiState.update { it.copy(downloadedModelNames = downloaded) }
            }
        }
    }

    fun createNewProject(customName: String? = null) {
        viewModelScope.launch {
            persistActiveProjectSync()

            val currentCount = withContext(Dispatchers.IO) {
                projectDao.getAllProjectsOnce().size
            }
            val projectName = customName?.trim()?.takeIf { it.isNotEmpty() }
                ?: "SYNRIX Project #${currentCount + 1}"

            val defaultNodes = SynrixProjectSerializer.defaultNodes()
            val defaultHistory = SynrixProjectSerializer.defaultTerminalHistory()

            val newId = withContext(Dispatchers.IO) {
                projectDao.upsertProject(
                    ProjectEntity(
                        name = projectName,
                        lastModified = System.currentTimeMillis(),
                        terminalHistory = SynrixProjectSerializer.encodeTerminalHistory(defaultHistory),
                        nodesData = SynrixProjectSerializer.encodeNodesData(defaultNodes, emptyList())
                    )
                )
            }

            _uiState.update {
                it.copy(
                    currentScreen = SynrixScreen.WORKSPACE,
                    activeProjectId = newId,
                    activeProjectName = projectName,
                    workspaceMode = WorkspaceMode.NODES,
                    selectedMenuItem = SynrixNavDestination.NEW_SESSION,
                    nodes = defaultNodes,
                    connections = emptyList(),
                    terminalHistory = defaultHistory,
                    terminalInput = ""
                )
            }
        }
    }

    fun openProject(projectId: Long) {
        viewModelScope.launch {
            persistActiveProjectSync()

            val entity = withContext(Dispatchers.IO) {
                projectDao.getProjectById(projectId)
            } ?: return@launch

            val payload = SynrixProjectSerializer.decodeNodesData(entity.nodesData)
            val history = SynrixProjectSerializer.decodeTerminalHistory(entity.terminalHistory)

            _uiState.update {
                it.copy(
                    currentScreen = SynrixScreen.WORKSPACE,
                    activeProjectId = entity.id,
                    activeProjectName = entity.name,
                    workspaceMode = WorkspaceMode.NODES,
                    selectedMenuItem = SynrixNavDestination.NEW_SESSION,
                    nodes = payload.nodes,
                    connections = payload.connections,
                    terminalHistory = history,
                    terminalInput = ""
                )
            }
        }
    }

    /**
     * Переименовывает проект (с Дашборда или из рабочей области) и обновляет запись в Room.
     */
    fun renameProject(projectId: Long, newName: String) {
        val cleaned = newName.trim()
        if (cleaned.isEmpty()) return

        viewModelScope.launch {
            withContext(Dispatchers.IO) {
                val target = projectDao.getProjectById(projectId) ?: return@withContext
                projectDao.upsertProject(
                    target.copy(
                        name = cleaned,
                        lastModified = System.currentTimeMillis()
                    )
                )
            }
            if (_uiState.value.activeProjectId == projectId) {
                _uiState.update { it.copy(activeProjectName = cleaned) }
            }
        }
    }

    /**
     * Удаляет проект из Room (и сбрасывает активный ID, если удалён открытый проект).
     */
    fun deleteProject(projectId: Long) {
        viewModelScope.launch {
            withContext(Dispatchers.IO) {
                projectDao.deleteProjectById(projectId)
            }
            if (_uiState.value.activeProjectId == projectId) {
                _uiState.update {
                    it.copy(
                        activeProjectId = null,
                        activeProjectName = "",
                        currentScreen = SynrixScreen.DASHBOARD
                    )
                }
            }
        }
    }

    /**
     * Дублирует выбранный проект вместе со всеми нодами, связями и историей терминала.
     */
    fun duplicateProject(projectId: Long) {
        viewModelScope.launch {
            persistActiveProjectSync()
            withContext(Dispatchers.IO) {
                val source = projectDao.getProjectById(projectId) ?: return@withContext
                projectDao.upsertProject(
                    ProjectEntity(
                        name = "${source.name} (копия)",
                        lastModified = System.currentTimeMillis(),
                        terminalHistory = source.terminalHistory,
                        nodesData = source.nodesData
                    )
                )
            }
        }
    }

    fun saveCurrentProjectToDatabase() {
        viewModelScope.launch {
            persistActiveProjectSync()
        }
    }

    private suspend fun persistActiveProjectSync() {
        val state = _uiState.value
        val projectId = state.activeProjectId ?: return
        val encodedNodes = SynrixProjectSerializer.encodeNodesData(state.nodes, state.connections)
        val encodedHistory = SynrixProjectSerializer.encodeTerminalHistory(state.terminalHistory)

        withContext(Dispatchers.IO) {
            projectDao.upsertProject(
                ProjectEntity(
                    id = projectId,
                    name = state.activeProjectName.ifBlank { "SYNRIX Project" },
                    lastModified = System.currentTimeMillis(),
                    terminalHistory = encodedHistory,
                    nodesData = encodedNodes
                )
            )
        }
    }

    fun navigateToDashboard() {
        viewModelScope.launch {
            persistActiveProjectSync()
            _uiState.update {
                it.copy(
                    currentScreen = SynrixScreen.DASHBOARD,
                    settingsSavedBanner = false
                )
            }
        }
    }

    fun openAiSettings() {
        viewModelScope.launch {
            persistActiveProjectSync()
            _uiState.update {
                it.copy(
                    currentScreen = SynrixScreen.AI_SETTINGS,
                    selectedMenuItem = SynrixNavDestination.AI_ASSIST,
                    settingsSavedBanner = false
                )
            }
        }
    }

    fun returnFromSubscreen() {
        _uiState.update { state ->
            val targetScreen = if (state.activeProjectId != null) {
                SynrixScreen.WORKSPACE
            } else {
                SynrixScreen.DASHBOARD
            }
            state.copy(
                currentScreen = targetScreen,
                selectedMenuItem = SynrixNavDestination.NEW_SESSION,
                settingsSavedBanner = false
            )
        }
    }

    fun selectSidebarDestination(destination: SynrixNavDestination) {
        when (destination) {
            SynrixNavDestination.DASHBOARD -> navigateToDashboard()
            SynrixNavDestination.AI_ASSIST -> openAiSettings()
            SynrixNavDestination.PURE_TERMINAL -> {
                _uiState.update {
                    it.copy(
                        currentScreen = SynrixScreen.PURE_TERMINAL,
                        selectedMenuItem = SynrixNavDestination.PURE_TERMINAL
                    )
                }
            }
            SynrixNavDestination.RUNNING_TASKS -> {
                _uiState.update {
                    it.copy(
                        currentScreen = SynrixScreen.RUNNING_TASKS,
                        selectedMenuItem = SynrixNavDestination.RUNNING_TASKS
                    )
                }
            }
            SynrixNavDestination.NEW_SESSION -> {
                _uiState.update {
                    it.copy(
                        selectedMenuItem = SynrixNavDestination.NEW_SESSION,
                        workspaceMode = WorkspaceMode.NODES,
                        currentScreen = if (it.activeProjectId != null) SynrixScreen.WORKSPACE else SynrixScreen.DASHBOARD
                    )
                }
            }
        }
    }

    fun setWorkspaceMode(mode: WorkspaceMode) {
        _uiState.update {
            it.copy(
                workspaceMode = mode,
                selectedMenuItem = SynrixNavDestination.NEW_SESSION
            )
        }
    }

    // --- Операции с нодами ---

    fun addEmptyNode() {
        _uiState.update { state ->
            val nextIdx = state.nodes.size + 1
            val step = ((nextIdx - 2) % 3) + 1
            val newNode = SynrixNodeData(
                id = "node_${nextIdx}_${System.currentTimeMillis()}",
                title = "Node",
                code = "fun node$nextIdx() {\n    // Новый узел SYNRIX\n}",
                offsetX = (step - 1) * 40f,
                offsetY = step * 180f - 60f
            )
            state.copy(nodes = state.nodes + newNode)
        }
        saveCurrentProjectToDatabase()
    }

    fun moveNode(nodeId: String, dx: Float, dy: Float) {
        _uiState.update { state ->
            state.copy(
                nodes = state.nodes.map { node ->
                    if (node.id == nodeId) {
                        node.copy(offsetX = node.offsetX + dx, offsetY = node.offsetY + dy)
                    } else {
                        node
                    }
                }
            )
        }
    }

    /**
     * Примагничивает координаты ноды к ближайшему узлу точечной сетки (шаг 20dp)
     * после завершения перетаскивания и сохраняет проект в Room.
     */
    fun snapNodeToGrid(nodeId: String, gridStepPx: Float = 20f) {
        _uiState.update { state ->
            state.copy(
                nodes = state.nodes.map { node ->
                    if (node.id == nodeId) {
                        node.copy(
                            offsetX = snapToGridStep(node.offsetX, gridStepPx),
                            offsetY = snapToGridStep(node.offsetY, gridStepPx)
                        )
                    } else {
                        node
                    }
                }
            )
        }
        saveCurrentProjectToDatabase()
    }

    fun renameNode(nodeId: String, newTitle: String) {
        val cleaned = newTitle.trim().ifEmpty { "Node" }
        _uiState.update { state ->
            state.copy(
                nodes = state.nodes.map { node ->
                    if (node.id == nodeId) node.copy(title = cleaned) else node
                }
            )
        }
        saveCurrentProjectToDatabase()
    }

    fun updateNodeCode(nodeId: String, newCode: String) {
        _uiState.update { state ->
            state.copy(
                nodes = state.nodes.map { node ->
                    if (node.id == nodeId) node.copy(code = newCode) else node
                }
            )
        }
    }

    fun connectNodePorts(
        fromId: String,
        fromSide: PortSide,
        toId: String,
        toSide: PortSide
    ) {
        if (fromId == toId) return
        _uiState.update { state ->
            val duplicate = state.connections.any {
                (it.fromNodeId == fromId && it.fromSide == fromSide &&
                    it.toNodeId == toId && it.toSide == toSide) ||
                    (it.fromNodeId == toId && it.fromSide == toSide &&
                        it.toNodeId == fromId && it.toSide == fromSide)
            }
            if (duplicate) state else {
                val conn = NodeConnection(
                    id = "${fromId}_${fromSide}_to_${toId}_${toSide}",
                    fromNodeId = fromId,
                    fromSide = fromSide,
                    toNodeId = toId,
                    toSide = toSide
                )
                state.copy(connections = state.connections + conn)
            }
        }
        saveCurrentProjectToDatabase()
    }

    // --- Реальный CLI Терминал ---

    fun updateTerminalInput(text: String) {
        _uiState.update { it.copy(terminalInput = text) }
    }

    fun submitTerminalCommand() {
        val trimmed = _uiState.value.terminalInput.trim()
        val result = SynrixCommandSimulator.execute(trimmed, _uiState.value.nodes)

        _uiState.update { state ->
            val nextHistory = if (result.shouldClear) {
                emptyList()
            } else {
                val promptLine = "${SynrixCommandSimulator.PROMPT} $trimmed"
                (state.terminalHistory + promptLine + result.outputLines).takeLast(120)
            }
            state.copy(
                terminalHistory = nextHistory,
                terminalInput = ""
            )
        }
        saveCurrentProjectToDatabase()
    }

    /**
     * Эмулирует Ctrl+C в терминале (добавляет ^C к текущей строке и очищает ввод).
     */
    fun interruptTerminalInput() {
        _uiState.update { state ->
            val line = "${SynrixCommandSimulator.PROMPT} ${state.terminalInput}^C"
            state.copy(
                terminalHistory = (state.terminalHistory + line).takeLast(120),
                terminalInput = ""
            )
        }
    }

    /**
     * Эмулирует Ctrl+L или команду clear (очистка экрана терминала).
     */
    fun clearTerminalOutput() {
        _uiState.update { it.copy(terminalHistory = emptyList()) }
        saveCurrentProjectToDatabase()
    }

    fun toggleTaskRunning(pid: Int) {
        _uiState.update { state ->
            state.copy(
                runningTasks = state.runningTasks.map { task ->
                    if (task.pid == pid) task.copy(isRunning = !task.isRunning) else task
                }
            )
        }
    }

    // --- Настройки ИИ ---

    fun selectCloudProvider(provider: CloudAiProvider) {
        _uiState.update { it.copy(cloudProvider = provider, settingsSavedBanner = false) }
    }

    fun updateApiKeyInput(key: String) {
        _uiState.update { it.copy(apiKeyInput = key, settingsSavedBanner = false) }
    }

    fun saveCloudAiSettings() {
        val state = _uiState.value
        viewModelScope.launch {
            withContext(Dispatchers.IO) {
                aiSettingsDao.saveSettings(
                    AiSettingsEntity(
                        id = 1,
                        providerName = state.cloudProvider.displayName,
                        apiKey = state.apiKeyInput.trim(),
                        isLocalModel = false
                    )
                )
            }
            _uiState.update {
                it.copy(
                    isLocalModelPreferred = false,
                    settingsSavedBanner = true
                )
            }
        }
    }

    fun selectLocalModel(model: LocalAiModelOption) {
        _uiState.update { it.copy(selectedLocalModel = model) }
    }

    fun startLocalModelDownload() {
        if (_uiState.value.isDownloadingLocalModel) return
        val model = _uiState.value.selectedLocalModel

        downloadJob?.cancel()
        downloadJob = viewModelScope.launch {
            _uiState.update {
                it.copy(
                    isDownloadingLocalModel = true,
                    localDownloadProgress = 0.04f
                )
            }

            for (step in 1..20) {
                delay(120L)
                _uiState.update { it.copy(localDownloadProgress = step / 20f) }
            }

            withContext(Dispatchers.IO) {
                localModelDao.upsertModel(
                    LocalModelEntity(
                        id = model.name,
                        modelName = model.modelName,
                        isDownloaded = true,
                        sizeLabel = model.sizeLabel
                    )
                )
                val currentSettings = aiSettingsDao.getSettingsOnce()
                aiSettingsDao.saveSettings(
                    AiSettingsEntity(
                        id = 1,
                        providerName = currentSettings?.providerName ?: _uiState.value.cloudProvider.displayName,
                        apiKey = currentSettings?.apiKey ?: _uiState.value.apiKeyInput,
                        isLocalModel = true
                    )
                )
            }

            _uiState.update { state ->
                state.copy(
                    isDownloadingLocalModel = false,
                    localDownloadProgress = 1f,
                    isLocalModelPreferred = true,
                    downloadedModelNames = state.downloadedModelNames + model.modelName
                )
            }
        }
    }
}

class SynrixViewModelFactory(
    private val application: Application
) : ViewModelProvider.Factory {
    @Suppress("UNCHECKED_CAST")
    override fun <T : ViewModel> create(modelClass: Class<T>): T {
        if (modelClass.isAssignableFrom(SynrixViewModel::class.java)) {
            return SynrixViewModel(application) as T
        }
        throw IllegalArgumentException("Неизвестный класс ViewModel: ${modelClass.name}")
    }
}
