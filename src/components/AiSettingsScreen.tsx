import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Cloud,
  Cpu,
  Download,
} from 'lucide-react';
import {
  LOCAL_AI_MODELS,
  type CloudAiProvider,
  type LocalAiModelName,
  type LocalModelRecord,
} from '../synrix/storage';

interface AiSettingsScreenProps {
  cloudProvider: CloudAiProvider;
  apiKeyInput: string;
  settingsSavedBanner: boolean;
  selectedLocalModel: LocalAiModelName;
  localModels: readonly LocalModelRecord[];
  isDownloadingLocalModel: boolean;
  localDownloadProgress: number;
  onBack: () => void;
  onSelectCloudProvider: (provider: CloudAiProvider) => void;
  onApiKeyChange: (val: string) => void;
  onSaveCloudSettings: () => void;
  onSelectLocalModel: (model: LocalAiModelName) => void;
  onDownloadLocalModel: () => void;
}

const PROVIDERS: readonly CloudAiProvider[] = ['OpenAI', 'Gemini', 'DeepSeek'];

/**
 * Экран настроек ИИ ("AI Assist") в стиле выразительного матового стекла с палитрой #E9EAF4 и #06091D -> #0C1139.
 */
export const AiSettingsScreen: React.FC<AiSettingsScreenProps> = ({
  cloudProvider,
  apiKeyInput,
  settingsSavedBanner,
  selectedLocalModel,
  localModels,
  isDownloadingLocalModel,
  localDownloadProgress,
  onBack,
  onSelectCloudProvider,
  onApiKeyChange,
  onSaveCloudSettings,
  onSelectLocalModel,
  onDownloadLocalModel,
}) => {
  const selectedModelState = localModels.find(
    (m) => m.modelName === selectedLocalModel
  );
  const isSelectedDownloaded = Boolean(selectedModelState?.isDownloaded);

  return (
    <section
      aria-label="Настройки ИИ (AI Assist)"
      className="flex flex-1 flex-col overflow-y-auto px-4 py-5 font-mono sm:px-6 animate-[fadeIn_180ms_ease-out]"
    >
      <div className="mx-auto w-full max-w-2xl space-y-5">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            aria-label="Назад"
            className="synrix-glass-card flex h-10 w-10 items-center justify-center rounded-[10px] border text-[#E9EAF4] transition-all hover:border-[#E9EAF4]/40 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          </button>

          <div>
            <h1 className="text-lg font-bold tracking-[0.08em] text-[#E9EAF4]">
              AI ASSIST
            </h1>
            <p className="text-xs text-[#64748B]">
              Конфигурация облачных и локальных моделей
            </p>
          </div>
        </div>

        {/* Плитка 1: Cloud AI (API) */}
        <div className="synrix-glass-card rounded-[14px] border p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <Cloud className="h-5 w-5 text-[#94A3B8]" aria-hidden="true" />
            <h2 className="text-[15px] font-semibold text-[#E9EAF4]">
              Cloud AI (API)
            </h2>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cloud-provider-select"
              className="block text-xs text-[#94A3B8]"
            >
              Провайдер
            </label>
            <select
              id="cloud-provider-select"
              value={cloudProvider}
              onChange={(e) =>
                onSelectCloudProvider(e.target.value as CloudAiProvider)
              }
              className="w-full rounded-[10px] border border-[#E9EAF4]/22 bg-[#050810]/65 px-3 py-2.5 text-[13px] text-[#E9EAF4] focus:border-[#E9EAF4]/45 focus:outline-none"
            >
              {PROVIDERS.map((p) => (
                <option key={p} value={p} className="bg-[#06091D] text-[#E9EAF4]">
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="cloud-api-key-input"
              className="block text-xs text-[#94A3B8]"
            >
              API-ключ
            </label>
            <input
              id="cloud-api-key-input"
              type="password"
              value={apiKeyInput}
              onChange={(e) => onApiKeyChange(e.target.value)}
              placeholder="Введите API-ключ..."
              className="w-full rounded-[10px] border border-[#E9EAF4]/22 bg-[#050810]/65 px-3 py-2.5 text-[13px] text-[#E9EAF4] placeholder:text-[#64748B] focus:border-[#E9EAF4]/45 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-1">
            {settingsSavedBanner ? (
              <span className="flex items-center gap-1.5 text-xs text-[#34D399]">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Сохранено в базу</span>
              </span>
            ) : (
              <span />
            )}

            <button
              type="button"
              onClick={onSaveCloudSettings}
              className="synrix-blue-shimmer rounded-[10px] border border-[#E9EAF4]/25 px-4 py-2 text-[13px] font-medium text-[#E9EAF4] transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40"
            >
              Сохранить
            </button>
          </div>
        </div>

        {/* Плитка 2: Local AI (Beta) */}
        <div className="synrix-glass-card rounded-[14px] border p-5 space-y-4">
          <div className="flex items-center gap-2.5">
            <Cpu className="h-5 w-5 text-[#94A3B8]" aria-hidden="true" />
            <h2 className="text-[15px] font-semibold text-[#E9EAF4]">
              Local AI (Beta)
            </h2>
          </div>

          <div className="flex items-start gap-2.5 rounded-[10px] border border-[#F59E0B]/35 bg-[#F59E0B]/10 p-3 text-xs leading-5 text-[#E9EAF4]/85">
            <AlertTriangle
              className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]"
              aria-hidden="true"
            />
            <span>
              Локальные модели могут работать медленно. Требуется мощное устройство
            </span>
          </div>

          <div className="space-y-2">
            <span className="block text-xs text-[#94A3B8]">Выберите модель</span>
            <div className="grid grid-cols-2 gap-2.5">
              {LOCAL_AI_MODELS.map((option) => {
                const isSelected = selectedLocalModel === option.modelName;
                const downloaded = Boolean(
                  localModels.find((m) => m.modelName === option.modelName)
                    ?.isDownloaded
                );
                return (
                  <button
                    key={option.modelName}
                    type="button"
                    disabled={isDownloadingLocalModel}
                    onClick={() => onSelectLocalModel(option.modelName)}
                    className={[
                      'rounded-[10px] border p-3 text-left transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40',
                      isSelected
                        ? 'synrix-blue-shimmer border-[#E9EAF4]/38'
                        : 'border-[#E9EAF4]/18 bg-[#050810]/55 hover:border-[#E9EAF4]/30',
                    ].join(' ')}
                  >
                    <div className="text-sm font-medium text-[#E9EAF4]">
                      {option.modelName}
                    </div>
                    <div
                      className={[
                        'mt-0.5 text-[11px]',
                        downloaded ? 'text-[#34D399]' : 'text-[#64748B]',
                      ].join(' ')}
                    >
                      {downloaded ? `${option.sizeLabel} · Готова` : option.sizeLabel}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {(isDownloadingLocalModel || isSelectedDownloaded) && (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#94A3B8]">
                  {isDownloadingLocalModel
                    ? `Загрузка ${selectedLocalModel}...`
                    : `Модель ${selectedLocalModel} установлена`}
                </span>
                <span className="tabular-nums text-[#E9EAF4]">
                  {isDownloadingLocalModel
                    ? `${Math.round(localDownloadProgress)}%`
                    : '100%'}
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={
                  isDownloadingLocalModel
                    ? Math.round(localDownloadProgress)
                    : 100
                }
                className="h-2 w-full overflow-hidden rounded-full bg-[#050810]/80"
              >
                <div
                  className={[
                    'h-full transition-all duration-150',
                    isDownloadingLocalModel ? 'bg-[#7DD3FC]' : 'bg-[#34D399]',
                  ].join(' ')}
                  style={{
                    width: `${
                      isDownloadingLocalModel ? localDownloadProgress : 100
                    }%`,
                  }}
                />
              </div>
            </div>
          )}

          <button
            type="button"
            disabled={isDownloadingLocalModel}
            onClick={onDownloadLocalModel}
            className="synrix-blue-shimmer flex w-full items-center justify-center gap-2 rounded-[10px] border border-[#E9EAF4]/25 px-4 py-2.5 text-[13px] font-medium text-[#E9EAF4] transition-all disabled:cursor-wait disabled:opacity-80"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>
              {isDownloadingLocalModel
                ? 'Загрузка...'
                : isSelectedDownloaded
                  ? `Скачана (${selectedLocalModel})`
                  : 'Скачать'}
            </span>
          </button>
        </div>
      </div>
    </section>
  );
};
