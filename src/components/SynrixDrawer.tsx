import React from 'react';
import { PanelLeftClose, Pencil } from 'lucide-react';
import {
  SYNRIX_NAV_ITEMS,
  type SynrixNavId,
} from '../synrix/navigation';
import type { ProjectRecord } from '../synrix/storage';
import { SidebarItem } from './SidebarItem';

interface SynrixDrawerProps {
  open: boolean;
  activeNavId: SynrixNavId;
  projects: readonly ProjectRecord[];
  activeProjectId: string | null;
  activeProjectName: string;
  onSelectNav: (id: SynrixNavId) => void;
  onSelectProject: (projectId: string) => void;
  onRequestRenameActiveProject: () => void;
  onClose: () => void;
}

/**
 * Выдвижное боковое меню SYNRIX в стиле Glassmorphism с кнопкой переименования активного проекта.
 */
export const SynrixDrawer: React.FC<SynrixDrawerProps> = ({
  open,
  activeNavId,
  projects,
  activeProjectId,
  activeProjectName,
  onSelectNav,
  onSelectProject,
  onRequestRenameActiveProject,
  onClose,
}) => {
  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={[
          'absolute inset-0 z-20 bg-[#03050A]/70 backdrop-blur-[2px] transition-opacity duration-200 md:hidden',
          open ? 'pointer-events-auto opacity-100' : 'pointer-events-none opacity-0',
        ].join(' ')}
      />

      <aside
        aria-label="Навигация SYNRIX"
        aria-hidden={!open}
        inert={!open}
        className={[
          'synrix-glass-panel z-30 flex w-[288px] max-w-[82vw] shrink-0 flex-col border-r px-4 py-5 font-mono transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]',
          open
            ? 'pointer-events-auto absolute inset-y-0 left-0 translate-x-0 md:static'
            : 'pointer-events-none absolute inset-y-0 left-0 -translate-x-full',
        ].join(' ')}
      >
        <div className="flex items-center justify-between px-2.5 py-2">
          <span className="font-mono text-[26px] leading-none font-bold tracking-[0.08em] text-[#E9EAF4] select-none">
            SYNRIX
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Скрыть боковое меню"
            tabIndex={open ? 0 : -1}
            className="flex h-10 w-10 items-center justify-center rounded-[10px] text-[#94A3B8] transition-colors hover:bg-[#E9EAF4]/8 hover:text-[#E9EAF4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/35"
          >
            <PanelLeftClose className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
          </button>
        </div>

        {/* Блок активного проекта с иконкой карандаша */}
        <div className="mt-3 flex items-center justify-between gap-2 rounded-[10px] border border-[#E9EAF4]/22 bg-[#050810]/55 px-3 py-2 shadow-[inset_0_1px_0_rgba(233,234,244,0.16)]">
          <span className="min-w-0 flex-1 truncate text-xs font-medium text-[#E9EAF4]">
            {activeProjectName}
          </span>
          <button
            type="button"
            onClick={onRequestRenameActiveProject}
            aria-label="Переименовать текущий проект"
            title="Переименовать проект"
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[6px] text-[#94A3B8] transition-colors hover:bg-[#E9EAF4]/10 hover:text-[#E9EAF4]"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <nav aria-label="Основные разделы" className="mt-4 flex flex-col gap-1">
          {SYNRIX_NAV_ITEMS.map((item) => (
            <SidebarItem
              key={item.id}
              title={item.label}
              icon={item.icon}
              selected={activeNavId === item.id}
              shortcutBadge={item.shortcut}
              onClick={() => onSelectNav(item.id)}
            />
          ))}
        </nav>

        <div className="mx-2 my-5 h-px bg-[#E9EAF4]/15" />

        <div className="flex min-h-0 flex-1 flex-col">
          <h2 className="px-3 py-1 font-mono text-[11px] font-medium tracking-[0.06em] text-[#64748B]">
            Проекты в базе
          </h2>
          <div className="mt-1.5 flex flex-col gap-1 overflow-y-auto">
            {projects.slice(0, 6).map((project) => {
              const isSelected = activeProjectId === project.id;
              return (
                <button
                  key={project.id}
                  type="button"
                  onClick={() => onSelectProject(project.id)}
                  aria-current={isSelected ? 'page' : undefined}
                  className={[
                    'w-full truncate rounded-[10px] px-3 py-2 text-left font-mono text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/35',
                    isSelected
                      ? 'synrix-blue-shimmer border border-[#E9EAF4]/25 text-[#E9EAF4]'
                      : 'border border-transparent text-[#94A3B8] hover:border-[#E9EAF4]/15 hover:bg-[#E9EAF4]/6 hover:text-[#E9EAF4]',
                  ].join(' ')}
                >
                  {project.name}
                </button>
              );
            })}
          </div>
        </div>
      </aside>
    </>
  );
};
