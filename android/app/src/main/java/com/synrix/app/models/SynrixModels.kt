package com.synrix.app.models

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.AddBox
import androidx.compose.material.icons.outlined.FolderOpen
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.SmartToy
import androidx.compose.material.icons.outlined.Terminal
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.vector.ImageVector
import org.json.JSONArray
import org.json.JSONObject

/**
 * Верхнеуровневые экраны навигации SYNRIX MVP:
 * Дашборд -> Рабочая область -> Чистый терминал -> Активные задачи -> Настройки ИИ.
 */
enum class SynrixScreen {
    DASHBOARD,
    WORKSPACE,
    PURE_TERMINAL,
    RUNNING_TASKS,
    AI_SETTINGS
}

/**
 * Режимы рабочей области внутри проекта.
 */
enum class WorkspaceMode {
    TERMINAL,
    NODES
}

/**
 * Обновлённые пункты бокового меню SYNRIX (без Visual Tree и Knowledge Base).
 */
enum class SynrixNavDestination(
    val id: String,
    val title: String,
    val icon: ImageVector,
    val shortcut: String? = null
) {
    DASHBOARD(
        id = "dashboard",
        title = "Все проекты",
        icon = Icons.Outlined.FolderOpen
    ),
    NEW_SESSION(
        id = "new_session",
        title = "New Session",
        icon = Icons.Outlined.AddBox,
        shortcut = "⌘ N"
    ),
    PURE_TERMINAL(
        id = "pure_terminal",
        title = "Pure Terminal",
        icon = Icons.Outlined.Terminal
    ),
    RUNNING_TASKS(
        id = "running_tasks",
        title = "Running Tasks",
        icon = Icons.Outlined.Memory
    ),
    AI_ASSIST(
        id = "ai_assist",
        title = "AI Assist",
        icon = Icons.Outlined.SmartToy
    )
}

/**
 * Имитация активного процесса для раздела Running Tasks.
 */
data class RunningProcessItem(
    val pid: Int,
    val name: String,
    val command: String,
    val cpuUsage: String,
    val memoryUsage: String,
    val isRunning: Boolean = true
)

/**
 * Облачные провайдеры для плитки "Cloud AI (API)".
 */
enum class CloudAiProvider(val displayName: String) {
    OPENAI("OpenAI"),
    GEMINI("Gemini"),
    DEEPSEEK("DeepSeek")
}

/**
 * Локальные модели для плитки "Local AI (Beta)".
 */
enum class LocalAiModelOption(val modelName: String, val sizeLabel: String) {
    PHI_3("Phi-3", "2.3 GB"),
    LLAMA_3("Llama-3", "4.7 GB")
}

enum class PortSide {
    LEFT,
    RIGHT
}

data class SynrixNodeData(
    val id: String,
    val title: String,
    val code: String,
    val offsetX: Float = 0f,
    val offsetY: Float = 0f
)

data class NodeConnection(
    val id: String,
    val fromNodeId: String,
    val fromSide: PortSide,
    val toNodeId: String,
    val toSide: PortSide
)

data class PendingPortAnchor(
    val nodeId: String,
    val side: PortSide,
    val originInCanvas: Offset
)

data class ProjectNodesPayload(
    val nodes: List<SynrixNodeData>,
    val connections: List<NodeConnection>
)

data class TerminalExecutionResult(
    val outputLines: List<String>,
    val shouldClear: Boolean = false
)

/**
 * Округляет координату к ближайшему узлу сетки с заданным шагом (по умолчанию 20dp).
 */
fun snapToGridStep(value: Float, step: Float = 20f): Float {
    if (step <= 0f) return value
    return kotlin.math.round(value / step) * step
}

/**
 * Локальный имитатор команд консоли для UX реального терминала (`user@synrix:~$ _`).
 */
object SynrixCommandSimulator {
    const val PROMPT = "user@synrix:~$"

    private val knownCommands = listOf(
        "ls",
        "cat main.kt",
        "pwd",
        "whoami",
        "uname -a",
        "echo ",
        "help",
        "clear"
    )

