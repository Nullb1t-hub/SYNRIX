/**
 * Чистая бизнес-логика навигации SYNRIX:
 * Дашборд -> Рабочая область -> Чистый терминал -> Активные задачи -> Настройки ИИ.
 */

export type AppScreen =
  | 'DASHBOARD'
  | 'WORKSPACE'
  | 'PURE_TERMINAL'
  | 'RUNNING_TASKS'
  | 'AI_SETTINGS';

export type SynrixNavId =
  | 'dashboard'
  | 'new_session'
  | 'pure_terminal'
  | 'running_tasks'
  | 'ai_assist';

export type SynrixIconKey = 'folder' | 'add' | 'terminal' | 'cpu' | 'bot';

export type StudioTabId = 'preview' | 'kotlin_code' | 'build_gradle';

export type OrientationMode = 'portrait' | 'landscape';

export type WorkspaceMode = 'TERMINAL' | 'NODES';

export interface SynrixNavItem {
  id: SynrixNavId;
  label: string;
  icon: SynrixIconKey;
  shortcut?: string;
}

export interface SynrixAppState {
  currentScreen: AppScreen;
  activeProjectId: string | null;
  drawerOpen: boolean;
  selectedMenuItem: SynrixNavId;
  activeTab: StudioTabId;
  orientation: OrientationMode;
  workspaceMode: WorkspaceMode;
}

export const SYNRIX_PALETTE = {
  background: '#050810',
  gradientStart: '#06091D',
  gradientEnd: '#0C1139',
  glassBorder: 'rgba(233, 234, 244, 0.24)',
  textPrimary: '#E9EAF4',
  textSecondary: '#94A3B8',
  textMuted: '#64748B',
} as const;

export const SYNRIX_NAV_ITEMS: readonly SynrixNavItem[] = [
  {
    id: 'dashboard',
    label: 'Все проекты',
    icon: 'folder',
  },
  {
    id: 'new_session',
    label: 'New Session',
    icon: 'add',
    shortcut: '⌘ N',
  },
  {
    id: 'pure_terminal',
    label: 'Pure Terminal',
    icon: 'terminal',
  },
  {
    id: 'running_tasks',
    label: 'Running Tasks',
    icon: 'cpu',
  },
  {
    id: 'ai_assist',
    label: 'AI Assist',
    icon: 'bot',
  },
] as const;

export function createInitialSynrixState(): SynrixAppState {
  return {
    currentScreen: 'DASHBOARD',
    activeProjectId: null,
    drawerOpen: true,
    selectedMenuItem: 'new_session',
    activeTab: 'preview',
    orientation: 'portrait',
    workspaceMode: 'NODES',
  };
}

export function selectMenuItem(
  state: SynrixAppState,
  navId: SynrixNavId
): SynrixAppState {
  switch (navId) {
    case 'dashboard':
      return {
        ...state,
        currentScreen: 'DASHBOARD',
        selectedMenuItem: 'new_session',
      };
    case 'pure_terminal':
      return {
        ...state,
        currentScreen: 'PURE_TERMINAL',
        selectedMenuItem: 'pure_terminal',
      };
    case 'running_tasks':
      return {
        ...state,
        currentScreen: 'RUNNING_TASKS',
        selectedMenuItem: 'running_tasks',
      };
    case 'ai_assist':
      return {
        ...state,
        currentScreen: 'AI_SETTINGS',
        selectedMenuItem: 'ai_assist',
      };
    case 'new_session':
    default:
      return {
        ...state,
        currentScreen: state.activeProjectId ? 'WORKSPACE' : 'DASHBOARD',
        selectedMenuItem: 'new_session',
        workspaceMode: 'NODES',
      };
  }
}

export function openProjectScreen(
  state: SynrixAppState,
  projectId: string
): SynrixAppState {
  return {
    ...state,
    currentScreen: 'WORKSPACE',
    activeProjectId: projectId,
    selectedMenuItem: 'new_session',
    workspaceMode: 'NODES',
  };
}

export function navigateToDashboardScreen(state: SynrixAppState): SynrixAppState {
  return {
    ...state,
    currentScreen: 'DASHBOARD',
    selectedMenuItem: 'new_session',
  };
}

export function returnFromSubscreen(state: SynrixAppState): SynrixAppState {
  return {
    ...state,
    currentScreen: state.activeProjectId ? 'WORKSPACE' : 'DASHBOARD',
    selectedMenuItem: 'new_session',
  };
}

export function setWorkspaceMode(
  state: SynrixAppState,
  workspaceMode: WorkspaceMode
): SynrixAppState {
  return {
    ...state,
    workspaceMode,
    selectedMenuItem: 'new_session',
  };
}

export function toggleOrientationMode(state: SynrixAppState): SynrixAppState {
  return {
    ...state,
    orientation: state.orientation === 'portrait' ? 'landscape' : 'portrait',
  };
}

export function setDrawerOpen(
  state: SynrixAppState,
  drawerOpen: boolean
): SynrixAppState {
  return {
    ...state,
    drawerOpen,
  };
}

export function setStudioTab(
  state: SynrixAppState,
  activeTab: StudioTabId
): SynrixAppState {
  return {
    ...state,
    activeTab,
  };
}
