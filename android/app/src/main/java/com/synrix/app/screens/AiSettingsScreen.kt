package com.synrix.app.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.outlined.ArrowBack
import androidx.compose.material.icons.outlined.CheckCircle
import androidx.compose.material.icons.outlined.Cloud
import androidx.compose.material.icons.outlined.Download
import androidx.compose.material.icons.outlined.KeyboardArrowDown
import androidx.compose.material.icons.outlined.Memory
import androidx.compose.material.icons.outlined.WarningAmber
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.synrix.app.models.CloudAiProvider
import com.synrix.app.models.LocalAiModelOption
import com.synrix.app.ui.theme.SynrixColors
import com.synrix.app.ui.theme.synrixGlass
import com.synrix.app.ui.theme.synrixShimmerBlue
import kotlin.math.roundToInt

/**
 * Экран настроек ИИ ("AI Assist") в стиле Glassmorphism с двумя стеклянными плитками:
 * 1) Cloud AI (API) — выбор провайдера (OpenAI, Gemini, DeepSeek), ввод ключа и сохранение в Room.
 * 2) Local AI (Beta) — предупреждение, выбор (Phi-3, Llama-3) и кнопка "Скачать" с прогресс-баром.
 */
@Composable
fun AiSettingsScreen(
    cloudProvider: CloudAiProvider,
    apiKeyInput: String,
    settingsSavedBanner: Boolean,
    selectedLocalModel: LocalAiModelOption,
    isDownloadingLocalModel: Boolean,
    localDownloadProgress: Float,
    downloadedModelNames: Set<String>,
    onBack: () -> Unit,
    onSelectCloudProvider: (CloudAiProvider) -> Unit,
    onApiKeyChange: (String) -> Unit,
    onSaveCloudSettings: () -> Unit,
    onSelectLocalModel: (LocalAiModelOption) -> Unit,
    onDownloadLocalModel: () -> Unit,
    modifier: Modifier = Modifier
) {
    var providerMenuExpanded by remember { mutableStateOf(false) }

    Column(
        modifier = modifier
            .fillMaxSize()
            .background(Color.Transparent)
            .statusBarsPadding()
            .navigationBarsPadding()
            .padding(horizontal = 20.dp, vertical = 14.dp)
            .verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            IconButton(
                onClick = onBack,
                modifier = Modifier
                    .size(40.dp)
                    .synrixGlass(shape = RoundedCornerShape(10.dp))
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Outlined.ArrowBack,
                    contentDescription = "Назад",
                    tint = SynrixColors.TextPrimary
                )
            }

            Spacer(modifier = Modifier.width(12.dp))

            Column {
                Text(
                    text = "AI ASSIST",
                    style = MaterialTheme.typography.titleLarge.copy(
                        fontSize = 18.sp,
                        fontWeight = FontWeight.Bold
                    ),
                    color = SynrixColors.TextPrimary
                )
                Text(
                    text = "Конфигурация облачных и локальных моделей",
                    style = MaterialTheme.typography.labelSmall,
                    color = SynrixColors.TextMuted
                )
            }
        }

        // Плитка 1: Cloud AI (API)
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .synrixGlass(shape = RoundedCornerShape(14.dp))
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Outlined.Cloud,
                    contentDescription = null,
                    tint = SynrixColors.TextSecondary,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = "Cloud AI (API)",
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold
                    ),
                    color = SynrixColors.TextPrimary
                )
            }

            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = "Провайдер",
                    style = MaterialTheme.typography.labelSmall,
                    color = SynrixColors.TextSecondary
                )

                Box(modifier = Modifier.fillMaxWidth()) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clip(RoundedCornerShape(10.dp))
                            .background(SynrixColors.CodeBlockBg)
                            .border(1.dp, SynrixColors.GlassBorder, RoundedCornerShape(10.dp))
                            .clickable { providerMenuExpanded = true }
                            .padding(horizontal = 14.dp, vertical = 12.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(
                            text = cloudProvider.displayName,
                            style = MaterialTheme.typography.bodyMedium,
                            color = SynrixColors.TextPrimary
                        )
                        Icon(
                            imageVector = Icons.Outlined.KeyboardArrowDown,
                            contentDescription = "Выбрать провайдера",
                            tint = SynrixColors.TextSecondary
                        )
                    }

                    DropdownMenu(
                        expanded = providerMenuExpanded,
                        onDismissRequest = { providerMenuExpanded = false },
                        modifier = Modifier
                            .background(Color(0xF006091D))
                            .border(1.dp, SynrixColors.GlassBorder)
                    ) {
                        CloudAiProvider.entries.forEach { provider ->
                            DropdownMenuItem(
                                text = {
                                    Text(
                                        text = provider.displayName,
                                        style = MaterialTheme.typography.bodyMedium,
                                        color = SynrixColors.TextPrimary
                                    )
                                },
                                onClick = {
                                    onSelectCloudProvider(provider)
                                    providerMenuExpanded = false
                                }
                            )
                        }
                    }
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = "API-ключ",
                    style = MaterialTheme.typography.labelSmall,
                    color = SynrixColors.TextSecondary
                )
                OutlinedTextField(
                    value = apiKeyInput,
                    onValueChange = onApiKeyChange,
                    placeholder = {
                        Text(
                            text = "Введите API-ключ...",
                            style = MaterialTheme.typography.bodyMedium,
                            color = SynrixColors.TextMuted
                        )
                    },
                    singleLine = true,
                    visualTransformation = PasswordVisualTransformation(),
                    textStyle = MaterialTheme.typography.bodyMedium.copy(
                        color = SynrixColors.TextPrimary
                    ),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = SynrixColors.GlassBorderActive,
                        unfocusedBorderColor = SynrixColors.GlassBorder,
                        focusedContainerColor = SynrixColors.CodeBlockBg,
                        unfocusedContainerColor = SynrixColors.CodeBlockBg
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (settingsSavedBanner) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Icon(
                            imageVector = Icons.Outlined.CheckCircle,
                            contentDescription = null,
                            tint = SynrixColors.SuccessGreen,
                            modifier = Modifier.size(16.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = "Сохранено в базу",
                            style = MaterialTheme.typography.labelSmall,
                            color = SynrixColors.SuccessGreen
                        )
                    }
                } else {
                    Spacer(modifier = Modifier.width(1.dp))
                }

                Button(
                    onClick = onSaveCloudSettings,
                    shape = RoundedCornerShape(10.dp),
                    colors = ButtonDefaults.buttonColors(
                        containerColor = Color.Transparent,
                        contentColor = SynrixColors.TextPrimary
                    ),
                    modifier = Modifier.synrixShimmerBlue(shape = RoundedCornerShape(10.dp))
                ) {
                    Text(
                        text = "Сохранить",
                        style = MaterialTheme.typography.titleMedium.copy(fontSize = 13.sp)
                    )
                }
            }
        }

        // Плитка 2: Local AI (Beta)
        val isSelectedDownloaded = downloadedModelNames.contains(selectedLocalModel.modelName)

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .synrixGlass(shape = RoundedCornerShape(14.dp))
                .padding(18.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Icon(
                    imageVector = Icons.Outlined.Memory,
                    contentDescription = null,
                    tint = SynrixColors.TextSecondary,
                    modifier = Modifier.size(20.dp)
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = "Local AI (Beta)",
                    style = MaterialTheme.typography.titleMedium.copy(
                        fontSize = 15.sp,
                        fontWeight = FontWeight.SemiBold
                    ),
                    color = SynrixColors.TextPrimary
                )
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(10.dp))
                    .background(SynrixColors.WarningAmber.copy(alpha = 0.08f))
                    .border(
                        1.dp,
                        SynrixColors.WarningAmber.copy(alpha = 0.35f),
                        RoundedCornerShape(10.dp)
                    )
                    .padding(12.dp),
                verticalAlignment = Alignment.Top
            ) {
                Icon(
                    imageVector = Icons.Outlined.WarningAmber,
                    contentDescription = null,
                    tint = SynrixColors.WarningAmber,
                    modifier = Modifier
                        .size(18.dp)
                        .padding(top = 1.dp)
                )
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = "Локальные модели могут работать медленно. Требуется мощное устройство",
                    style = MaterialTheme.typography.bodyMedium.copy(fontSize = 12.sp),
                    color = SynrixColors.TextSecondary
                )
            }

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "Выберите модель",
                    style = MaterialTheme.typography.labelSmall,
                    color = SynrixColors.TextSecondary
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    LocalAiModelOption.entries.forEach { option ->
                        val isSelected = selectedLocalModel == option
                        val downloaded = downloadedModelNames.contains(option.modelName)
                        Column(
                            modifier = Modifier
                                .weight(1f)
                                .synrixGlass(shape = RoundedCornerShape(10.dp), active = isSelected)
                                .clickable(enabled = !isDownloadingLocalModel) {
                                    onSelectLocalModel(option)
                                }
                                .padding(12.dp)
                        ) {
                            Text(
                                text = option.modelName,
                                style = MaterialTheme.typography.titleMedium,
                                color = SynrixColors.TextPrimary
                            )
                            Spacer(modifier = Modifier.height(2.dp))
                            Text(
                                text = if (downloaded) "${option.sizeLabel} · Готова" else option.sizeLabel,
                                style = MaterialTheme.typography.labelSmall,
                                color = if (downloaded) SynrixColors.SuccessGreen else SynrixColors.TextMuted
                            )
                        }
                    }
                }
            }

            if (isDownloadingLocalModel || isSelectedDownloaded) {
                val percent = if (isDownloadingLocalModel) {
                    (localDownloadProgress * 100f).roundToInt()
                } else {
                    100
                }
                Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween
                    ) {
                        Text(
                            text = if (isDownloadingLocalModel) {
                                "Загрузка ${selectedLocalModel.modelName}..."
                            } else {
                                "Модель ${selectedLocalModel.modelName} установлена"
                            },
                            style = MaterialTheme.typography.labelSmall,
                            color = SynrixColors.TextSecondary
                        )
                        Text(
                            text = "$percent%",
                            style = MaterialTheme.typography.labelSmall,
                            color = SynrixColors.TextPrimary
                        )
                    }

                    LinearProgressIndicator(
                        progress = { if (isDownloadingLocalModel) localDownloadProgress else 1f },
                        color = if (isDownloadingLocalModel) SynrixColors.TerminalPrompt else SynrixColors.SuccessGreen,
                        trackColor = SynrixColors.CodeBlockBg,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(6.dp)
                            .clip(RoundedCornerShape(4.dp))
                    )
                }
            }

            Button(
                onClick = onDownloadLocalModel,
                enabled = !isDownloadingLocalModel,
                shape = RoundedCornerShape(10.dp),
                colors = ButtonDefaults.buttonColors(
                    containerColor = Color.Transparent,
                    contentColor = SynrixColors.TextPrimary
                ),
                modifier = Modifier
                    .fillMaxWidth()
                    .synrixShimmerBlue(shape = RoundedCornerShape(10.dp))
            ) {
                Icon(
                    imageVector = if (isSelectedDownloaded) Icons.Outlined.CheckCircle else Icons.Outlined.Download,
                    contentDescription = null,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = when {
                        isDownloadingLocalModel -> "Загрузка..."
                        isSelectedDownloaded -> "Скачана (${selectedLocalModel.modelName})"
                        else -> "Скачать"
                    },
                    style = MaterialTheme.typography.titleMedium.copy(fontSize = 13.sp)
                )
            }
        }
    }
}
