import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Copy } from 'lucide-react';
import {
  createInitialSynrixState,
  navigateToDashboardScreen,
  openProjectScreen,
  returnFromSubscreen,
  selectMenuItem,
  setDrawerOpen,
  setStudioTab,
  setWorkspaceMode,
  toggleOrientationMode,
  type StudioTabId,
  type SynrixAppState,
  type SynrixNavId,
} from './synrix/navigation';
import {
  addConnection,
  addEmptyNode,
  createInitialNodes,
  moveNode,
  snapNodeToGrid,
  updateNode,
  type NodeConnection,
  type PortSide,
  type SynrixNode,
} from './synrix/nodes';
import {
  CLI_PROMPT,
  DEFAULT_RUNNING_TASKS,
  INITIAL_TERMINAL_HISTORY,
  createDefaultProjectRecord,
  decodeNodesData,
  deleteProjectRecord,
  duplicateProjectRecord,
  encodeNodesData,
  executeCliCommand,
  loadAiSettings,
  loadLocalModels,
  loadProjects,
  markLocalModelDownloaded,
  renameProjectRecord,
  saveAiSettings,
  upsertProject,
  type AiSettingsRecord,
  type CloudAiProvider,
  type LocalAiModelName,
  type LocalModelRecord,
  type ProjectRecord,
  type RunningProcessItem,
} from './synrix/storage';
import {
  BUILD_GRADLE_CODE,
  BUILD_GRADLE_PATH,
  KOTLIN_SOURCE_FILES,
} from './synrix/kotlinSources';
import { DashboardScreen } from './components/DashboardScreen';
import { AiSettingsScreen } from './components/AiSettingsScreen';
import { SynrixDrawer } from './components/SynrixDrawer';
import { SynrixCompactRail } from './components/SynrixCompactRail';
import { SynrixWorkspace } from './components/SynrixWorkspace';
import { PureTerminalScreen } from './components/RealCliTerminal';
import { RunningTasksScreen } from './components/RunningTasksScreen';
import { RenameProjectModal } from './components/RenameProjectModal';
import { CodeViewer } from './components/CodeViewer';

const STUDIO_TABS: readonly { id: StudioTabId; label: string }[] = [
  { id: 'preview', label: 'Превью UI' },
  { id: 'kotlin_code', label: 'Код Kotlin' },
  { id: 'build_gradle', label: 'build.gradle.kts' },
];

