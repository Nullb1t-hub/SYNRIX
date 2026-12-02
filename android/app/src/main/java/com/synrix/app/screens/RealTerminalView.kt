package com.synrix.app.screens

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.ime
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.filled.ScreenRotation
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.focus.onFocusChanged
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.input.key.Key
import androidx.compose.ui.input.key.KeyEventType
import androidx.compose.ui.input.key.key
import androidx.compose.ui.input.key.onPreviewKeyEvent
import androidx.compose.ui.input.key.type
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.text.TextRange
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.TextFieldValue
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.synrix.app.models.SynrixCommandSimulator
import com.synrix.app.ui.theme.SynrixColors
import com.synrix.app.ui.theme.SynrixGlassBrushes
import com.synrix.app.ui.theme.synrixGlass
import com.synrix.app.ui.theme.synrixShimmerBlue

/**
 * Классический моноширинный CLI-терминал (`user@synrix:~$ _`) с тонкой панелью
 * спецклавиш (`ESC`, `TAB`, `CTRL`, `↑`, `↓`, `←`, `→`) прямо над клавиатурой.
 */
@Composable
fun RealCliTerminalView(
    history: List<String>,
    input: String,
    onInputChange: (String) -> Unit,
    onSubmitCommand: () -> Unit,
    onInterruptTerminal: () -> Unit,
    onClearTerminal: () -> Unit,
    modifier: Modifier = Modifier,
    glassFrame: Boolean = true
) {
    val scrollState = rememberScrollState()
    val focusRequester = remember { FocusRequester() }
    val interactionSource = remember { MutableInteractionSource() }
    val density = LocalDensity.current

    var isInputFocused by remember { mutableStateOf(false) }
    var isCtrlActive by remember { mutableStateOf(false) }
    var historyCursor by remember { mutableIntStateOf(-1) }
    var textFieldValue by remember {
        mutableStateOf(TextFieldValue(text = input, selection = TextRange(input.length)))
    }

    // Синхронизируем внешние изменения строки ввода (например, очистка после Enter)
    LaunchedEffect(input) {
        if (textFieldValue.text != input) {
            textFieldValue = TextFieldValue(text = input, selection = TextRange(input.length))
        }
    }

    val submittedCommands = remember(history) {
        SynrixCommandSimulator.extractSubmittedCommands(history)
    }

    val isKeyboardOpen = WindowInsets.ime.getBottom(density) > 0
    val showSpecialKeysBar = isKeyboardOpen || isInputFocused

    // Плавное мигание классического курсора `_`
    val infiniteTransition = rememberInfiniteTransition(label = "CliCursorBlink")
    val cursorAlpha by infiniteTransition.animateFloat(
        initialValue = 1f,
        targetValue = 0f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 520),
            repeatMode = RepeatMode.Reverse
        ),
        label = "CursorAlpha"
    )

    LaunchedEffect(history.size, input) {
        scrollState.animateScrollTo(scrollState.maxValue)
    }

    Column(
        modifier = modifier
            .then(
                if (glassFrame) {
                    Modifier.synrixGlass(shape = RoundedCornerShape(14.dp))
                } else {
                    Modifier.background(SynrixColors.Background)
                }
            )
    ) {
        Box(
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
                .clickable(
                    interactionSource = interactionSource,
                    indication = null
                ) {
                    focusRequester.requestFocus()
                }
                .padding(16.dp)
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .verticalScroll(scrollState),
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                history.forEach { line ->
                    val isPrompt = line.startsWith(SynrixCommandSimulator.PROMPT)
                    Text(
                        text = line,
                        style = MaterialTheme.typography.bodyMedium.copy(
                            fontFamily = FontFamily.Monospace,
                            fontSize = 13.sp,
                            lineHeight = 20.sp
                        ),
                        color = if (isPrompt) SynrixColors.TextPrimary else SynrixColors.TextSecondary
                    )
                }

                // Активная строка ввода команды `user@synrix:~$ <текст>_`
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 4.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Text(
                        text = "${SynrixCommandSimulator.PROMPT} ",
                        style = MaterialTheme.typography.bodyMedium.copy(
                            fontFamily = FontFamily.Monospace,
                            fontWeight = FontWeight.SemiBold,
                            fontSize = 13.sp
                        ),
                        color = SynrixColors.TerminalPrompt
                    )

                    Box(modifier = Modifier.weight(1f)) {
                        BasicTextField(
                            value = textFieldValue,
                            onValueChange = { updated ->
                                val raw = updated.text
                                if (isCtrlActive && raw.length > input.length) {
                                    val lastChar = raw.lastOrNull()?.lowercaseChar()
                                    isCtrlActive = false
                                    when (lastChar) {
                                        'c' -> {
                                            historyCursor = -1
                                            onInterruptTerminal()
                                            return@BasicTextField
                                        }
                                        'l' -> {
                                            onClearTerminal()
                                            return@BasicTextField
                                        }
                                    }
                                }

                                if (raw.contains('\n')) {
                                    val cleaned = raw.replace("\n", "")
                                    textFieldValue = TextFieldValue(cleaned, TextRange(cleaned.length))
                                    onInputChange(cleaned)
                                    historyCursor = -1
                                    onSubmitCommand()
                                } else {
                                    textFieldValue = updated
                                    historyCursor = -1
                                    onInputChange(raw)
                                }
                            },
                            singleLine = true,
                            textStyle = MaterialTheme.typography.bodyMedium.copy(
                                fontFamily = FontFamily.Monospace,
                                fontSize = 13.sp,
                                color = Color.Transparent
                            ),
                            cursorBrush = SolidColor(Color.Transparent),
                            keyboardOptions = KeyboardOptions(imeAction = ImeAction.Done),
                            keyboardActions = KeyboardActions(
                                onDone = {
                                    historyCursor = -1
                                    onSubmitCommand()
                                }
                            ),
                            modifier = Modifier
                                .fillMaxWidth()
                                .focusRequester(focusRequester)
                                .onFocusChanged { isInputFocused = it.isFocused }
                                .onPreviewKeyEvent { keyEvent ->
                                    if (keyEvent.key == Key.Enter && keyEvent.type == KeyEventType.KeyDown) {
                                        historyCursor = -1
                                        onSubmitCommand()
                                        true
                                    } else {
                                        false
                                    }
                                }
                        )

                        // Рендер текста с положением курсора `_` согласно выделению
                        val cursorIndex = textFieldValue.selection.start.coerceIn(0, textFieldValue.text.length)
                        val beforeCursor = textFieldValue.text.substring(0, cursorIndex)
                        val afterCursor = textFieldValue.text.substring(cursorIndex)
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text(
                                text = beforeCursor,
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    fontFamily = FontFamily.Monospace,
                                    fontSize = 13.sp
                                ),
                                color = SynrixColors.TextPrimary
                            )
                            Text(
                                text = "_",
                                style = MaterialTheme.typography.bodyMedium.copy(
                                    fontFamily = FontFamily.Monospace,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 14.sp
                                ),
                                color = SynrixColors.TerminalPrompt.copy(alpha = cursorAlpha)
                            )
                            if (afterCursor.isNotEmpty()) {
                                Text(
                                    text = afterCursor,
                                    style = MaterialTheme.typography.bodyMedium.copy(
                                        fontFamily = FontFamily.Monospace,
                                        fontSize = 13.sp
                                    ),
                                    color = SynrixColors.TextPrimary
                                )
                            }
                        }
                    }
                }
            }
        }

        // Тонкая панель спецклавиш (ESC, TAB, CTRL, ↑, ↓, ←, →) прямо над клавиатурой
        AnimatedVisibility(
            visible = showSpecialKeysBar,
            enter = fadeIn(tween(120)),
            exit = fadeOut(tween(120))
        ) {
            TerminalSpecialKeysBar(
                isCtrlActive = isCtrlActive,
                onEsc = {
                    if (isCtrlActive) {
                        isCtrlActive = false
                        onInterruptTerminal()
                    } else {
                        historyCursor = -1
                        textFieldValue = TextFieldValue("", TextRange(0))
                        onInputChange("")
                    }
                },
                onTab = {
                    val completed = SynrixCommandSimulator.autocomplete(textFieldValue.text)
                    textFieldValue = TextFieldValue(completed, TextRange(completed.length))
                    onInputChange(completed)
                },
                onToggleCtrl = { isCtrlActive = !isCtrlActive },
                onArrowUp = {
                    if (submittedCommands.isNotEmpty()) {
                        val nextIdx = if (historyCursor == -1) {
                            submittedCommands.lastIndex
                        } else {
                            (historyCursor - 1).coerceAtLeast(0)
                        }
                        historyCursor = nextIdx
                        val cmd = submittedCommands[nextIdx]
                        textFieldValue = TextFieldValue(cmd, TextRange(cmd.length))
                        onInputChange(cmd)
                    }
                },
                onArrowDown = {
                    if (historyCursor != -1) {
                        val nextIdx = historyCursor + 1
                        if (nextIdx >= submittedCommands.size) {
                            historyCursor = -1
                            textFieldValue = TextFieldValue("", TextRange(0))
                            onInputChange("")
                        } else {
                            historyCursor = nextIdx
                            val cmd = submittedCommands[nextIdx]
                            textFieldValue = TextFieldValue(cmd, TextRange(cmd.length))
                            onInputChange(cmd)
                        }
                    }
                },
                onArrowLeft = {
                    val nextPos = (textFieldValue.selection.start - 1).coerceAtLeast(0)
                    textFieldValue = textFieldValue.copy(selection = TextRange(nextPos))
                },
                onArrowRight = {
                    val nextPos = (textFieldValue.selection.start + 1).coerceAtMost(textFieldValue.text.length)
                    textFieldValue = textFieldValue.copy(selection = TextRange(nextPos))
                }
            )
        }
    }
}

