package com.synrix.app.screens

import androidx.compose.animation.AnimatedContent
import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateIntOffsetAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.spring
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.slideInVertically
import androidx.compose.animation.slideOutVertically
import androidx.compose.animation.togetherWith
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.detectDragGestures
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.detectTransformGestures
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.filled.ScreenRotation
import androidx.compose.material.icons.outlined.AccountTree
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.Menu
import androidx.compose.material.icons.outlined.Terminal
import androidx.compose.material3.DrawerValue
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalDrawerSheet
import androidx.compose.material3.ModalNavigationDrawer
import androidx.compose.material3.Text
import androidx.compose.material3.rememberDrawerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.hapticfeedback.HapticFeedbackType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInParent
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalHapticFeedback
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.synrix.app.models.NodeConnection
import com.synrix.app.models.PendingPortAnchor
import com.synrix.app.models.PortSide
import com.synrix.app.models.SynrixNavDestination
import com.synrix.app.models.SynrixNodeData
import com.synrix.app.models.WorkspaceMode
import com.synrix.app.ui.theme.SynrixColors
import com.synrix.app.ui.theme.SynrixGlassBrushes
import com.synrix.app.ui.theme.synrixGlass
import com.synrix.app.ui.theme.synrixShimmerBlue
import kotlinx.coroutines.launch
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.roundToInt

/**
 * Рабочая область проекта SYNRIX в стиле выразительного матового стекла (#06091D -> #0C1139):
 * - Бесконечное полотно для нод с Pinch-to-Zoom (0.5f..2.0f), Pan и Snap-to-Grid (20dp).
 * - Тактильная отдача (HapticFeedbackType.LongPress) при перетаскивании ноды и смене режима.
 * - Классический CLI-терминал с панелью спецклавиш над клавиатурой.
 */