    /**
     * Автодополнение текущей строки по нажатию спецклавиши TAB.
     */
    fun autocomplete(currentInput: String): String {
        val trimmed = currentInput.trimStart()
        if (trimmed.isEmpty()) return "$currentInput  "
        val match = knownCommands.firstOrNull {
            it.startsWith(trimmed, ignoreCase = true) && it != trimmed
        }
        return match ?: "$currentInput  "
    }

    /**
     * Извлекает ранее введённые пользователем команды из истории вывода для навигации ↑/↓.
     */
    fun extractSubmittedCommands(history: List<String>): List<String> {
        val prefix = "$PROMPT "
        return history
            .filter { it.startsWith(prefix) }
            .map { it.removePrefix(prefix).trim() }
            .filter { it.isNotEmpty() }
    }

    fun execute(rawCommand: String, nodes: List<SynrixNodeData>): TerminalExecutionResult {
        val trimmed = rawCommand.trim()
        if (trimmed.isEmpty()) {
            return TerminalExecutionResult(emptyList())
        }
        val lower = trimmed.lowercase()

        return when {
            lower == "clear" -> TerminalExecutionResult(emptyList(), shouldClear = true)
            lower == "ls" || lower.startsWith("ls ") -> {
                TerminalExecutionResult(listOf("main.kt    build.gradle"))
            }
            lower == "pwd" -> {
                TerminalExecutionResult(listOf("/home/user/synrix/project"))
            }
            lower == "whoami" -> {
                TerminalExecutionResult(listOf("user"))
            }
            lower == "uname" || lower == "uname -a" -> {
                TerminalExecutionResult(listOf("Linux synrix-proot 6.6.0-android #1 SMP aarch64 GNU/Linux"))
            }
            lower == "cat main.kt" -> {
                val mainCode = nodes.firstOrNull()?.code ?: "fun main() {}"
                TerminalExecutionResult(mainCode.lines())
            }
            lower.startsWith("echo ") -> {
                val echoed = trimmed.removePrefix("echo ").trim().removeSurrounding("\"").removeSurrounding("'")
                TerminalExecutionResult(listOf(echoed))
            }
            lower == "help" -> {
                TerminalExecutionResult(
                    listOf(
                        "Доступные команды:",
                        "  ls          — список файлов проекта",
                        "  cat main.kt — содержимое главного узла",
                        "  pwd         — текущий каталог",
                        "  whoami      — текущий пользователь",
                        "  uname -a    — информация о среде Proot",
                        "  clear       — очистить экран терминала"
                    )
                )
            }
            else -> {
                val binary = trimmed.substringBefore(' ')
                TerminalExecutionResult(listOf("bash: $binary: команда не найдена (введите help)"))
            }
        }
    }
}

object SynrixProjectSerializer {

    fun defaultNodes(): List<SynrixNodeData> = listOf(
        SynrixNodeData(
            id = "node_main",
            title = "Main Code",
            code = "fun main() {\n    println(\"Hello SYNRIX\")\n}",
            offsetX = 0f,
            offsetY = 0f
        )
    )

    fun defaultTerminalHistory(): List<String> = listOf(
        "SYNRIX Proot Shell v0.3 [aarch64-linux-android]",
        "Введите 'help' или 'ls' для проверки окружения."
    )

    fun defaultRunningTasks(): List<RunningProcessItem> = listOf(
        RunningProcessItem(1042, "proot-distro", "/bin/bash --login", "1.8%", "42 MB", true),
        RunningProcessItem(1188, "synrix-kotlinc", "kotlinc-daemon --jvm", "0.4%", "118 MB", true),
        RunningProcessItem(1204, "room-wal-sync", "sqlite3 wal_checkpoint", "0.1%", "14 MB", true),
        RunningProcessItem(1310, "kotlin-lsp", "language-server --stdio", "0.9%", "86 MB", true)
    )

