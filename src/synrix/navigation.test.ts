import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  SYNRIX_NAV_ITEMS,
  SYNRIX_PALETTE,
  createInitialSynrixState,
  navigateToDashboardScreen,
  openProjectScreen,
  returnFromSubscreen,
  selectMenuItem,
  setDrawerOpen,
  setStudioTab,
  setWorkspaceMode,
  toggleOrientationMode,
} from './navigation';
import {
  MAX_CANVAS_ZOOM,
  MIN_CANVAS_ZOOM,
  SNAP_GRID_STEP,
  addConnection,
  addEmptyNode,
  addNodeFromCode,
  clampZoom,
  computeQuadraticBezierSvgPath,
  createInitialNodes,
  moveNode,
  snapNodeToGrid,
  snapToGrid,
  updateNode,
} from './nodes';
import {
  CLI_PROMPT,
  DEFAULT_RUNNING_TASKS,
  autocompleteCliCommand,
  createDefaultProjectRecord,
  decodeNodesData,
  deleteProjectRecord,
  duplicateProjectRecord,
  encodeNodesData,
  executeCliCommand,
  extractCommandHistory,
  loadAiSettings,
  loadLocalModels,
  loadProjects,
  markLocalModelDownloaded,
  renameProjectRecord,
  saveAiSettings,
  upsertProject,
  type StorageLike,
} from './storage';

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, val) => {
      map.set(key, val);
    },
  };
}

test('палитра Glassmorphism #E9EAF4 с переливающимся градиентом #06091D -> #0C1139 и актуальные пункты меню', () => {
  const state = createInitialSynrixState();
  assert.equal(state.currentScreen, 'DASHBOARD');
  assert.equal(state.activeProjectId, null);
  assert.equal(state.orientation, 'portrait');
  assert.equal(state.workspaceMode, 'NODES');
  assert.equal(SYNRIX_PALETTE.background, '#050810');
  assert.equal(SYNRIX_PALETTE.gradientStart, '#06091D');
  assert.equal(SYNRIX_PALETTE.gradientEnd, '#0C1139');
  assert.equal(SYNRIX_PALETTE.textPrimary, '#E9EAF4');
  assert.equal(SYNRIX_PALETTE.glassBorder, 'rgba(233, 234, 244, 0.24)');

  const ids = SYNRIX_NAV_ITEMS.map((item) => item.id);
  assert.deepEqual(ids, [
    'dashboard',
    'new_session',
    'pure_terminal',
    'running_tasks',
    'ai_assist',
  ]);
  assert.ok(DEFAULT_RUNNING_TASKS.length >= 3);
});

test('навигация, спецклавиши терминала (TAB / история ↑↓) и команды CLI', () => {
  const initial = createInitialSynrixState();
  const inWorkspace = openProjectScreen(initial, 'proj_1');
  const inTerminal = setWorkspaceMode(inWorkspace, 'TERMINAL');
  const inPureTerminal = selectMenuItem(inTerminal, 'pure_terminal');
  const inRunningTasks = selectMenuItem(inPureTerminal, 'running_tasks');
  const inSettings = selectMenuItem(inRunningTasks, 'ai_assist');
  assert.equal(returnFromSubscreen(inSettings).currentScreen, 'WORKSPACE');
  assert.equal(toggleOrientationMode(inWorkspace).orientation, 'landscape');
  assert.equal(navigateToDashboardScreen(inWorkspace).currentScreen, 'DASHBOARD');
  assert.equal(setDrawerOpen(inWorkspace, false).drawerOpen, false);
  assert.equal(setStudioTab(inWorkspace, 'kotlin_code').activeTab, 'kotlin_code');

  assert.equal(CLI_PROMPT, 'user@synrix:~$');
  const nodes = createInitialNodes();
  assert.deepEqual(executeCliCommand('ls', nodes), {
    outputLines: ['main.kt    build.gradle'],
    shouldClear: false,
  });

  // Проверка автодополнения TAB и извлечения истории для стрелок ↑/↓
  assert.equal(autocompleteCliCommand('cat'), 'cat main.kt');
  assert.equal(autocompleteCliCommand('un'), 'uname -a');
  const cmds = extractCommandHistory([
    'SYNRIX Proot Shell v0.3',
    'user@synrix:~$ ls',
    'main.kt    build.gradle',
    'user@synrix:~$ pwd',
    '/home/user/synrix/project',
  ]);
  assert.deepEqual(cmds, ['ls', 'pwd']);
});