@Composable
fun WorkspaceScreen(
    projectId: Long?,
    projectName: String,
    workspaceMode: WorkspaceMode,
    selectedMenuItem: SynrixNavDestination,
    nodes: List<SynrixNodeData>,
    connections: List<NodeConnection>,
    terminalHistory: List<String>,
    terminalInput: String,
    isLandscape: Boolean,
    onToggleOrientation: () -> Unit,
    onBackToDashboard: () -> Unit,
    onRenameActiveProject: (String) -> Unit,
    onSelectDestination: (SynrixNavDestination) -> Unit,
    onSelectWorkspaceMode: (WorkspaceMode) -> Unit,
    onAddEmptyNode: () -> Unit,
    onMoveNode: (String, Float, Float) -> Unit,
    onSnapNode: (String, Float) -> Unit,
    onRenameNode: (String, String) -> Unit,
    onUpdateNodeCode: (String, String) -> Unit,
    onConnectPorts: (String, PortSide, String, PortSide) -> Unit,
    onTerminalInputChange: (String) -> Unit,
    onSubmitTerminalCommand: () -> Unit,
    onInterruptTerminal: () -> Unit,
    onClearTerminal: () -> Unit,
    modifier: Modifier = Modifier
) {
    val drawerState = rememberDrawerState(initialValue = DrawerValue.Closed)
    val coroutineScope = rememberCoroutineScope()
    var showRenameDialog by remember { mutableStateOf(false) }

    val mainContent: @Composable (Modifier, Boolean) -> Unit = { contentModifier, showMenuBtn ->
        Column(
            modifier = contentModifier
                .fillMaxSize()
                .background(Color.Transparent)
        ) {
            // Стеклянная верхняя панель: Меню, Проекты, Название + Карандаш, и одна иконка ScreenRotation
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .statusBarsPadding()
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    modifier = Modifier.weight(1f),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    if (showMenuBtn) {
                        IconButton(
                            onClick = { coroutineScope.launch { drawerState.open() } },
                            modifier = Modifier
                                .size(38.dp)
                                .synrixGlass(shape = RoundedCornerShape(10.dp))
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.Menu,
                                contentDescription = "Открыть меню SYNRIX",
                                tint = SynrixColors.TextSecondary
                            )
                        }
                    }

                    Row(
                        modifier = Modifier
                            .synrixGlass(shape = RoundedCornerShape(10.dp))
                            .clickable(onClick = onBackToDashboard)
                            .padding(horizontal = 10.dp, vertical = 8.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                            contentDescription = null,
                            tint = SynrixColors.TextSecondary,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "Проекты",
                            style = MaterialTheme.typography.labelSmall,
                            color = SynrixColors.TextSecondary
                        )
                    }

                    Text(
                        text = projectName,
                        style = MaterialTheme.typography.titleMedium,
                        color = SynrixColors.TextPrimary,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                        modifier = Modifier.weight(1f, fill = false)
                    )

                    if (projectId != null) {
                        IconButton(
                            onClick = { showRenameDialog = true },
                            modifier = Modifier.size(32.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Outlined.Edit,
                                contentDescription = "Переименовать проект",
                                tint = SynrixColors.TextMuted,
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                }

                IconButton(
                    onClick = onToggleOrientation,
                    modifier = Modifier
                        .size(38.dp)
                        .synrixGlass(shape = RoundedCornerShape(10.dp))
                ) {
                    Icon(
                        imageVector = Icons.Default.ScreenRotation,
                        contentDescription = "Повернуть экран",
                        tint = SynrixColors.TextSecondary,
                        modifier = Modifier.size(19.dp)
                    )
                }
            }

            AnimatedContent(
                targetState = workspaceMode,
                transitionSpec = {
                    (fadeIn(tween(220)) + slideInVertically(tween(220)) { it / 28 }) togetherWith
                        (fadeOut(tween(160)) + slideOutVertically(tween(160)) { -it / 28 })
                },
                label = "WorkspaceModeTransition",
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth()
            ) { mode ->
                when (mode) {
                    WorkspaceMode.TERMINAL -> {
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .imePadding()
                                .padding(horizontal = 14.dp, vertical = 4.dp)
                        ) {
                            RealCliTerminalView(
                                history = terminalHistory,
                                input = terminalInput,
                                onInputChange = onTerminalInputChange,
                                onSubmitCommand = onSubmitTerminalCommand,
                                onInterruptTerminal = onInterruptTerminal,
                                onClearTerminal = onClearTerminal,
                                glassFrame = true,
                                modifier = Modifier.fillMaxSize()
                            )
                        }
                    }

                    WorkspaceMode.NODES -> {
                        SynrixNodesCanvasView(
                            nodes = nodes,
                            connections = connections,
                            onMoveNode = onMoveNode,
                            onSnapNode = onSnapNode,
                            onUpdateNodeTitle = onRenameNode,
                            onUpdateNodeCode = onUpdateNodeCode,
                            onConnectPorts = onConnectPorts,
                            modifier = Modifier.fillMaxSize()
                        )
                    }
                }
            }

            // Нижняя стеклянная панель переключения режимов с тактильной отдачей
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .navigationBarsPadding()
                    .padding(bottom = 14.dp, top = 8.dp),
                contentAlignment = Alignment.Center
            ) {
                BottomGlassModeSwitcherBar(
                    currentMode = workspaceMode,
                    onSelectMode = onSelectWorkspaceMode,
                    onAddNodeClick = onAddEmptyNode
                )
            }
        }
    }

    if (isLandscape) {
        Row(
            modifier = modifier
                .fillMaxSize()
                .background(Color.Transparent)
        ) {
            SynrixCompactIconRail(
                destinations = SynrixNavDestination.entries,
                selectedMenuItem = selectedMenuItem,
                onSelectDestination = onSelectDestination
            )
            mainContent(Modifier.weight(1f), false)
        }
    } else {
        ModalNavigationDrawer(
            drawerState = drawerState,
            scrimColor = SynrixColors.Scrim,
            drawerContent = {
                SynrixSidebarSheet(
                    destinations = SynrixNavDestination.entries,
                    selectedMenuItem = selectedMenuItem,
                    projectName = projectName,
                    onRenameProjectClick = { showRenameDialog = true },
                    onSelectDestination = { dest ->
                        onSelectDestination(dest)
                        coroutineScope.launch { drawerState.close() }
                    }
                )
            }
        ) {
            mainContent(Modifier.fillMaxSize(), true)
        }
    }

    if (showRenameDialog) {
        RenameProjectDialog(
            initialName = projectName,
            onDismiss = { showRenameDialog = false },
            onConfirm = { newName ->
                onRenameActiveProject(newName)
                showRenameDialog = false
            }
        )
    }
}

