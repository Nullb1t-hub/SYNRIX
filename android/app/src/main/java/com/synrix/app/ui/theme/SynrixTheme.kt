package com.synrix.app.ui.theme

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.composed
import androidx.compose.ui.draw.blur
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/**
 * Премиальная палитра SYNRIX в стиле выразительного матового стекла (Glassmorphism).
 * Глубокий ночной фон (#050810), переливающийся синий градиент от #06091D до #0C1139,
 * светлый текст и блики стекла строго в цвете #E9EAF4 (вместо чисто белого).
 */
object SynrixColors {
    val Background = Color(0xFF050810)        // Глубокий ночной фон
    val GradientBlueStart = Color(0xFF06091D) // Начало глубокого синего градиента
    val GradientBlueEnd = Color(0xFF0C1139)   // Конец глубокого синего градиента
    val GradientShimmerPeak = Color(0xFF151E5E) // Блик перелива внутри градиента

    // Полупрозрачные градиенты выразительного матового стекла на базе #06091D -> #0C1139
    val GlassSurfaceTop = Color(0xB806091D)
    val GlassSurfaceBottom = Color(0xA60C1139)
    val GlassElevatedTop = Color(0xAD06091D)
    val GlassElevatedBottom = Color(0x9E0C1139)
    val GlassActiveTop = Color(0xD906091D)
    val GlassActiveBottom = Color(0xD90C1139)
    val CodeBlockBg = Color(0xA8040712)

    // Тонкие границы и блики стекла на основе #E9EAF4
    val GlassBorder = Color(0x3DE9EAF4)
    val GlassBorderActive = Color(0x66E9EAF4)
    val GlassSpecularTop = Color(0x52E9EAF4)
    val GlassSpecularSubtle = Color(0x1EE9EAF4)
    val BorderHairline = Color(0x26E9EAF4)

    // Акценты и кнопки на базе градиента #06091D -> #0C1139
    val AccentMuted = Color(0xFF0C1139)
    val AccentButton = Color(0xFF0C1139)
    val EdgeLineColor = Color(0xFF3E52A8)
    val DotGridColor = Color(0xFF1A2246)

    // Текст и статусы (весь светлый цвет заменён на #E9EAF4)
    val TextPrimary = Color(0xFFE9EAF4)
    val TextSecondary = Color(0xFF94A3B8)
    val TextMuted = Color(0xFF64748B)
    val TerminalPrompt = Color(0xFF7DD3FC)
    val WarningAmber = Color(0xFFF59E0B)
    val SuccessGreen = Color(0xFF34D399)
    val DangerRed = Color(0xFFEF4444)
    val Scrim = Color(0xAA03050A)
}

/**
 * Градиентные кисти для эффекта выразительного матового стекла (#06091D -> #0C1139).
 */
object SynrixGlassBrushes {
    val panelGradient = Brush.verticalGradient(
        colors = listOf(SynrixColors.GlassSurfaceTop, SynrixColors.GlassSurfaceBottom)
    )

    val cardGradient = Brush.verticalGradient(
        colors = listOf(SynrixColors.GlassElevatedTop, SynrixColors.GlassElevatedBottom)
    )

    val activeGradient = Brush.linearGradient(
        colors = listOf(SynrixColors.GlassActiveTop, SynrixColors.GlassActiveBottom)
    )

    val blueActionGradient = Brush.horizontalGradient(
        colors = listOf(SynrixColors.GradientBlueStart, SynrixColors.GradientBlueEnd)
    )

    val specularBorderBrush = Brush.verticalGradient(
        colors = listOf(SynrixColors.GlassSpecularTop, SynrixColors.GlassSpecularSubtle)
    )

    val activeBorderBrush = Brush.verticalGradient(
        colors = listOf(SynrixColors.GlassBorderActive, SynrixColors.GlassBorder)
    )
}

/**
 * Создаёт плавно переливающийся синий градиент от #06091D до #0C1139.
 */
@Composable
fun rememberSynrixShimmerBrush(
    alpha: Float = 1f,
    durationMillis: Int = 6500
): Brush {
    val transition = rememberInfiniteTransition(label = "SynrixBlueShimmer")
    val phase by transition.animateFloat(
        initialValue = -0.4f,
        targetValue = 1.4f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = durationMillis, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "ShimmerPhase"
    )

    val startColor = SynrixColors.GradientBlueStart.copy(alpha = alpha)
    val endColor = SynrixColors.GradientBlueEnd.copy(alpha = alpha)
    val peakColor = SynrixColors.GradientShimmerPeak.copy(alpha = alpha)

    return Brush.linearGradient(
        colors = listOf(startColor, endColor, peakColor, endColor, startColor),
        start = Offset(phase * 520f - 260f, 0f),
        end = Offset(phase * 520f + 460f, 380f)
    )
}

/**
 * Модификатор выразительного матового стекла для карточек, меню и панелей:
 * переливающийся синий градиент #06091D -> #0C1139 + бликовая обводка #E9EAF4.
 */
