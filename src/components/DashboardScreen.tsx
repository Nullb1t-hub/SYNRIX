import React, { useRef, useState } from 'react';
import {
  ChevronRight,
  Copy,
  Folder,
  Pencil,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { decodeNodesData, type ProjectRecord } from '../synrix/storage';

interface DashboardScreenProps {
  projects: readonly ProjectRecord[];
  onOpenProject: (projectId: string) => void;
  onRequestRenameProject: (project: ProjectRecord) => void;
  onDuplicateProject: (projectId: string) => void;
  onDeleteProject: (projectId: string) => void;
  onCreateProject: () => void;
  onOpenAiSettings: () => void;
}

function formatProjectDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat('ru-RU', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(timestamp));
  } catch {
    return new Date(timestamp).toLocaleString();
  }
}

const REVEAL_WIDTH = 172;

interface SwipeableProjectRowProps {
  project: ProjectRecord;
  nodesCount: number;
  onOpen: () => void;
  onRename: () => void;
  onDuplicate: () => void;
  onDelete: () => void;
}

const SwipeableProjectRow: React.FC<SwipeableProjectRowProps> = ({
  project,
  nodesCount,
  onOpen,
  onRename,
  onDuplicate,
  onDelete,
}) => {
  const [offsetX, setOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const dragRef = useRef<{
    startX: number;
    startOffset: number;
    moved: boolean;
  } | null>(null);

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if ((event.target as HTMLElement).closest('button[data-no-swipe="true"]')) {
      return;
    }
    dragRef.current = {
      startX: event.clientX,
      startOffset: offsetX,
      moved: false,
    };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state) return;

    const deltaX = event.clientX - state.startX;
    if (!state.moved && Math.abs(deltaX) < 6) return;

    if (!state.moved) {
      state.moved = true;
      setIsDragging(true);
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    const next = Math.min(0, Math.max(-REVEAL_WIDTH, state.startOffset + deltaX));
    setOffsetX(next);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragRef.current;
    if (!state) return;

    if (state.moved && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    const wasMoved = state.moved;
    dragRef.current = null;
    setIsDragging(false);

    if (wasMoved) {
      setOffsetX((prev) => (prev < -REVEAL_WIDTH * 0.35 ? -REVEAL_WIDTH : 0));
    }
  };

  return (
    <div
      data-testid={`project-card-${project.id}`}
      className="relative overflow-hidden rounded-[14px]"
    >
      {/* Задняя панель действий: Дублировать и Удалить (видна только при свайпе, чтобы не просвечивать сквозь стекло) */}
      <div
        aria-hidden={offsetX >= -2}
        className={[
          'absolute inset-y-0 right-0 flex items-stretch gap-1.5 pl-2 transition-opacity duration-150',
          offsetX < -2 ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
      >
        <button
          type="button"
          tabIndex={offsetX < -2 ? 0 : -1}
          onClick={() => {
            setOffsetX(0);
            onDuplicate();
          }}
          aria-label={`Дублировать ${project.name}`}
          className="synrix-blue-shimmer flex w-[82px] flex-col items-center justify-center gap-1 rounded-[12px] border border-[#E9EAF4]/25 px-2 text-[10px] font-medium text-[#E9EAF4] transition-all hover:border-[#E9EAF4]/40"
        >
          <Copy className="h-4 w-4" aria-hidden="true" />
          <span>Дублировать</span>
        </button>

        <button
          type="button"
          tabIndex={offsetX < -2 ? 0 : -1}
          onClick={() => {
            setOffsetX(0);
            onDelete();
          }}
          aria-label={`Удалить ${project.name}`}
          className="flex w-[82px] flex-col items-center justify-center gap-1 rounded-[12px] border border-[#EF4444]/50 bg-[#EF4444]/20 px-2 text-[10px] font-medium text-[#FCA5A5] backdrop-blur-md transition-colors hover:bg-[#EF4444]/30"
        >
          <Trash2 className="h-4 w-4" aria-hidden="true" />
          <span>Удалить</span>
        </button>
      </div>

      {/* Передняя стеклянная карточка (переливающийся градиент #06091D -> #0C1139) */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ transform: `translate3d(${offsetX}px, 0, 0)` }}
        className={[
          'synrix-glass-card group relative z-10 flex w-full touch-pan-y select-none items-center gap-2 rounded-[14px] border px-4 py-3.5 hover:border-[#E9EAF4]/40',
          isDragging ? 'transition-none' : 'transition-transform duration-200 ease-out',
        ].join(' ')}
      >
        <button
          type="button"
          onClick={() => {
            if (offsetX < -10) {
              setOffsetX(0);
            } else {
              onOpen();
            }
          }}
          className="flex min-w-0 flex-1 items-center gap-3.5 text-left focus-visible:outline-none"
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-[#E9EAF4]/25 bg-[#050810]/60 shadow-[inset_0_1px_0_rgba(233,234,244,0.2)]">
            <Folder className="h-5 w-5 text-[#94A3B8]" aria-hidden="true" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="truncate text-[15px] font-semibold text-[#E9EAF4]">
              {project.name}
            </div>
            <div className="mt-1 text-xs text-[#64748B]">
              {formatProjectDate(project.lastModified)} · Нод: {nodesCount}
            </div>
          </div>
        </button>

        <button
          type="button"
          data-no-swipe="true"
          onClick={onRename}
          aria-label={`Переименовать ${project.name}`}
          title="Переименовать проект"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[8px] border border-transparent text-[#94A3B8] transition-colors hover:border-[#E9EAF4]/25 hover:bg-[#E9EAF4]/8 hover:text-[#E9EAF4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40"
        >
          <Pencil className="h-4 w-4" aria-hidden="true" />
        </button>

        <button
          type="button"
          data-no-swipe="true"
          onClick={onOpen}
          aria-label={`Открыть ${project.name}`}
          className="flex h-9 w-7 shrink-0 items-center justify-center text-[#64748B] transition-transform group-hover:translate-x-0.5 group-hover:text-[#E9EAF4]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

/**
 * Главный экран SYNRIX — Дашборд проектов ("SYNRIX PROJECTS") в стиле Glassmorphism (#06091D -> #0C1139).
 * Поддерживает свайп карточки влево для вызова кнопок "Дублировать" и "Удалить".
 */
export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  projects,
  onOpenProject,
  onRequestRenameProject,
  onDuplicateProject,
  onDeleteProject,
  onCreateProject,
  onOpenAiSettings,
}) => {
  return (
    <section
      aria-label="Дашборд проектов SYNRIX"
      className="flex flex-1 flex-col overflow-hidden px-4 py-5 font-mono sm:px-6 animate-[fadeIn_180ms_ease-out]"
    >
      <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col overflow-hidden">
        <div className="flex items-center justify-end">
          <button
            type="button"
            onClick={onOpenAiSettings}
            aria-label="Настройки ИИ (AI Assist)"
            className="synrix-glass-card flex h-9 items-center gap-2 rounded-[10px] border px-3 text-xs text-[#94A3B8] transition-all hover:border-[#E9EAF4]/40 hover:text-[#E9EAF4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40"
          >
            <Sparkles className="h-3.5 w-3.5 text-[#94A3B8]" aria-hidden="true" />
            <span>AI Assist</span>
          </button>
        </div>

        <h1 className="mt-3 mb-2 text-center text-2xl font-bold tracking-[0.14em] text-[#E9EAF4] sm:text-[26px]">
          SYNRIX PROJECTS
        </h1>
        <p className="mb-5 text-center text-[11px] text-[#64748B]">
          Свайпните карточку влево для дублирования или удаления
        </p>

        <div className="flex-1 space-y-3 overflow-y-auto pr-1">
          {projects.length === 0 ? (
            <div className="synrix-glass-card flex h-48 flex-col items-center justify-center rounded-[14px] border px-6 text-center">
              <p className="text-sm text-[#64748B]">
                Проектов пока нет. Нажмите &quot;Создать проект&quot;, чтобы начать.
              </p>
            </div>
          ) : (
            projects.map((project) => {
              const parsed = decodeNodesData(project.nodesData);
              return (
                <SwipeableProjectRow
                  key={project.id}
                  project={project}
                  nodesCount={parsed.nodes.length}
                  onOpen={() => onOpenProject(project.id)}
                  onRename={() => onRequestRenameProject(project)}
                  onDuplicate={() => onDuplicateProject(project.id)}
                  onDelete={() => onDeleteProject(project.id)}
                />
              );
            })
          )}
        </div>

        <div className="pt-4">
          <button
            type="button"
            onClick={onCreateProject}
            aria-label="+ Создать проект"
            className="synrix-blue-shimmer flex h-[54px] w-full items-center justify-center gap-2 rounded-[14px] border border-[#E9EAF4]/25 px-5 text-[15px] font-semibold text-[#E9EAF4] transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9EAF4]/40"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            <span>Создать проект</span>
          </button>
        </div>
      </div>
    </section>
  );
};