/**
 * Бесконечное пространство нодов с Pinch-to-Zoom (0.5f..2.0f), Pan (панорамирование)
 * и привязкой к узлам 20dp-сетки при отпускании ноды.
 */
@Composable
private fun SynrixNodesCanvasView(
    nodes: List<SynrixNodeData>,
    connections: List<NodeConnection>,
    onMoveNode: (String, Float, Float) -> Unit,
    onSnapNode: (String, Float) -> Unit,
    onUpdateNodeTitle: (String, String) -> Unit,
    onUpdateNodeCode: (String, String) -> Unit,
    onConnectPorts: (String, PortSide, String, PortSide) -> Unit,
    modifier: Modifier = Modifier
) {
    val density = LocalDensity.current
    val gridStepPx = with(density) { 20.dp.toPx() }
    val nodeBounds = remember { mutableMapOf<String, Pair<Offset, IntSize>>() }
    var pendingAnchor by remember { mutableStateOf<PendingPortAnchor?>(null) }
    var dragLineEnd by remember { mutableStateOf<Offset?>(null) }

    var canvasScale by remember { mutableFloatStateOf(1f) }
    var canvasPan by remember { mutableStateOf(Offset.Zero) }

    Box(
        modifier = modifier
            .fillMaxSize()
            .clipToBounds()
            // Жесты Pinch-to-Zoom и панорамирования бесконечного полотна
            .pointerInput(Unit) {
                detectTransformGestures { _, pan, zoom, _ ->
                    val nextScale = (canvasScale * zoom).coerceIn(0.5f, 2.0f)
                    canvasScale = nextScale
                    canvasPan += pan
                }
            }
    ) {
        // Бесконечная точечная сетка 20dp, синхронизированная с масштабом и панорамированием
        InfiniteDotGridBackground(
            pan = canvasPan,
            scale = canvasScale,
            modifier = Modifier.fillMaxSize()
        )

        // Масштабируемый и панорамируемый контейнер с линиями связей и карточками нод
        Box(
            modifier = Modifier
                .fillMaxSize()
                .graphicsLayer(
                    scaleX = canvasScale,
                    scaleY = canvasScale,
                    translationX = canvasPan.x,
                    translationY = canvasPan.y
                )
        ) {
            GraphConnectionsCanvas(
                nodes = nodes,
                connections = connections,
                nodeBounds = nodeBounds,
                pendingAnchor = pendingAnchor,
                dragLineEnd = dragLineEnd,
                modifier = Modifier.fillMaxSize()
            )

            Box(
                modifier = Modifier.fillMaxSize(),
                contentAlignment = Alignment.Center
            ) {
                nodes.forEach { node ->
                    GraphNodeCard(
                        node = node,
                        activeAnchorSide = if (pendingAnchor?.nodeId == node.id) {
                            pendingAnchor?.side
                        } else {
                            null
                        },
                        onBoundsChanged = { topLeft, size ->
                            nodeBounds[node.id] = topLeft to size
                        },
                        onDrag = { dx, dy -> onMoveNode(node.id, dx, dy) },
                        onDragEndSnap = { onSnapNode(node.id, gridStepPx) },
                        onRename = { title -> onUpdateNodeTitle(node.id, title) },
                        onCodeChange = { code -> onUpdateNodeCode(node.id, code) },
                        onPortTap = { side ->
                            val portPos = computePortOffset(nodeBounds[node.id], side)
                            val currentAnchor = pendingAnchor
                            if (currentAnchor == null) {
                                pendingAnchor = PendingPortAnchor(node.id, side, portPos)
                            } else if (currentAnchor.nodeId == node.id && currentAnchor.side == side) {
                                pendingAnchor = null
                            } else {
                                onConnectPorts(
                                    currentAnchor.nodeId,
                                    currentAnchor.side,
                                    node.id,
                                    side
                                )
                                pendingAnchor = null
                            }
                        },
                        onPortDragStart = { side ->
                            val portPos = computePortOffset(nodeBounds[node.id], side)
                            pendingAnchor = PendingPortAnchor(node.id, side, portPos)
                            dragLineEnd = portPos
                        },
                        onPortDrag = { delta ->
                            dragLineEnd = (dragLineEnd ?: Offset.Zero) + delta
                        },
                        onPortDragEnd = {
                            val endPoint = dragLineEnd
                            val anchor = pendingAnchor
                            if (anchor != null && endPoint != null) {
                                val target = findNearestPort(
                                    point = endPoint,
                                    excludeNodeId = anchor.nodeId,
                                    nodeBounds = nodeBounds,
                                    thresholdPx = 48f
                                )
                                if (target != null) {
                                    onConnectPorts(
                                        anchor.nodeId,
                                        anchor.side,
                                        target.first,
                                        target.second
                                    )
                                }
                            }
                            pendingAnchor = null
                            dragLineEnd = null
                        }
                    )
                }
            }
        }

        // Индикатор масштаба и сброс камеры по нажатию
        Row(
            modifier = Modifier
                .align(Alignment.TopEnd)
                .padding(12.dp)
                .synrixGlass(shape = RoundedCornerShape(10.dp))
                .clickable {
                    canvasScale = 1f
                    canvasPan = Offset.Zero
                }
                .padding(horizontal = 10.dp, vertical = 6.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "${(canvasScale * 100).roundToInt()}%",
                style = MaterialTheme.typography.labelSmall,
                color = SynrixColors.TextSecondary
            )
        }
    }
}