/**
 * Тонкая панель спецклавиш терминала прямо над клавиатурой в палитре #06091D -> #0C1139.
 */
@Composable
private fun TerminalSpecialKeysBar(
    isCtrlActive: Boolean,
    onEsc: () -> Unit,
    onTab: () -> Unit,
    onToggleCtrl: () -> Unit,
    onArrowUp: () -> Unit,
    onArrowDown: () -> Unit,
    onArrowLeft: () -> Unit,
    onArrowRight: () -> Unit
) {
    val keys = listOf(
        Triple("ESC", false, onEsc),
        Triple("TAB", false, onTab),
        Triple("CTRL", isCtrlActive, onToggleCtrl),
        Triple("↑", false, onArrowUp),
        Triple("↓", false, onArrowDown),
        Triple("←", false, onArrowLeft),
        Triple("→", false, onArrowRight)
    )

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .background(SynrixGlassBrushes.panelGradient)
            .border(1.dp, SynrixColors.BorderHairline)
            .horizontalScroll(rememberScrollState())
            .padding(horizontal = 10.dp, vertical = 6.dp),
        horizontalArrangement = Arrangement.spacedBy(6.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        keys.forEach { (label, active, action) ->
            Box(
                modifier = Modifier
                    .then(
                        if (active) {
                            Modifier
                                .clip(RoundedCornerShape(6.dp))
                                .background(SynrixColors.GradientBlueEnd)
                                .border(1.dp, SynrixColors.TerminalPrompt, RoundedCornerShape(6.dp))
                        } else {
                            Modifier.synrixShimmerBlue(shape = RoundedCornerShape(6.dp))
                        }
                    )
                    .clickable(onClick = action)
                    .padding(horizontal = 11.dp, vertical = 5.dp),
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = label,
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontFamily = FontFamily.Monospace,
                        fontWeight = if (active) FontWeight.Bold else FontWeight.Medium,
                        fontSize = 11.sp
                    ),
                    color = if (active) SynrixColors.TerminalPrompt else SynrixColors.TextPrimary
                )
            }
        }
    }
}

