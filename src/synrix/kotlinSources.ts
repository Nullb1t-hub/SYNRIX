import mainActivityKt from '../../android/app/src/main/java/com/synrix/app/MainActivity.kt?raw';
import synrixModelsKt from '../../android/app/src/main/java/com/synrix/app/models/SynrixModels.kt?raw';
import synrixDatabaseKt from '../../android/app/src/main/java/com/synrix/app/database/SynrixDatabase.kt?raw';
import synrixViewModelKt from '../../android/app/src/main/java/com/synrix/app/viewmodel/SynrixViewModel.kt?raw';
import dashboardScreenKt from '../../android/app/src/main/java/com/synrix/app/screens/DashboardScreen.kt?raw';
import workspaceScreenKt from '../../android/app/src/main/java/com/synrix/app/screens/WorkspaceScreen.kt?raw';
import realTerminalViewKt from '../../android/app/src/main/java/com/synrix/app/screens/RealTerminalView.kt?raw';
import runningTasksScreenKt from '../../android/app/src/main/java/com/synrix/app/screens/RunningTasksScreen.kt?raw';
import aiSettingsScreenKt from '../../android/app/src/main/java/com/synrix/app/screens/AiSettingsScreen.kt?raw';
import synrixThemeKt from '../../android/app/src/main/java/com/synrix/app/ui/theme/SynrixTheme.kt?raw';
import buildGradleKts from '../../android/app/build.gradle.kts?raw';

export interface KotlinSourceFile {
  id: string;
  fileName: string;
  filePath: string;
  code: string;
}

export const KOTLIN_SOURCE_FILES: readonly KotlinSourceFile[] = [
  {
    id: 'main_activity',
    fileName: 'MainActivity.kt',
    filePath: 'app/src/main/java/com/synrix/app/MainActivity.kt',
    code: mainActivityKt,
  },
  {
    id: 'database',
    fileName: 'SynrixDatabase.kt',
    filePath: 'app/src/main/java/com/synrix/app/database/SynrixDatabase.kt',
    code: synrixDatabaseKt,
  },
  {
    id: 'viewmodel',
    fileName: 'SynrixViewModel.kt',
    filePath: 'app/src/main/java/com/synrix/app/viewmodel/SynrixViewModel.kt',
    code: synrixViewModelKt,
  },
  {
    id: 'models',
    fileName: 'SynrixModels.kt',
    filePath: 'app/src/main/java/com/synrix/app/models/SynrixModels.kt',
    code: synrixModelsKt,
  },
  {
    id: 'dashboard_screen',
    fileName: 'DashboardScreen.kt',
    filePath: 'app/src/main/java/com/synrix/app/screens/DashboardScreen.kt',
    code: dashboardScreenKt,
  },
  {
    id: 'workspace_screen',
    fileName: 'WorkspaceScreen.kt',
    filePath: 'app/src/main/java/com/synrix/app/screens/WorkspaceScreen.kt',
    code: workspaceScreenKt,
  },
  {
    id: 'real_terminal',
    fileName: 'RealTerminalView.kt',
    filePath: 'app/src/main/java/com/synrix/app/screens/RealTerminalView.kt',
    code: realTerminalViewKt,
  },
  {
    id: 'running_tasks',
    fileName: 'RunningTasksScreen.kt',
    filePath: 'app/src/main/java/com/synrix/app/screens/RunningTasksScreen.kt',
    code: runningTasksScreenKt,
  },
  {
    id: 'ai_settings_screen',
    fileName: 'AiSettingsScreen.kt',
    filePath: 'app/src/main/java/com/synrix/app/screens/AiSettingsScreen.kt',
    code: aiSettingsScreenKt,
  },
  {
    id: 'theme',
    fileName: 'SynrixTheme.kt',
    filePath: 'app/src/main/java/com/synrix/app/ui/theme/SynrixTheme.kt',
    code: synrixThemeKt,
  },
] as const;

export const BUILD_GRADLE_PATH = 'app/build.gradle.kts';
export const BUILD_GRADLE_CODE: string = buildGradleKts;