private fun computePortOffset(bounds: Pair<Offset, IntSize>?, side: PortSide): Offset {
    if (bounds == null) return Offset.Zero
    val (topLeft, size) = bounds
    val y = topLeft.y + size.height / 2f
    val x = when (side) {
        PortSide.LEFT -> topLeft.x
        PortSide.RIGHT -> topLeft.x + size.width
    }
    return Offset(x, y)
}

private fun findNearestPort(
    point: Offset,
    excludeNodeId: String,
    nodeBounds: Map<String, Pair<Offset, IntSize>>,
    thresholdPx: Float
): Pair<String, PortSide>? {
    var bestMatch: Pair<String, PortSide>? = null
    var minDistance = thresholdPx

    nodeBounds.forEach { (nodeId, bounds) ->
        if (nodeId == excludeNodeId) return@forEach
        PortSide.entries.forEach { side ->
            val portCenter = computePortOffset(bounds, side)
            val distance = (portCenter - point).getDistance()
            if (distance <= minDistance) {
                minDistance = distance
                bestMatch = nodeId to side
            }
        }
    }
    return bestMatch
}

@Composable
private fun GraphConnectionsCanvas(
    nodes: List<SynrixNodeData>,
    connections: List<NodeConnection>,
    nodeBounds: Map<String, Pair<Offset, IntSize>>,
    pendingAnchor: PendingPortAnchor?,
    dragLineEnd: Offset?,
    modifier: Modifier = Modifier
) {
    @Suppress("UNUSED_EXPRESSION")
    nodes.size

    Canvas(modifier = modifier) {
        val strokeWidthPx = 2.dp.toPx()

        fun drawQuadraticEdge(start: Offset, end: Offset, color: Color) {
            val midX = (start.x + end.x) / 2f
            val midY = (start.y + end.y) / 2f
            val horizontalOffset = max(abs(end.x - start.x) * 0.25f, 24.dp.toPx())
            val control = Offset(if (end.x >= start.x) midX else midX + horizontalOffset, start.y)

            val path = Path().apply {
                moveTo(start.x, start.y)
                quadraticBezierTo(control.x, control.y, midX, midY)
                quadraticBezierTo(2f * midX - control.x, end.y, end.x, end.y)
            }
            drawPath(
                path = path,
                color = color,
                style = Stroke(width = strokeWidthPx, cap = StrokeCap.Round)
            )
        }

        connections.forEach { conn ->
            val fromBounds = nodeBounds[conn.fromNodeId]
            val toBounds = nodeBounds[conn.toNodeId]
            if (fromBounds != null && toBounds != null) {
                drawQuadraticEdge(
                    computePortOffset(fromBounds, conn.fromSide),
                    computePortOffset(toBounds, conn.toSide),
                    SynrixColors.EdgeLineColor
                )
            }
        }

        if (pendingAnchor != null && dragLineEnd != null) {
            drawQuadraticEdge(
                pendingAnchor.originInCanvas,
                dragLineEnd,
                SynrixColors.TextSecondary
            )
        }
    }
}