fun Modifier.synrixGlass(
    shape: Shape = RoundedCornerShape(14.dp),
    active: Boolean = false,
    borderWidth: Dp = 1.dp
): Modifier = composed {
    val shimmerBrush = rememberSynrixShimmerBrush(
        alpha = if (active) 0.86f else 0.72f,
        durationMillis = if (active) 6000 else 8500
    )

    this
        .clip(shape)
        .background(brush = shimmerBrush, shape = shape)
        .drawBehind {
            // Верхний внутренний блик стекла (#E9EAF4)
            drawLine(
                color = if (active) SynrixColors.GlassSpecularTop else SynrixColors.GlassBorder,
                start = Offset(0f, 1.dp.toPx()),
                end = Offset(size.width, 1.dp.toPx()),
                strokeWidth = 1.dp.toPx()
            )
        }
        .border(
            width = borderWidth,
            brush = if (active) SynrixGlassBrushes.activeBorderBrush else SynrixGlassBrushes.specularBorderBrush,
            shape = shape
        )
}

/**
 * Модификатор для кнопок и активных элементов с живым переливом #06091D -> #0C1139.
 */
fun Modifier.synrixShimmerBlue(
    shape: Shape = RoundedCornerShape(12.dp),
    borderWidth: Dp = 1.dp
): Modifier = composed {
    val shimmerBrush = rememberSynrixShimmerBrush(alpha = 0.96f, durationMillis = 6000)
    this
        .clip(shape)
        .background(brush = shimmerBrush, shape = shape)
        .border(
            width = borderWidth,
            brush = SynrixGlassBrushes.specularBorderBrush,
            shape = shape
        )
}

/**
 * Размытый атмосферный подслой позади стеклянных поверхностей (#06091D -> #0C1139),
 * усиливающий глубину и выразительность эффекта матового стекла.
 */
@Composable
fun SynrixGlassBackdrop(modifier: Modifier = Modifier) {
    val transition = rememberInfiniteTransition(label = "SynrixBackdropMotion")
    val drift by transition.animateFloat(
        initialValue = 0f,
        targetValue = 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 9000, easing = LinearEasing),
            repeatMode = RepeatMode.Reverse
        ),
        label = "BackdropDrift"
    )

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(SynrixColors.Background)
    ) {
        Canvas(
            modifier = Modifier
                .fillMaxSize()
                .blur(78.dp)
        ) {
            drawCircle(
                color = SynrixColors.GradientShimmerPeak.copy(alpha = 0.42f),
                radius = size.minDimension * 0.52f,
                center = Offset(
                    size.width * (0.20f + drift * 0.08f),
                    size.height * (0.16f + drift * 0.05f)
                )
            )
            drawCircle(
                color = SynrixColors.GradientBlueEnd.copy(alpha = 0.78f),
                radius = size.minDimension * 0.58f,
                center = Offset(
                    size.width * (0.82f - drift * 0.07f),
                    size.height * (0.78f - drift * 0.06f)
                )
            )
            drawCircle(
                color = SynrixColors.GradientBlueStart.copy(alpha = 0.85f),
                radius = size.minDimension * 0.44f,
                center = Offset(size.width * 0.50f, size.height * 0.48f)
            )
        }
    }
}

private val SynrixFontFamily = FontFamily.Monospace

private val SynrixTypography = Typography(
    displaySmall = TextStyle(
        fontFamily = SynrixFontFamily,
        fontWeight = FontWeight.Bold,
        fontSize = 25.sp,
        letterSpacing = 1.6.sp,
        color = SynrixColors.TextPrimary
    ),
    titleLarge = TextStyle(
        fontFamily = SynrixFontFamily,
        fontWeight = FontWeight.SemiBold,
        fontSize = 19.sp,
        letterSpacing = 1.1.sp,
        color = SynrixColors.TextPrimary
    ),
    titleMedium = TextStyle(
        fontFamily = SynrixFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 14.sp,
        letterSpacing = 0.2.sp
    ),
    bodyMedium = TextStyle(
        fontFamily = SynrixFontFamily,
        fontWeight = FontWeight.Normal,
        fontSize = 13.sp,
        lineHeight = 19.sp,
        letterSpacing = 0.1.sp
    ),
    labelSmall = TextStyle(
        fontFamily = SynrixFontFamily,
        fontWeight = FontWeight.Medium,
        fontSize = 11.sp,
        letterSpacing = 0.4.sp
    )
)

private val SynrixDarkColorScheme = darkColorScheme(
    primary = SynrixColors.GradientBlueEnd,
    onPrimary = SynrixColors.TextPrimary,
    background = SynrixColors.Background,
    onBackground = SynrixColors.TextPrimary,
    surface = SynrixColors.GradientBlueStart,
    onSurface = SynrixColors.TextPrimary,
    surfaceVariant = SynrixColors.GradientBlueEnd,
    onSurfaceVariant = SynrixColors.TextSecondary,
    outline = SynrixColors.GlassBorder
)

@Composable
fun SynrixTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = SynrixDarkColorScheme,
        typography = SynrixTypography,
        content = content
    )
}