    fun encodeNodesData(
        nodes: List<SynrixNodeData>,
        connections: List<NodeConnection>
    ): String {
        val root = JSONObject()
        val nodesArray = JSONArray()
        nodes.forEach { node ->
            nodesArray.put(
                JSONObject().apply {
                    put("id", node.id)
                    put("title", node.title)
                    put("code", node.code)
                    put("offsetX", node.offsetX.toDouble())
                    put("offsetY", node.offsetY.toDouble())
                }
            )
        }

        val connectionsArray = JSONArray()
        connections.forEach { conn ->
            connectionsArray.put(
                JSONObject().apply {
                    put("id", conn.id)
                    put("fromNodeId", conn.fromNodeId)
                    put("fromSide", conn.fromSide.name)
                    put("toNodeId", conn.toNodeId)
                    put("toSide", conn.toSide.name)
                }
            )
        }

        root.put("nodes", nodesArray)
        root.put("connections", connectionsArray)
        return root.toString()
    }

    fun decodeNodesData(json: String): ProjectNodesPayload {
        if (json.isBlank()) {
            return ProjectNodesPayload(defaultNodes(), emptyList())
        }
        return try {
            val trimmed = json.trim()
            val nodesList = mutableListOf<SynrixNodeData>()
            val connectionsList = mutableListOf<NodeConnection>()

            if (trimmed.startsWith("[")) {
                val arr = JSONArray(trimmed)
                for (i in 0 until arr.length()) {
                    nodesList.add(parseNode(arr.getJSONObject(i), i))
                }
            } else {
                val root = JSONObject(trimmed)
                val nodesArr = root.optJSONArray("nodes") ?: JSONArray()
                for (i in 0 until nodesArr.length()) {
                    nodesList.add(parseNode(nodesArr.getJSONObject(i), i))
                }
                val connArr = root.optJSONArray("connections") ?: JSONArray()
                for (i in 0 until connArr.length()) {
                    val obj = connArr.getJSONObject(i)
                    val fromSide = runCatching {
                        PortSide.valueOf(obj.optString("fromSide", PortSide.RIGHT.name))
                    }.getOrDefault(PortSide.RIGHT)
                    val toSide = runCatching {
                        PortSide.valueOf(obj.optString("toSide", PortSide.LEFT.name))
                    }.getOrDefault(PortSide.LEFT)
                    connectionsList.add(
                        NodeConnection(
                            id = obj.optString("id", "edge_$i"),
                            fromNodeId = obj.optString("fromNodeId"),
                            fromSide = fromSide,
                            toNodeId = obj.optString("toNodeId"),
                            toSide = toSide
                        )
                    )
                }
            }

            if (nodesList.isEmpty()) {
                ProjectNodesPayload(defaultNodes(), emptyList())
            } else {
                ProjectNodesPayload(nodesList, connectionsList)
            }
        } catch (_: Exception) {
            ProjectNodesPayload(defaultNodes(), emptyList())
        }
    }

    private fun parseNode(obj: JSONObject, index: Int): SynrixNodeData = SynrixNodeData(
        id = obj.optString("id", "node_$index"),
        title = obj.optString("title", "Node"),
        code = obj.optString("code", ""),
        offsetX = obj.optDouble("offsetX", 0.0).toFloat(),
        offsetY = obj.optDouble("offsetY", 0.0).toFloat()
    )

    fun encodeTerminalHistory(lines: List<String>): String {
        val arr = JSONArray()
        lines.forEach { arr.put(it) }
        return arr.toString()
    }

    fun decodeTerminalHistory(raw: String): List<String> {
        if (raw.isBlank()) return defaultTerminalHistory()
        return try {
            val arr = JSONArray(raw)
            val result = mutableListOf<String>()
            for (i in 0 until arr.length()) {
                result.add(arr.getString(i))
            }
            result.ifEmpty { defaultTerminalHistory() }
        } catch (_: Exception) {
            raw.lines().filter { it.isNotBlank() }.ifEmpty { defaultTerminalHistory() }
        }
    }
}
