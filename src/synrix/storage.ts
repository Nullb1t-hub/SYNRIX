import {
  createInitialNodes,
  type NodeConnection,
  type SynrixNode,
} from './nodes';

/**
 * Веб-аналог таблиц Room AppDatabase (`Project`, `AiSettings`, `LocalModel`),
 * переименование проектов и имитатор команд реального терминала.
 */

export type CloudAiProvider = 'OpenAI' | 'Gemini' | 'DeepSeek';
export type LocalAiModelName = 'Phi-3' | 'Llama-3';

export interface ProjectRecord {
  id: string;
  name: string;
  lastModified: number;
  terminalHistory: string[];
  nodesData: string;
}

export interface AiSettingsRecord {
  id: 1;
  providerName: CloudAiProvider;
  apiKey: string;
  isLocalModel: boolean;
}

export interface LocalModelRecord {
  id: string;
  modelName: LocalAiModelName;
  isDownloaded: boolean;
  sizeLabel: string;
}

export interface RunningProcessItem {
  pid: number;
  name: string;
  command: string;
  cpuUsage: string;
  memoryUsage: string;
  isRunning: boolean;
}

export interface ProjectNodesPayload {
  nodes: SynrixNode[];
  connections: NodeConnection[];
}

export interface TerminalExecutionResult {
  outputLines: string[];
  shouldClear: boolean;
}

export const CLI_PROMPT = 'user@synrix:~$';

export const INITIAL_TERMINAL_HISTORY: readonly string[] = [
  'SYNRIX Proot Shell v0.3 [aarch64-linux-android]',
  "Введите 'help' или 'ls' для проверки окружения.",
];

export const DEFAULT_RUNNING_TASKS: readonly RunningProcessItem[] = [
  {
    pid: 1042,
    name: 'proot-distro',
    command: '/bin/bash --login',
    cpuUsage: '1.8%',
    memoryUsage: '42 MB',
    isRunning: true,
  },
  {
    pid: 1188,
    name: 'synrix-kotlinc',
    command: 'kotlinc-daemon --jvm',
    cpuUsage: '0.4%',
    memoryUsage: '118 MB',
    isRunning: true,
  },
  {
    pid: 1204,
    name: 'room-wal-sync',
    command: 'sqlite3 wal_checkpoint',
    cpuUsage: '0.1%',
    memoryUsage: '14 MB',
    isRunning: true,
  },
  {
    pid: 1310,
    name: 'kotlin-lsp',
    command: 'language-server --stdio',
    cpuUsage: '0.9%',
    memoryUsage: '86 MB',
    isRunning: true,
  },
];

export const LOCAL_AI_MODELS: readonly {
  modelName: LocalAiModelName;
  sizeLabel: string;
}[] = [
  { modelName: 'Phi-3', sizeLabel: '2.3 GB' },
  { modelName: 'Llama-3', sizeLabel: '4.7 GB' },
] as const;

const STORAGE_KEYS = {
  projects: 'synrix.db.projects.v1',
  aiSettings: 'synrix.db.ai_settings.v1',
  localModels: 'synrix.db.local_models.v1',
} as const;

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