/**
 * Бесконечная точечная сетка 20dp с фазовым сдвигом под панорамирование и масштабирование.
 */
@Composable
private fun InfiniteDotGridBackground(
    pan: Offset,
    scale: Float,
    modifier: Modifier = Modifier
) {
    val density = LocalDensity.current
    val baseSpacingPx = with(density) { 20.dp.toPx() }
    val baseDotRadiusPx = with(density) { 0.95.dp.toPx() }

    Canvas(modifier = modifier) {
        val step = (baseSpacingPx * scale).coerceAtLeast(6f)
        val dotRadius = (baseDotRadiusPx * scale).coerceIn(0.6f, 2.0f)

        val originX = size.width / 2f + pan.x
        val originY = size.height / 2f + pan.y

        var startX = originX % step
        if (startX < 0f) startX += step
        var startY = originY % step
        if (startY < 0f) startY += step

        var x = startX
        while (x <= size.width) {
            var y = startY
            while (y <= size.height) {
                drawCircle(
                    color = SynrixColors.DotGridColor,
                    radius = dotRadius,
                    center = Offset(x, y)
                )
                y += step
            }
            x += step
        }
    }
}

@Composable
private fun GraphNodeCard(
    node: SynrixNodeData,
    activeAnchorSide: PortSide?,
    onBoundsChanged: (Offset, IntSize) -> Unit,
    onDrag: (Float, Float) -> Unit,
    onDragEndSnap: () -> Unit,
    onRename: (String) -> Unit,
    onCodeChange: (String) -> Unit,
    onPortTap: (PortSide) -> Unit,
    onPortDragStart: (PortSide) -> Unit,
    onPortDrag: (Offset) -> Unit,
    onPortDragEnd: () -> Unit
) {
    val haptic = LocalHapticFeedback.current
    var isDragging by remember(node.id) { mutableStateOf(false) }
    var isEditingTitle by remember(node.id) { mutableStateOf(false) }
    var titleDraft by remember(node.id, node.title) { mutableStateOf(node.title) }
    var isEditingCode by remember(node.id) { mutableStateOf(false) }
    var codeDraft by remember(node.id, node.code) { mutableStateOf(node.code) }

    // Плавное примагничивание к узлам сетки 20dp при отпускании ноды
    val animatedOffset by animateIntOffsetAsState(
        targetValue = IntOffset(node.offsetX.roundToInt(), node.offsetY.roundToInt()),
        animationSpec = if (isDragging) snap() else spring(stiffness = Spring.StiffnessMediumLow),
        label = "NodeSnapOffset"
    )

    val isNodeActive = isDragging || isEditingTitle || isEditingCode || activeAnchorSide != null

    Box(
        modifier = Modifier
            .offset { animatedOffset }
            .onGloballyPositioned { coords ->
                onBoundsChanged(coords.positionInParent(), coords.size)
            }
            .padding(horizontal = 9.dp)
    ) {
        Box(
            modifier = Modifier
                .width(272.dp)
                .synrixGlass(shape = RoundedCornerShape(14.dp), active = isNodeActive)
                .pointerInput(node.id) {
                    detectDragGestures(
                        onDragStart = {
                            isDragging = true
                            // Тактильная отдача при начале перетаскивания ноды
                            haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                        },
                        onDrag = { change, dragAmount ->
                            change.consume()
                            onDrag(dragAmount.x, dragAmount.y)
                        },
                        onDragEnd = {
                            isDragging = false
                            onDragEndSnap()
                        },
                        onDragCancel = {
                            isDragging = false
                            onDragEndSnap()
                        }
                    )
                }
        ) {
            Column(modifier = Modifier.padding(14.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    if (isEditingTitle) {
                        BasicTextField(
                            value = titleDraft,
                            onValueChange = { titleDraft = it },
                            singleLine = true,
                            textStyle = MaterialTheme.typography.titleMedium.copy(
                                color = SynrixColors.TextPrimary
                            ),
                            cursorBrush = SolidColor(SynrixColors.TextPrimary),
                            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                            keyboardActions = KeyboardActions(
                                onDone = {
                                    onRename(titleDraft.trim().ifEmpty { "Node" })
                                    isEditingTitle = false
                                }
                            ),
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(6.dp))
                                .background(SynrixColors.CodeBlockBg)
                                .border(1.dp, SynrixColors.GlassBorderActive, RoundedCornerShape(6.dp))
                                .padding(horizontal = 8.dp, vertical = 4.dp)
                        )
                    } else {
                        Text(
                            text = node.title,
                            style = MaterialTheme.typography.titleMedium,
                            color = SynrixColors.TextPrimary,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                            modifier = Modifier
                                .weight(1f)
                                .clip(RoundedCornerShape(6.dp))
                                .clickable {
                                    titleDraft = node.title
                                    isEditingTitle = true
                                }
                                .padding(horizontal = 4.dp, vertical = 4.dp)
                        )
                    }

                    if (isEditingCode) {
                        Text(
                            text = "Готово",
                            style = MaterialTheme.typography.labelSmall,
                            color = SynrixColors.TextPrimary,
                            modifier = Modifier
                                .synrixShimmerBlue(shape = RoundedCornerShape(6.dp))
                                .clickable {
                                    onCodeChange(codeDraft)
                                    isEditingCode = false
                                }
                                .padding(horizontal = 8.dp, vertical = 4.dp)
                        )
                    }
                }

                Spacer(modifier = Modifier.height(10.dp))

                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .clip(RoundedCornerShape(10.dp))
                        .background(SynrixColors.CodeBlockBg)
                        .border(
                            width = 1.dp,
                            color = if (isEditingCode) SynrixColors.GlassBorderActive else SynrixColors.BorderHairline,
                            shape = RoundedCornerShape(10.dp)
                        )
                        .pointerInput(node.id) {
                            detectTapGestures(
                                onDoubleTap = {
                                    codeDraft = node.code
                                    isEditingCode = true
                                }
                            )
                        }
                        .padding(horizontal = 10.dp, vertical = 8.dp)
                ) {
                    if (isEditingCode) {
                        BasicTextField(
                            value = codeDraft,
                            onValueChange = { updated ->
                                codeDraft = updated
                                onCodeChange(updated)
                            },
                            textStyle = MaterialTheme.typography.bodyMedium.copy(
                                fontSize = 12.sp,
                                lineHeight = 18.sp,
                                color = SynrixColors.TextPrimary
                            ),
                            cursorBrush = SolidColor(SynrixColors.TextPrimary),
                            modifier = Modifier.fillMaxWidth()
                        )
                    } else {
                        Text(
                            text = node.code,
                            style = MaterialTheme.typography.bodyMedium.copy(
                                fontSize = 12.sp,
                                lineHeight = 18.sp
                            ),
                            color = SynrixColors.TextSecondary,
                            maxLines = 6,
                            overflow = TextOverflow.Ellipsis
                        )
                    }
                }
            }
        }

        NodeConnectorPort(
            isActive = activeAnchorSide == PortSide.LEFT,
            modifier = Modifier
                .align(Alignment.CenterStart)
                .offset(x = (-9).dp),
            onTap = { onPortTap(PortSide.LEFT) },
            onDragStart = { onPortDragStart(PortSide.LEFT) },
            onDrag = onPortDrag,
            onDragEnd = onPortDragEnd
        )

        NodeConnectorPort(
            isActive = activeAnchorSide == PortSide.RIGHT,
            modifier = Modifier
                .align(Alignment.CenterEnd)
                .offset(x = 9.dp),
            onTap = { onPortTap(PortSide.RIGHT) },
            onDragStart = { onPortDragStart(PortSide.RIGHT) },
            onDrag = onPortDrag,
            onDragEnd = onPortDragEnd
        )
    }
}