export default function App() {
  const [state, setState] = useState<SynrixAppState>(() =>
    createInitialSynrixState()
  );

  // Локальная БД (аналог Room AppDatabase: Project, AiSettings, LocalModel)
  const [projects, setProjects] = useState<ProjectRecord[]>(() => loadProjects());
  const [aiSettings, setAiSettings] = useState<AiSettingsRecord>(() =>
    loadAiSettings()
  );
  const [localModels, setLocalModels] = useState<LocalModelRecord[]>(() =>
    loadLocalModels()
  );

  // Состояние активного проекта
  const [nodes, setNodes] = useState<SynrixNode[]>(() => createInitialNodes());
  const [connections, setConnections] = useState<NodeConnection[]>([]);
  const [terminalInput, setTerminalInput] = useState('');
  const [terminalHistory, setTerminalHistory] = useState<string[]>(() => [
    ...INITIAL_TERMINAL_HISTORY,
  ]);
  const [runningTasks, setRunningTasks] = useState<RunningProcessItem[]>(() => [
    ...DEFAULT_RUNNING_TASKS,
  ]);

  // Диалог переименования проекта
  const [projectToRename, setProjectToRename] = useState<ProjectRecord | null>(
    null
  );

  // Настройки ИИ
  const [settingsSavedBanner, setSettingsSavedBanner] = useState(false);
  const [selectedLocalModel, setSelectedLocalModel] =
    useState<LocalAiModelName>('Phi-3');
  const [isDownloadingLocalModel, setIsDownloadingLocalModel] = useState(false);
  const [localDownloadProgress, setLocalDownloadProgress] = useState(0);
  const downloadTimerRef = useRef<number | null>(null);

  // Просмотрщик Kotlin-файлов
  const [selectedKotlinFileId, setSelectedKotlinFileId] = useState<string>(
    KOTLIN_SOURCE_FILES[0].id
  );
  const [copied, setCopied] = useState(false);

  const persistCurrentProject = useCallback(
    (
      overrideNodes?: SynrixNode[],
      overrideConnections?: NodeConnection[],
      overrideHistory?: string[]
    ) => {
      const activeId = state.activeProjectId;
      if (!activeId) return;
      setProjects((prevProjects) => {
        const existing = prevProjects.find((p) => p.id === activeId);
        if (!existing) return prevProjects;
        const updated: ProjectRecord = {
          ...existing,
          lastModified: Date.now(),
          terminalHistory: overrideHistory ?? terminalHistory,
          nodesData: encodeNodesData(
            overrideNodes ?? nodes,
            overrideConnections ?? connections
          ),
        };
        return upsertProject(prevProjects, updated);
      });
    },
    [state.activeProjectId, terminalHistory, nodes, connections]
  );

  useEffect(() => {
    const handleVisibilityOrUnload = () => {
      if (document.visibilityState === 'hidden') {
        persistCurrentProject();
      }
    };
    const handlePageHide = () => persistCurrentProject();

    document.addEventListener('visibilitychange', handleVisibilityOrUnload);
    window.addEventListener('pagehide', handlePageHide);
    window.addEventListener('beforeunload', handlePageHide);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityOrUnload);
      window.removeEventListener('pagehide', handlePageHide);
      window.removeEventListener('beforeunload', handlePageHide);
    };
  }, [persistCurrentProject]);

  useEffect(() => {
    return () => {
      if (downloadTimerRef.current !== null) {
        window.clearInterval(downloadTimerRef.current);
      }
    };
  }, []);

  const handleCreateProject = useCallback(() => {
    persistCurrentProject();
    const projectName = `SYNRIX Project #${projects.length + 1}`;
    const created = createDefaultProjectRecord(projectName);
    const nextList = upsertProject(projects, created);
    setProjects(nextList);

    const payload = decodeNodesData(created.nodesData);
    setNodes(payload.nodes);
    setConnections(payload.connections);
    setTerminalHistory([...created.terminalHistory]);
    setTerminalInput('');
    setState((prev) => openProjectScreen(prev, created.id));
  }, [persistCurrentProject, projects]);

  const handleOpenProject = useCallback(
    (projectId: string) => {
      persistCurrentProject();
      const target = projects.find((p) => p.id === projectId);
      if (!target) return;

      const payload = decodeNodesData(target.nodesData);
      setNodes(payload.nodes);
      setConnections(payload.connections);
      setTerminalHistory([...target.terminalHistory]);
      setTerminalInput('');
      setState((prev) => openProjectScreen(prev, target.id));
    },
    [persistCurrentProject, projects]
  );

  const handleRenameProjectSave = (newName: string) => {
    if (!projectToRename) return;
    setProjects((prev) =>
      renameProjectRecord(prev, projectToRename.id, newName)
    );
    setProjectToRename(null);
  };

  const handleDuplicateProject = useCallback(
    (projectId: string) => {
      persistCurrentProject();
      setProjects((prev) => duplicateProjectRecord(prev, projectId));
    },
    [persistCurrentProject]
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      setProjects((prev) => deleteProjectRecord(prev, projectId));
      if (state.activeProjectId === projectId) {
        setState((prev) => ({
          ...navigateToDashboardScreen(prev),
          activeProjectId: null,
        }));
      }
    },
    [state.activeProjectId]
  );

  const handleBackToDashboard = useCallback(() => {
    persistCurrentProject();
    setState((prev) => navigateToDashboardScreen(prev));
  }, [persistCurrentProject]);

  const handleSelectMenuItem = useCallback(
    (id: SynrixNavId) => {
      if (id === 'dashboard') {
        handleBackToDashboard();
        return;
      }
      if (id === 'ai_assist') {
        persistCurrentProject();
        setSettingsSavedBanner(false);
        setState((prev) => selectMenuItem(prev, 'ai_assist'));
        return;
      }
      setState((prev) => selectMenuItem(prev, id));
    },
    [handleBackToDashboard, persistCurrentProject]
  );

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'n') {
        event.preventDefault();
        handleCreateProject();
      } else if (
        event.key === 'Escape' &&
        state.activeTab === 'preview' &&
        state.currentScreen === 'WORKSPACE' &&
        state.orientation === 'portrait'
      ) {
        setState((prev) => setDrawerOpen(prev, false));
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleCreateProject, state.activeTab, state.currentScreen, state.orientation]);

  const activeKotlinFile =
    KOTLIN_SOURCE_FILES.find((f) => f.id === selectedKotlinFileId) ??
    KOTLIN_SOURCE_FILES[0];

  const activeCodeToCopy =
    state.activeTab === 'build_gradle' ? BUILD_GRADLE_CODE : activeKotlinFile.code;
  const activeCopyLabel =
    state.activeTab === 'build_gradle'
      ? 'Копировать build.gradle.kts'
      : `Копировать ${activeKotlinFile.fileName}`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(activeCodeToCopy);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = activeCodeToCopy;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  // --- Ноды ---
  const handleMoveNode = (id: string, dx: number, dy: number) => {
    setNodes((prev) => {
      const next = moveNode(prev, id, dx, dy);
      persistCurrentProject(next, undefined, undefined);
      return next;
    });
  };

  const handleSnapNode = (id: string) => {
    setNodes((prev) => {
      const next = snapNodeToGrid(prev, id);
      persistCurrentProject(next, undefined, undefined);
      return next;
    });
  };

  const handleRenameNode = (id: string, title: string) => {
    setNodes((prev) => {
      const next = updateNode(prev, id, { title });
      persistCurrentProject(next, undefined, undefined);
      return next;
    });
  };

  const handleUpdateNodeCode = (id: string, code: string) => {
    setNodes((prev) => {
      const next = updateNode(prev, id, { code });
      persistCurrentProject(next, undefined, undefined);
      return next;
    });
  };

  const handleAddNode = () => {
    setNodes((prev) => {
      const next = addEmptyNode(prev);
      persistCurrentProject(next, undefined, undefined);
      return next;
    });
  };

  const handleConnectPorts = (
    fromId: string,
    fromSide: PortSide,
    toId: string,
    toSide: PortSide
  ) => {
    setConnections((prev) => {
      const next = addConnection(prev, fromId, fromSide, toId, toSide);
      persistCurrentProject(undefined, next, undefined);
      return next;
    });
  };

  // --- Реальный CLI Терминал ---
  const handleSubmitTerminalCommand = () => {
    const trimmed = terminalInput.trim();
    const result = executeCliCommand(trimmed, nodes);
    const nextHistory = result.shouldClear
      ? []
      : [
          ...terminalHistory,
          `${CLI_PROMPT} ${trimmed}`,
          ...result.outputLines,
        ].slice(-120);

    setTerminalHistory(nextHistory);
    setTerminalInput('');
    persistCurrentProject(undefined, undefined, nextHistory);
  };

  const handleInterruptTerminal = () => {
    const nextHistory = [
      ...terminalHistory,
      `${CLI_PROMPT} ${terminalInput}^C`,
    ].slice(-120);
    setTerminalHistory(nextHistory);
    setTerminalInput('');
    persistCurrentProject(undefined, undefined, nextHistory);
  };

  const handleClearTerminal = () => {
    setTerminalHistory([]);
    persistCurrentProject(undefined, undefined, []);
  };

  // --- Настройки ИИ ---
  const handleSaveCloudSettings = () => {
    const saved = saveAiSettings({
      ...aiSettings,
      apiKey: aiSettings.apiKey.trim(),
      isLocalModel: false,
    });
    setAiSettings(saved);
    setSettingsSavedBanner(true);
  };

  const handleStartLocalDownload = () => {
    if (isDownloadingLocalModel) return;
    if (downloadTimerRef.current !== null) {
      window.clearInterval(downloadTimerRef.current);
    }

    setIsDownloadingLocalModel(true);
    setLocalDownloadProgress(5);
    const modelTarget = selectedLocalModel;
    let progress = 5;

    downloadTimerRef.current = window.setInterval(() => {
      progress = Math.min(100, progress + 15);
      setLocalDownloadProgress(progress);
      if (progress >= 100) {
        if (downloadTimerRef.current !== null) {
          window.clearInterval(downloadTimerRef.current);
          downloadTimerRef.current = null;
        }
        setIsDownloadingLocalModel(false);
        setLocalModels((prev) => markLocalModelDownloaded(prev, modelTarget));
        setAiSettings((prev) =>
          saveAiSettings({
            ...prev,
            isLocalModel: true,
          })
        );
      }
    }, 110);
  };

  const activeProject = projects.find((p) => p.id === state.activeProjectId);

  return (
    <div className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#050810] font-mono text-[#E9EAF4]">
      {/* Атмосферный размытый глубокий синий фон (#06091D -> #0C1139) под выразительным матовым стеклом */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -top-28 -left-24 h-[28rem] w-[28rem] rounded-full bg-[#151E5E]/55 blur-[110px] animate-[synrixOrbFloat_14s_ease-in-out_infinite]" />
        <div className="absolute top-1/3 left-1/2 h-80 w-80 -translate-x-1/2 rounded-full bg-[#0C1139]/75 blur-[120px]" />
        <div className="absolute -right-24 -bottom-28 h-[30rem] w-[30rem] rounded-full bg-[#06091D]/90 blur-[120px]" />
      </div>

      {/* Верхняя стеклянная панель студии */}
      <header className="synrix-glass-panel relative z-20 flex h-12 shrink-0 items-center justify-between gap-4 border-b px-4 sm:px-6">
        <span className="shrink-0 whitespace-nowrap font-mono text-sm font-bold tracking-[0.14em] text-[#E9EAF4]">
          SYNRIX
        </span>

        <nav
          aria-label="Режимы просмотра проекта"
          className="hidden items-center gap-1 rounded-[10px] border border-[#E9EAF4]/20 bg-[#050810]/55 p-1 backdrop-blur-md md:flex"
        >
          {STUDIO_TABS.map((tab) => {
            const isActive = state.activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setCopied(false);
                  setState((prev) => setStudioTab(prev, tab.id));
                }}
                aria-pressed={isActive}
                className={[
                  'shrink-0 whitespace-nowrap rounded-[7px] px-3 py-1 font-mono text-xs transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/35',
                  isActive
                    ? 'synrix-blue-shimmer border border-[#E9EAF4]/30 font-medium text-[#E9EAF4]'
                    : 'border border-transparent text-[#64748B] hover:text-[#E9EAF4]',
                ].join(' ')}
              >
                {tab.label}
              </button>
            );
          })}
        </nav>

        <button
          type="button"
          onClick={handleCopyCode}
          aria-label={activeCopyLabel}
          className="synrix-blue-shimmer flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-[8px] border border-[#E9EAF4]/25 px-3 py-1.5 font-mono text-xs font-medium text-[#E9EAF4] transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-[#E9EAF4]" aria-hidden="true" />
              <span>Скопировано</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
              <span>Копировать код</span>
            </>
          )}
        </button>
      </header>

      {/* Мобильная полоса переключения вкладок */}
      <nav
        aria-label="Режимы просмотра (мобильный)"
        className="synrix-glass-panel relative z-20 flex h-10 shrink-0 items-center gap-1 overflow-x-auto border-b px-3 md:hidden"
      >
        {STUDIO_TABS.map((tab) => {
          const isActive = state.activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setCopied(false);
                setState((prev) => setStudioTab(prev, tab.id));
              }}
              aria-pressed={isActive}
              className={[
                'shrink-0 whitespace-nowrap rounded-[7px] px-2.5 py-1 font-mono text-xs transition-all',
                isActive
                  ? 'synrix-blue-shimmer border border-[#E9EAF4]/30 font-medium text-[#E9EAF4]'
                  : 'border border-transparent text-[#64748B] hover:text-[#E9EAF4]',
              ].join(' ')}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>

      {/* Основной контент */}
      <div className="relative z-10 flex flex-1 overflow-hidden">
        {state.activeTab === 'preview' ? (
          state.currentScreen === 'DASHBOARD' ? (
            <DashboardScreen
              projects={projects}
              onOpenProject={handleOpenProject}
              onRequestRenameProject={setProjectToRename}
              onDuplicateProject={handleDuplicateProject}
              onDeleteProject={handleDeleteProject}
              onCreateProject={handleCreateProject}
              onOpenAiSettings={() => handleSelectMenuItem('ai_assist')}
            />
          ) : state.currentScreen === 'PURE_TERMINAL' ? (
            <PureTerminalScreen
              history={terminalHistory}
              input={terminalInput}
              onInputChange={setTerminalInput}
              onSubmitCommand={handleSubmitTerminalCommand}
              onInterruptTerminal={handleInterruptTerminal}
              onClearTerminal={handleClearTerminal}
              onToggleOrientation={() =>
                setState((prev) => toggleOrientationMode(prev))
              }
              onExit={() => setState((prev) => returnFromSubscreen(prev))}
            />
          ) : state.currentScreen === 'RUNNING_TASKS' ? (
            <RunningTasksScreen
              tasks={runningTasks}
              onToggleTask={(pid) =>
                setRunningTasks((prev) =>
                  prev.map((t) =>
                    t.pid === pid ? { ...t, isRunning: !t.isRunning } : t
                  )
                )
              }
              onBack={() => setState((prev) => returnFromSubscreen(prev))}
            />
          ) : state.currentScreen === 'AI_SETTINGS' ? (
            <AiSettingsScreen
              cloudProvider={aiSettings.providerName}
              apiKeyInput={aiSettings.apiKey}
              settingsSavedBanner={settingsSavedBanner}
              selectedLocalModel={selectedLocalModel}
              localModels={localModels}
              isDownloadingLocalModel={isDownloadingLocalModel}
              localDownloadProgress={localDownloadProgress}
              onBack={() => setState((prev) => returnFromSubscreen(prev))}
              onSelectCloudProvider={(provider: CloudAiProvider) => {
                setSettingsSavedBanner(false);
                setAiSettings((prev) => ({ ...prev, providerName: provider }));
              }}
              onApiKeyChange={(val) => {
                setSettingsSavedBanner(false);
                setAiSettings((prev) => ({ ...prev, apiKey: val }));
              }}
              onSaveCloudSettings={handleSaveCloudSettings}
              onSelectLocalModel={setSelectedLocalModel}
              onDownloadLocalModel={handleStartLocalDownload}
            />
          ) : (
            <div className="relative flex flex-1 overflow-hidden">
              {state.orientation === 'landscape' ? (
                <SynrixCompactRail
                  activeNavId={state.selectedMenuItem}
                  onSelectNav={handleSelectMenuItem}
                />
              ) : (
                <SynrixDrawer
                  open={state.drawerOpen}
                  activeNavId={state.selectedMenuItem}
                  projects={projects}
                  activeProjectId={state.activeProjectId}
                  activeProjectName={activeProject?.name ?? 'SYNRIX Project'}
                  onSelectNav={handleSelectMenuItem}
                  onSelectProject={handleOpenProject}
                  onRequestRenameActiveProject={() => {
                    if (activeProject) setProjectToRename(activeProject);
                  }}
                  onClose={() => setState((prev) => setDrawerOpen(prev, false))}
                />
              )}

              <SynrixWorkspace
                projectName={activeProject?.name ?? 'SYNRIX Project'}
                workspaceMode={state.workspaceMode}
                nodes={nodes}
                connections={connections}
                drawerOpen={state.drawerOpen}
                orientation={state.orientation}
                terminalInput={terminalInput}
                terminalHistory={terminalHistory}
                onBackToDashboard={handleBackToDashboard}
                onRequestRenameActiveProject={() => {
                  if (activeProject) setProjectToRename(activeProject);
                }}
                onOpenDrawer={() => setState((prev) => setDrawerOpen(prev, true))}
                onToggleOrientation={() =>
                  setState((prev) => toggleOrientationMode(prev))
                }
                onSelectWorkspaceMode={(mode) =>
                  setState((prev) => setWorkspaceMode(prev, mode))
                }
                onMoveNode={handleMoveNode}
                onSnapNode={handleSnapNode}
                onRenameNode={handleRenameNode}
                onUpdateNodeCode={handleUpdateNodeCode}
                onConnectPorts={handleConnectPorts}
                onAddNode={handleAddNode}
                onTerminalInputChange={setTerminalInput}
                onSubmitTerminalCommand={handleSubmitTerminalCommand}
                onInterruptTerminal={handleInterruptTerminal}
                onClearTerminal={handleClearTerminal}
              />
            </div>
          )
        ) : state.activeTab === 'kotlin_code' ? (
          <div className="flex flex-1 flex-col overflow-hidden">
            <div
              aria-label="Файлы Kotlin-проекта"
              className="synrix-glass-panel flex shrink-0 items-center gap-1.5 overflow-x-auto border-b px-4 py-2 sm:px-6"
            >
              {KOTLIN_SOURCE_FILES.map((file) => {
                const selected = file.id === activeKotlinFile.id;
                return (
                  <button
                    key={file.id}
                    type="button"
                    onClick={() => {
                      setCopied(false);
                      setSelectedKotlinFileId(file.id);
                    }}
                    aria-pressed={selected}
                    className={[
                      'shrink-0 whitespace-nowrap rounded-[8px] border px-2.5 py-1 font-mono text-xs transition-all',
                      selected
                        ? 'synrix-blue-shimmer border-[#E9EAF4]/30 font-medium text-[#E9EAF4]'
                        : 'border-[#E9EAF4]/12 bg-transparent text-[#64748B] hover:border-[#E9EAF4]/25 hover:text-[#E9EAF4]',
                    ].join(' ')}
                  >
                    {file.fileName}
                  </button>
                );
              })}
            </div>
            <CodeViewer
              filePath={activeKotlinFile.filePath}
              fileName={activeKotlinFile.fileName}
              code={activeKotlinFile.code}
            />
          </div>
        ) : (
          <CodeViewer
            filePath={BUILD_GRADLE_PATH}
            fileName="build.gradle.kts"
            code={BUILD_GRADLE_CODE}
          />
        )}
      </div>

      {projectToRename && (
        <RenameProjectModal
          initialName={projectToRename.name}
          onCancel={() => setProjectToRename(null)}
          onSave={handleRenameProjectSave}
        />
      )}
    </div>
  );
}