function getBrowserStorage(override?: StorageLike): StorageLike | null {
  if (override) return override;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

/**
 * Имитатор вывода команд классического терминала `user@synrix:~$`.
 */
export function executeCliCommand(
  rawCommand: string,
  nodes: readonly SynrixNode[]
): TerminalExecutionResult {
  const trimmed = rawCommand.trim();
  if (!trimmed) {
    return { outputLines: [], shouldClear: false };
  }
  const lower = trimmed.toLowerCase();

  if (lower === 'clear') {
    return { outputLines: [], shouldClear: true };
  }
  if (lower === 'ls' || lower.startsWith('ls ')) {
    return { outputLines: ['main.kt    build.gradle'], shouldClear: false };
  }
  if (lower === 'pwd') {
    return { outputLines: ['/home/user/synrix/project'], shouldClear: false };
  }
  if (lower === 'whoami') {
    return { outputLines: ['user'], shouldClear: false };
  }
  if (lower === 'uname' || lower === 'uname -a') {
    return {
      outputLines: ['Linux synrix-proot 6.6.0-android #1 SMP aarch64 GNU/Linux'],
      shouldClear: false,
    };
  }
  if (lower === 'cat main.kt') {
    const code = nodes[0]?.code ?? 'fun main() {}';
    return { outputLines: code.split('\n'), shouldClear: false };
  }
  if (lower.startsWith('echo ')) {
    const echoed = trimmed
      .slice(5)
      .trim()
      .replace(/^["']|["']$/g, '');
    return { outputLines: [echoed], shouldClear: false };
  }
  if (lower === 'help') {
    return {
      outputLines: [
        'Доступные команды:',
        '  ls          — список файлов проекта',
        '  cat main.kt — содержимое главного узла',
        '  pwd         — текущий каталог',
        '  whoami      — текущий пользователь',
        '  uname -a    — информация о среде Proot',
        '  clear       — очистить экран терминала',
      ],
      shouldClear: false,
    };
  }

  const binary = trimmed.split(/\s+/)[0];
  return {
    outputLines: [`bash: ${binary}: команда не найдена (введите help)`],
    shouldClear: false,
  };
}

const KNOWN_CLI_COMMANDS = [
  'ls',
  'cat main.kt',
  'pwd',
  'whoami',
  'uname -a',
  'echo ',
  'help',
  'clear',
] as const;

/**
 * Автодополнение текущей команды по нажатию кнопки TAB на панели спецклавиш.
 */
export function autocompleteCliCommand(currentInput: string): string {
  const trimmed = currentInput.trimStart();
  if (!trimmed) return `${currentInput}  `;
  const lower = trimmed.toLowerCase();
  const match = KNOWN_CLI_COMMANDS.find(
    (cmd) => cmd.startsWith(lower) && cmd !== lower
  );
  return match ?? `${currentInput}  `;
}

/**
 * Извлекает историю введённых команд из лога терминала для навигации кнопками ↑ / ↓.
 */
export function extractCommandHistory(history: readonly string[]): string[] {
  const prefix = `${CLI_PROMPT} `;
  return history
    .filter((line) => line.startsWith(prefix))
    .map((line) => line.slice(prefix.length).trim())
    .filter((cmd) => cmd.length > 0);
}

export function encodeNodesData(
  nodes: readonly SynrixNode[],
  connections: readonly NodeConnection[]
): string {
  return JSON.stringify({ nodes, connections });
}

export function decodeNodesData(nodesDataJson: string): ProjectNodesPayload {
  if (!nodesDataJson || !nodesDataJson.trim()) {
    return { nodes: createInitialNodes(), connections: [] };
  }
  try {
    const parsed = JSON.parse(nodesDataJson) as
      | Partial<ProjectNodesPayload>
      | SynrixNode[];
    if (Array.isArray(parsed)) {
      return {
        nodes: parsed.length > 0 ? parsed : createInitialNodes(),
        connections: [],
      };
    }
    const nodes =
      Array.isArray(parsed.nodes) && parsed.nodes.length > 0
        ? parsed.nodes
        : createInitialNodes();
    const connections = Array.isArray(parsed.connections) ? parsed.connections : [];
    return { nodes, connections };
  } catch {
    return { nodes: createInitialNodes(), connections: [] };
  }
}

export function createDefaultProjectRecord(
  name = 'SYNRIX Starter',
  now = Date.now()
): ProjectRecord {
  return {
    id: `proj_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    lastModified: now,
    terminalHistory: [...INITIAL_TERMINAL_HISTORY],
    nodesData: encodeNodesData(createInitialNodes(), []),
  };
}

export function loadProjects(storageOverride?: StorageLike): ProjectRecord[] {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) {
    return [createDefaultProjectRecord()];
  }
  try {
    const raw = storage.getItem(STORAGE_KEYS.projects);
    if (!raw) {
      const starter = [createDefaultProjectRecord()];
      storage.setItem(STORAGE_KEYS.projects, JSON.stringify(starter));
      return starter;
    }
    const parsed = JSON.parse(raw) as ProjectRecord[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const starter = [createDefaultProjectRecord()];
      storage.setItem(STORAGE_KEYS.projects, JSON.stringify(starter));
      return starter;
    }
    return [...parsed].sort((a, b) => b.lastModified - a.lastModified);
  } catch {
    return [createDefaultProjectRecord()];
  }
}

export function saveProjects(
  projects: readonly ProjectRecord[],
  storageOverride?: StorageLike
): ProjectRecord[] {
  const sorted = [...projects].sort((a, b) => b.lastModified - a.lastModified);
  const storage = getBrowserStorage(storageOverride);
  if (storage) {
    storage.setItem(STORAGE_KEYS.projects, JSON.stringify(sorted));
  }
  return sorted;
}

export function upsertProject(
  projects: readonly ProjectRecord[],
  updated: ProjectRecord,
  storageOverride?: StorageLike
): ProjectRecord[] {
  const exists = projects.some((p) => p.id === updated.id);
  const next = exists
    ? projects.map((p) => (p.id === updated.id ? updated : p))
    : [updated, ...projects];
  return saveProjects(next, storageOverride);
}

export function renameProjectRecord(
  projects: readonly ProjectRecord[],
  projectId: string,
  newName: string,
  storageOverride?: StorageLike
): ProjectRecord[] {
  const cleaned = newName.trim();
  if (!cleaned) return [...projects];
  const next = projects.map((p) =>
    p.id === projectId ? { ...p, name: cleaned, lastModified: Date.now() } : p
  );
  return saveProjects(next, storageOverride);
}

/**
 * Удаляет проект из списка и обновляет локальное хранилище (допускает пустой список).
 */
export function deleteProjectRecord(
  projects: readonly ProjectRecord[],
  projectId: string,
  storageOverride?: StorageLike
): ProjectRecord[] {
  const next = projects.filter((p) => p.id !== projectId);
  const storage = getBrowserStorage(storageOverride);
  if (storage) {
    storage.setItem('synrix.db.projects.v1', JSON.stringify(next));
  }
  return next;
}

/**
 * Дублирует проект со всеми нодами, связями и историей терминала.
 */
export function duplicateProjectRecord(
  projects: readonly ProjectRecord[],
  projectId: string,
  storageOverride?: StorageLike,
  now = Date.now()
): ProjectRecord[] {
  const source = projects.find((p) => p.id === projectId);
  if (!source) return [...projects];
  const copy: ProjectRecord = {
    ...source,
    id: `proj_${now}_${Math.random().toString(36).slice(2, 6)}`,
    name: `${source.name} (копия)`,
    lastModified: now,
    terminalHistory: [...source.terminalHistory],
  };
  return saveProjects([copy, ...projects], storageOverride);
}

export function createDefaultAiSettings(): AiSettingsRecord {
  return {
    id: 1,
    providerName: 'Gemini',
    apiKey: '',
    isLocalModel: false,
  };
}

export function loadAiSettings(storageOverride?: StorageLike): AiSettingsRecord {
  const storage = getBrowserStorage(storageOverride);
  if (!storage) return createDefaultAiSettings();
  try {
    const raw = storage.getItem(STORAGE_KEYS.aiSettings);
    if (!raw) return createDefaultAiSettings();
    const parsed = JSON.parse(raw) as Partial<AiSettingsRecord>;
    const provider: CloudAiProvider =
      parsed.providerName === 'OpenAI' ||
      parsed.providerName === 'Gemini' ||
      parsed.providerName === 'DeepSeek'
        ? parsed.providerName
        : 'Gemini';
    return {
      id: 1,
      providerName: provider,
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      isLocalModel: Boolean(parsed.isLocalModel),
    };
  } catch {
    return createDefaultAiSettings();
  }
}

export function saveAiSettings(
  settings: AiSettingsRecord,
  storageOverride?: StorageLike
): AiSettingsRecord {
  const normalized: AiSettingsRecord = {
    id: 1,
    providerName: settings.providerName,
    apiKey: settings.apiKey,
    isLocalModel: settings.isLocalModel,
  };
  const storage = getBrowserStorage(storageOverride);
  if (storage) {
    storage.setItem(STORAGE_KEYS.aiSettings, JSON.stringify(normalized));
  }
  return normalized;
}

export function loadLocalModels(
  storageOverride?: StorageLike
): LocalModelRecord[] {
  const defaults: LocalModelRecord[] = LOCAL_AI_MODELS.map((m) => ({
    id: m.modelName,
    modelName: m.modelName,
    isDownloaded: false,
    sizeLabel: m.sizeLabel,
  }));
  const storage = getBrowserStorage(storageOverride);
  if (!storage) return defaults;
  try {
    const raw = storage.getItem(STORAGE_KEYS.localModels);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as LocalModelRecord[];
    if (!Array.isArray(parsed)) return defaults;
    return defaults.map((def) => {
      const match = parsed.find((item) => item.modelName === def.modelName);
      return match ? { ...def, isDownloaded: Boolean(match.isDownloaded) } : def;
    });
  } catch {
    return defaults;
  }
}

export function markLocalModelDownloaded(
  models: readonly LocalModelRecord[],
  modelName: LocalAiModelName,
  storageOverride?: StorageLike
): LocalModelRecord[] {
  const next = models.map((m) =>
    m.modelName === modelName ? { ...m, isDownloaded: true } : m
  );
  const storage = getBrowserStorage(storageOverride);
  if (storage) {
    storage.setItem(STORAGE_KEYS.localModels, JSON.stringify(next));
  }
  return next;
}