@Composable
private fun NodeConnectorPort(
    isActive: Boolean,
    modifier: Modifier = Modifier,
    onTap: () -> Unit,
    onDragStart: () -> Unit,
    onDrag: (Offset) -> Unit,
    onDragEnd: () -> Unit
) {
    Box(
        modifier = modifier
            .size(18.dp)
            .clip(CircleShape)
            .background(
                if (isActive) SynrixGlassBrushes.blueActionGradient
                else SynrixGlassBrushes.cardGradient
            )
            .border(
                width = 1.dp,
                color = if (isActive) SynrixColors.TextPrimary else SynrixColors.GlassBorder,
                shape = CircleShape
            )
            .pointerInput(Unit) {
                detectTapGestures(onTap = { onTap() })
            }
            .pointerInput(Unit) {
                detectDragGestures(
                    onDragStart = { onDragStart() },
                    onDrag = { change, dragAmount ->
                        change.consume()
                        onDrag(dragAmount)
                    },
                    onDragEnd = { onDragEnd() },
                    onDragCancel = { onDragEnd() }
                )
            }
    )
}

@Composable
private fun BottomGlassModeSwitcherBar(
    currentMode: WorkspaceMode,
    onSelectMode: (WorkspaceMode) -> Unit,
    onAddNodeClick: () -> Unit
) {
    val haptic = LocalHapticFeedback.current

    Row(
        modifier = Modifier
            .synrixGlass(shape = RoundedCornerShape(14.dp))
            .padding(6.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        ModeSwitcherTab(
            title = "Терминал",
            icon = Icons.Outlined.Terminal,
            selected = currentMode == WorkspaceMode.TERMINAL,
            onClick = {
                if (currentMode != WorkspaceMode.TERMINAL) {
                    haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                    onSelectMode(WorkspaceMode.TERMINAL)
                }
            }
        )

        ModeSwitcherTab(
            title = "Ноды",
            icon = Icons.Outlined.AccountTree,
            selected = currentMode == WorkspaceMode.NODES,
            onClick = {
                if (currentMode != WorkspaceMode.NODES) {
                    haptic.performHapticFeedback(HapticFeedbackType.LongPress)
                    onSelectMode(WorkspaceMode.NODES)
                }
            }
        )

        if (currentMode == WorkspaceMode.NODES) {
            Row(
                modifier = Modifier
                    .synrixShimmerBlue(shape = RoundedCornerShape(10.dp))
                    .clickable(onClick = onAddNodeClick)
                    .padding(horizontal = 12.dp, vertical = 9.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = Icons.Outlined.Add,
                    contentDescription = "Добавить Ноду",
                    tint = SynrixColors.TextPrimary,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(4.dp))
                Text(
                    text = "Нода",
                    style = MaterialTheme.typography.bodyMedium.copy(fontWeight = FontWeight.Medium),
                    color = SynrixColors.TextPrimary
                )
            }
        }
    }
}

@Composable
private fun ModeSwitcherTab(
    title: String,
    icon: ImageVector,
    selected: Boolean,
    onClick: () -> Unit
) {
    val tabShape = RoundedCornerShape(10.dp)
    Row(
        modifier = Modifier
            .then(
                if (selected) {
                    Modifier.synrixShimmerBlue(shape = tabShape)
                } else {
                    Modifier
                        .clip(tabShape)
                        .background(Color.Transparent)
                        .border(1.dp, SynrixColors.BorderHairline, tabShape)
                }
            )
            .clickable(onClick = onClick)
            .padding(horizontal = 12.dp, vertical = 9.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Icon(
            imageVector = icon,
            contentDescription = title,
            tint = if (selected) SynrixColors.TextPrimary else SynrixColors.TextSecondary,
            modifier = Modifier.size(16.dp)
        )
        Spacer(modifier = Modifier.width(6.dp))
        Text(
            text = title,
            style = MaterialTheme.typography.bodyMedium.copy(
                fontWeight = if (selected) FontWeight.SemiBold else FontWeight.Normal
            ),
            color = if (selected) SynrixColors.TextPrimary else SynrixColors.TextSecondary
        )
    }
}

@Composable
private fun SynrixCompactIconRail(
    destinations: List<SynrixNavDestination>,
    selectedMenuItem: SynrixNavDestination,
    onSelectDestination: (SynrixNavDestination) -> Unit
) {
    Column(
        modifier = Modifier
            .width(68.dp)
            .fillMaxHeight()
            .background(SynrixGlassBrushes.panelGradient)
            .border(1.dp, SynrixColors.BorderHairline)
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(vertical = 16.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Text(
            text = "SX",
            style = MaterialTheme.typography.titleLarge.copy(
                fontSize = 18.sp,
                fontWeight = FontWeight.Bold
            ),
            color = SynrixColors.TextPrimary
        )

        Spacer(modifier = Modifier.height(20.dp))

        destinations.forEach { destination ->
            val selected = destination == selectedMenuItem
            Box(
                modifier = Modifier
                    .padding(vertical = 4.dp)
                    .size(44.dp)
                    .synrixGlass(shape = RoundedCornerShape(10.dp), active = selected)
                    .clickable { onSelectDestination(destination) },
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = destination.icon,
                    contentDescription = destination.title,
                    tint = if (selected) SynrixColors.TextPrimary else SynrixColors.TextSecondary,
                    modifier = Modifier.size(20.dp)
                )
            }
        }
    }
}

@Composable
private fun SynrixSidebarSheet(
    destinations: List<SynrixNavDestination>,
    selectedMenuItem: SynrixNavDestination,
    projectName: String,
    onRenameProjectClick: () -> Unit,
    onSelectDestination: (SynrixNavDestination) -> Unit
) {
    ModalDrawerSheet(
        drawerContainerColor = Color(0xCC06091D),
        drawerContentColor = SynrixColors.TextPrimary,
        drawerShape = RoundedCornerShape(topEnd = 16.dp, bottomEnd = 16.dp),
        modifier = Modifier
            .width(284.dp)
            .fillMaxHeight()
            .border(
                width = 1.dp,
                color = SynrixColors.GlassBorder,
                shape = RoundedCornerShape(topEnd = 16.dp, bottomEnd = 16.dp)
            )
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 20.dp)
        ) {
            Text(
                text = "SYNRIX",
                style = MaterialTheme.typography.displaySmall,
                modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp)
            )

            // Активный проект с кнопкой карандаша для переименования прямо из бокового меню
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 8.dp)
                    .synrixGlass(shape = RoundedCornerShape(10.dp))
                    .padding(horizontal = 12.dp, vertical = 8.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = projectName,
                    style = MaterialTheme.typography.labelSmall,
                    color = SynrixColors.TextPrimary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.weight(1f)
                )
                IconButton(
                    onClick = onRenameProjectClick,
                    modifier = Modifier.size(28.dp)
                ) {
                    Icon(
                        imageVector = Icons.Outlined.Edit,
                        contentDescription = "Переименовать проект",
                        tint = SynrixColors.TextSecondary,
                        modifier = Modifier.size(15.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                destinations.forEach { destination ->
                    val selected = destination == selectedMenuItem
                    val shape = RoundedCornerShape(10.dp)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .then(
                                if (selected) {
                                    Modifier.synrixShimmerBlue(shape = shape)
                                } else {
                                    Modifier
                                        .clip(shape)
                                        .background(Color.Transparent)
                                }
                            )
                            .clickable { onSelectDestination(destination) }
                            .padding(horizontal = 12.dp, vertical = 10.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Icon(
                            imageVector = destination.icon,
                            contentDescription = null,
                            tint = if (selected) SynrixColors.TextPrimary else SynrixColors.TextSecondary,
                            modifier = Modifier.size(18.dp)
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Text(
                            text = destination.title,
                            style = MaterialTheme.typography.bodyMedium.copy(
                                fontWeight = if (selected) FontWeight.Medium else FontWeight.Normal
                            ),
                            color = if (selected) SynrixColors.TextPrimary else SynrixColors.TextSecondary,
                            modifier = Modifier.weight(1f),
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis
                        )
                        if (destination.shortcut != null) {
                            Text(
                                text = destination.shortcut,
                                style = MaterialTheme.typography.labelSmall,
                                color = SynrixColors.TextMuted
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(20.dp))
            HorizontalDivider(thickness = 1.dp, color = SynrixColors.BorderHairline)
        }
    }
}
