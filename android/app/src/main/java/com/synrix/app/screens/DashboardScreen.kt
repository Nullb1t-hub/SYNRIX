package com.synrix.app.screens

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.KeyboardArrowRight
import androidx.compose.material.icons.outlined.Add
import androidx.compose.material.icons.outlined.ContentCopy
import androidx.compose.material.icons.outlined.DeleteOutline
import androidx.compose.material.icons.outlined.Edit
import androidx.compose.material.icons.outlined.Folder
import androidx.compose.material.icons.outlined.SmartToy
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.synrix.app.database.ProjectEntity
import com.synrix.app.models.SynrixProjectSerializer
import com.synrix.app.ui.theme.SynrixColors
import com.synrix.app.ui.theme.SynrixGlassBrushes
import com.synrix.app.ui.theme.synrixGlass
import com.synrix.app.ui.theme.synrixShimmerBlue
import java.text.SimpleDateFormat
import java.util.Date
import java.util.Locale
import kotlin.math.roundToInt

/**
 * Главный экран SYNRIX — Дашборд проектов ("SYNRIX PROJECTS") в стиле Glassmorphism.
 * Поддерживает открытие, переименование, создание, а также свайп карточки влево
 * для отображения кнопок "Дублировать" и "Удалить".
 */
@Composable
fun DashboardScreen(
    projects: List<ProjectEntity>,
    onOpenProject: (Long) -> Unit,
    onRenameProject: (Long, String) -> Unit,
    onDuplicateProject: (Long) -> Unit,
    onDeleteProject: (Long) -> Unit,
    onCreateProject: () -> Unit,
    onOpenAiSettings: () -> Unit,
    modifier: Modifier = Modifier
) {
    val dateFormatter = remember {
        SimpleDateFormat("dd.MM.yyyy · HH:mm", Locale("ru"))
    }
    var projectToRename by remember { mutableStateOf<ProjectEntity?>(null) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(Color.Transparent)
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(horizontal = 20.dp, vertical = 16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.End,
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(
                onClick = onOpenAiSettings,
                modifier = Modifier
                    .size(40.dp)
                    .synrixGlass(shape = RoundedCornerShape(10.dp))
            ) {
                Icon(
                    imageVector = Icons.Outlined.SmartToy,
                    contentDescription = "Настройки ИИ (AI Assist)",
                    tint = SynrixColors.TextSecondary
                )
            }
        }

        Text(
            text = "SYNRIX PROJECTS",
            style = MaterialTheme.typography.displaySmall.copy(
                fontSize = 24.sp,
                fontWeight = FontWeight.Bold,
                letterSpacing = 2.sp
            ),
            color = SynrixColors.TextPrimary,
            textAlign = TextAlign.Center,
            modifier = Modifier
                .fillMaxWidth()
                .padding(top = 10.dp, bottom = 24.dp)
        )

        if (projects.isEmpty()) {
            Box(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = "Проектов пока нет.\nНажмите \"Создать проект\", чтобы начать.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = SynrixColors.TextMuted,
                    textAlign = TextAlign.Center
                )
            }
        } else {
            LazyColumn(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxWidth(),
                contentPadding = PaddingValues(bottom = 16.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                items(projects, key = { it.id }) { project ->
                    val parsedNodes = remember(project.nodesData) {
                        SynrixProjectSerializer.decodeNodesData(project.nodesData).nodes.size
                    }
                    SwipeableProjectDashboardCard(
                        title = project.name,
                        formattedDate = dateFormatter.format(Date(project.lastModified)),
                        nodesCount = parsedNodes,
                        onOpen = { onOpenProject(project.id) },
                        onRenameClick = { projectToRename = project },
                        onDuplicateClick = { onDuplicateProject(project.id) },
                        onDeleteClick = { onDeleteProject(project.id) }
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        // Кнопка создания проекта с переливающимся градиентом #06091D -> #0C1139
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp)
                .synrixShimmerBlue(shape = RoundedCornerShape(14.dp))
                .clickable(onClick = onCreateProject),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.Center
        ) {
            Icon(
                imageVector = Icons.Outlined.Add,
                contentDescription = null,
                tint = SynrixColors.TextPrimary,
                modifier = Modifier.size(20.dp)
            )
            Spacer(modifier = Modifier.width(8.dp))
            Text(
                text = "Создать проект",
                style = MaterialTheme.typography.titleMedium.copy(
                    fontSize = 15.sp,
                    fontWeight = FontWeight.SemiBold
                ),
                color = SynrixColors.TextPrimary
            )
        }
    }

    // Диалоговое окно для смены имени проекта
    projectToRename?.let { target ->
        RenameProjectDialog(
            initialName = target.name,
            onDismiss = { projectToRename = null },
            onConfirm = { updatedName ->
                onRenameProject(target.id, updatedName)
                projectToRename = null
            }
        )
    }
}

/**
 * Карточка проекта с поддержкой свайпа влево:
 * открывает кнопки "Дублировать" и "Удалить" под карточкой.
 */
@Composable
private fun SwipeableProjectDashboardCard(
    title: String,
    formattedDate: String,
    nodesCount: Int,
    onOpen: () -> Unit,
    onRenameClick: () -> Unit,
    onDuplicateClick: () -> Unit,
    onDeleteClick: () -> Unit
) {
    val density = LocalDensity.current
    val revealWidthPx = with(density) { 176.dp.toPx() }
    var rawOffsetX by remember { mutableFloatStateOf(0f) }
    var isDragging by remember { mutableStateOf(false) }

    val animatedOffsetX by animateFloatAsState(
        targetValue = rawOffsetX,
        animationSpec = spring(),
        label = "SwipeCardOffset"
    )
    val activeOffsetX = if (isDragging) rawOffsetX else animatedOffsetX

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .clip(RoundedCornerShape(14.dp))
    ) {
        // Фоновая панель действий, открывающаяся при свайпе влево (скрыта в покое, чтобы не просвечивать сквозь стекло)
        Row(
            modifier = Modifier
                .matchParentSize()
                .alpha(if (activeOffsetX < -2f) 1f else 0f)
                .padding(start = 12.dp),
            horizontalArrangement = Arrangement.End,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(
                modifier = Modifier
                    .width(84.dp)
                    .fillMaxHeight()
                    .synrixShimmerBlue(shape = RoundedCornerShape(12.dp))
                    .clickable {
                        rawOffsetX = 0f
                        onDuplicateClick()
                    },
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center
            ) {
                Icon(
                    imageVector = Icons.Outlined.ContentCopy,
                    contentDescription = "Дублировать",
                    tint = SynrixColors.TextPrimary,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Дублировать",
                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                    color = SynrixColors.TextPrimary
                )
            }

            Spacer(modifier = Modifier.width(6.dp))

            Column(
                modifier = Modifier
                    .width(82.dp)
                    .fillMaxHeight()
                    .clip(RoundedCornerShape(12.dp))
                    .background(SynrixColors.DangerRed.copy(alpha = 0.22f))
                    .border(1.dp, SynrixColors.DangerRed.copy(alpha = 0.55f), RoundedCornerShape(12.dp))
                    .clickable {
                        rawOffsetX = 0f
                        onDeleteClick()
                    },
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.Center
            ) {
                Icon(
                    imageVector = Icons.Outlined.DeleteOutline,
                    contentDescription = "Удалить",
                    tint = Color(0xFFFCA5A5),
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "Удалить",
                    style = MaterialTheme.typography.labelSmall.copy(fontSize = 10.sp),
                    color = Color(0xFFFCA5A5)
                )
            }
        }

        // Передняя стеклянная карточка проекта
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .offset { IntOffset(activeOffsetX.roundToInt(), 0) }
                .draggable(
                    orientation = Orientation.Horizontal,
                    state = rememberDraggableState { delta ->
                        rawOffsetX = (rawOffsetX + delta).coerceIn(-revealWidthPx, 0f)
                    },
                    onDragStarted = { isDragging = true },
                    onDragStopped = {
                        isDragging = false
                        rawOffsetX = if (rawOffsetX < -revealWidthPx * 0.35f) -revealWidthPx else 0f
                    }
                )
                .synrixGlass(shape = RoundedCornerShape(14.dp))
                .clickable {
                    if (rawOffsetX < -10f) {
                        rawOffsetX = 0f
                    } else {
                        onOpen()
                    }
                }
                .padding(horizontal = 16.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically
        ) {
            Box(
                modifier = Modifier
                    .size(40.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(SynrixColors.CodeBlockBg)
                    .border(1.dp, SynrixColors.GlassBorder, RoundedCornerShape(10.dp)),
                contentAlignment = Alignment.Center
            ) {
                Icon(
                    imageVector = Icons.Outlined.Folder,
                    contentDescription = null,
                    tint = SynrixColors.TextSecondary,
                    modifier = Modifier.size(20.dp)
                )
            }

            Spacer(modifier = Modifier.width(14.dp))

            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold
                    ),
                    color = SynrixColors.TextPrimary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = "$formattedDate  ·  Нод: $nodesCount",
                    style = MaterialTheme.typography.labelSmall,
                    color = SynrixColors.TextMuted,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            // Иконка карандаша для переименования проекта
            IconButton(
                onClick = onRenameClick,
                modifier = Modifier.size(36.dp)
            ) {
                Icon(
                    imageVector = Icons.Outlined.Edit,
                    contentDescription = "Переименовать проект",
                    tint = SynrixColors.TextSecondary,
                    modifier = Modifier.size(17.dp)
                )
            }

            Icon(
                imageVector = Icons.AutoMirrored.Outlined.KeyboardArrowRight,
                contentDescription = "Открыть проект",
                tint = SynrixColors.TextMuted
            )
        }
    }
}

/**
 * Диалоговое окно переименования проекта в стиле Glassmorphism.
 */
@Composable
fun RenameProjectDialog(
    initialName: String,
    onDismiss: () -> Unit,
    onConfirm: (String) -> Unit
) {
    var draftName by remember(initialName) { mutableStateOf(initialName) }

    AlertDialog(
        onDismissRequest = onDismiss,
        containerColor = Color(0xEB06091D),
        titleContentColor = SynrixColors.TextPrimary,
        textContentColor = SynrixColors.TextSecondary,
        shape = RoundedCornerShape(16.dp),
        modifier = Modifier.border(1.dp, SynrixColors.GlassBorder, RoundedCornerShape(16.dp)),
        title = {
            Text(
                text = "Переименовать проект",
                style = MaterialTheme.typography.titleMedium.copy(
                    fontSize = 16.sp,
                    fontWeight = FontWeight.SemiBold
                )
            )
        },
        text = {
            OutlinedTextField(
                value = draftName,
                onValueChange = { draftName = it },
                singleLine = true,
                label = {
                    Text(
                        text = "Название проекта",
                        style = MaterialTheme.typography.labelSmall,
                        color = SynrixColors.TextMuted
                    )
                },
                textStyle = MaterialTheme.typography.bodyMedium.copy(color = SynrixColors.TextPrimary),
                colors = OutlinedTextFieldDefaults.colors(
                    focusedBorderColor = SynrixColors.GlassBorderActive,
                    unfocusedBorderColor = SynrixColors.GlassBorder,
                    focusedContainerColor = SynrixColors.CodeBlockBg,
                    unfocusedContainerColor = SynrixColors.CodeBlockBg
                ),
                modifier = Modifier.fillMaxWidth()
            )
        },
        confirmButton = {
            Button(
                onClick = {
                    if (draftName.trim().isNotEmpty()) {
                        onConfirm(draftName.trim())
                    }
                },
                colors = ButtonDefaults.buttonColors(
                    containerColor = SynrixColors.GradientBlueEnd,
                    contentColor = SynrixColors.TextPrimary
                ),
                shape = RoundedCornerShape(8.dp)
            ) {
                Text("Сохранить", style = MaterialTheme.typography.labelSmall)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Отмена", style = MaterialTheme.typography.labelSmall, color = SynrixColors.TextMuted)
            }
        }
    )
}