/**
 * Режим "Pure Terminal" — 100% экрана занимает чистый терминал в стиле Termux,
 * без нижних вкладок "Ноды" и кнопок "+ Нода".
 */
@Composable
fun PureTerminalScreen(
    history: List<String>,
    input: String,
    onInputChange: (String) -> Unit,
    onSubmitCommand: () -> Unit,
    onInterruptTerminal: () -> Unit,
    onClearTerminal: () -> Unit,
    onToggleOrientation: () -> Unit,
    onExitPureTerminal: () -> Unit,
    modifier: Modifier = Modifier
) {
    Column(
        modifier = modifier
            .fillMaxSize()
            .background(SynrixColors.Background)
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding()
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .background(SynrixGlassBrushes.panelGradient)
                .border(1.dp, SynrixColors.BorderHairline)
                .padding(horizontal = 12.dp, vertical = 8.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                IconButton(
                    onClick = onExitPureTerminal,
                    modifier = Modifier.size(36.dp)
                ) {
                    Icon(
                        imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                        contentDescription = "Выйти из Pure Terminal",
                        tint = SynrixColors.TextSecondary
                    )
                }
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "SYNRIX · PURE TERMINAL",
                    style = MaterialTheme.typography.labelSmall.copy(
                        fontFamily = FontFamily.Monospace,
                        letterSpacing = 1.2.sp
                    ),
                    color = SynrixColors.TextPrimary
                )
            }

            IconButton(
                onClick = onToggleOrientation,
                modifier = Modifier.size(36.dp)
            ) {
                Icon(
                    imageVector = Icons.Default.ScreenRotation,
                    contentDescription = "Повернуть экран",
                    tint = SynrixColors.TextSecondary
                )
            }
        }

        // 100% оставшегося пространства занимает консоль с панелью спецклавиш
        RealCliTerminalView(
            history = history,
            input = input,
            onInputChange = onInputChange,
            onSubmitCommand = onSubmitCommand,
            onInterruptTerminal = onInterruptTerminal,
            onClearTerminal = onClearTerminal,
            glassFrame = false,
            modifier = Modifier
                .weight(1f)
                .fillMaxWidth()
        )
    }
}