test('дублирование, удаление, переименование и сохранение проектов в локальном хранилище', () => {
  const mem = createMemoryStorage();
  const initialList = loadProjects(mem);
  assert.equal(initialList.length, 1);

  const customProject = createDefaultProjectRecord('Mobile Proot IDE', 2000);
  const savedList = upsertProject(initialList, customProject, mem);
  assert.equal(savedList.length, 2);

  // Дублирование проекта
  const duplicated = duplicateProjectRecord(savedList, customProject.id, mem, 3000);
  assert.equal(duplicated.length, 3);
  const copy = duplicated.find((p) => p.name === 'Mobile Proot IDE (копия)');
  assert.ok(copy);

  // Переименование проекта
  const renamed = renameProjectRecord(duplicated, customProject.id, 'SYNRIX Core', mem);
  assert.equal(renamed.find((p) => p.id === customProject.id)?.name, 'SYNRIX Core');

  // Удаление дубликата
  const afterDelete = deleteProjectRecord(renamed, copy.id, mem);
  assert.equal(afterDelete.length, 2);
  assert.equal(loadProjects(mem).some((p) => p.id === copy.id), false);

  saveAiSettings(
    { id: 1, providerName: 'DeepSeek', apiKey: 'sk-test-123', isLocalModel: false },
    mem
  );
  assert.equal(loadAiSettings(mem).providerName, 'DeepSeek');

  const updatedModels = markLocalModelDownloaded(loadLocalModels(mem), 'Llama-3', mem);
  assert.equal(updatedModels.find((m) => m.modelName === 'Llama-3')?.isDownloaded, true);
});

test('Snap-to-Grid (20dp), ограничение масштаба (0.5f..2.0f) и кривые Безье работают корректно', () => {
  assert.equal(SNAP_GRID_STEP, 20);
  assert.equal(MIN_CANVAS_ZOOM, 0.5);
  assert.equal(MAX_CANVAS_ZOOM, 2.0);
  assert.equal(snapToGrid(31), 40);
  assert.equal(snapToGrid(-29), -20);
  assert.equal(clampZoom(0.2), 0.5);
  assert.equal(clampZoom(3.5), 2.0);
  assert.equal(clampZoom(1.25), 1.25);

  const initial = createInitialNodes();
  const moved = moveNode(initial, 'node_main', 33, -47);
  const snapped = snapNodeToGrid(moved, 'node_main');
  assert.equal(snapped[0].x, 40);
  assert.equal(snapped[0].y, -40);

  const added = addEmptyNode(snapped);
  assert.equal(added.length, 2);
  assert.ok(addNodeFromCode(added, 'echo "SYNRIX"'));
  assert.equal(updateNode(added, 'node_main', { title: 'Main' })[0].title, 'Main');
  assert.equal(addConnection([], 'node_main', 'right', 'node_2', 'left').length, 1);

  const qPath = computeQuadraticBezierSvgPath({ x: 100, y: 120 }, { x: 260, y: 200 });
  assert.equal(
    qPath,
    'M 100.0 120.0 Q 180.0 120.0, 180.0 160.0 Q 180.0 200.0, 260.0 200.0'
  );
});

test('Kotlin-архитектура: градиент 06091D->0C1139 с переливом, цвет E9EAF4, спецклавиши терминала, Snap-to-Grid, HapticFeedback, свайп дашборда и Pinch-to-Zoom 0.5f..2.0f', () => {
  const root = process.cwd();
  const readKt = (rel: string) =>
    fs.readFileSync(path.join(root, 'android/app/src/main/java/com/synrix/app', rel), 'utf8');

  const theme = readKt('ui/theme/SynrixTheme.kt');
  assert.match(theme, /0xFF06091D/);
  assert.match(theme, /0xFF0C1139/);
  assert.match(theme, /0xFFE9EAF4/);
  assert.match(theme, /0x3DE9EAF4/);
  assert.match(theme, /rememberSynrixShimmerBrush/);
  assert.match(theme, /synrixShimmerBlue/);

  const models = readKt('models/SynrixModels.kt');
  assert.match(models, /fun snapToGridStep/);
  assert.match(models, /fun autocomplete/);
  assert.match(models, /fun extractSubmittedCommands/);

  const vm = readKt('viewmodel/SynrixViewModel.kt');
  assert.match(vm, /fun deleteProject/);
  assert.match(vm, /fun duplicateProject/);
  assert.match(vm, /fun snapNodeToGrid/);
  assert.match(vm, /fun interruptTerminalInput/);

  const dashboard = readKt('screens/DashboardScreen.kt');
  assert.match(dashboard, /SwipeableProjectDashboardCard/);
  assert.match(dashboard, /Дублировать/);
  assert.match(dashboard, /Удалить/);
  assert.match(dashboard, /Orientation\.Horizontal/);

  const realTerminal = readKt('screens/RealTerminalView.kt');
  assert.match(realTerminal, /TerminalSpecialKeysBar/);
  assert.match(realTerminal, /WindowInsets\.ime/);
  assert.match(realTerminal, /"ESC"/);
  assert.match(realTerminal, /"TAB"/);
  assert.match(realTerminal, /"CTRL"/);
  assert.match(realTerminal, /TextFieldValue/);

  const workspace = readKt('screens/WorkspaceScreen.kt');
  assert.match(workspace, /detectTransformGestures/);
  assert.match(workspace, /graphicsLayer/);
  assert.match(workspace, /coerceIn\(0\.5f, 2\.0f\)/);
  assert.match(workspace, /LocalHapticFeedback\.current/);
  assert.match(workspace, /HapticFeedbackType\.LongPress/);
  assert.match(workspace, /20\.dp\.toPx\(\)/);
  assert.match(workspace, /animateIntOffsetAsState/);
});
