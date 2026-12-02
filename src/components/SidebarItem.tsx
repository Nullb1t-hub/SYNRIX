import React from 'react';
import {
  Bot,
  Cpu,
  FolderOpen,
  SquarePlus,
  Terminal,
} from 'lucide-react';
import type { SynrixIconKey } from '../synrix/navigation';

interface SidebarItemProps {
  title: string;
  icon: SynrixIconKey;
  selected: boolean;
  shortcutBadge?: string;
  onClick: () => void;
}

export function renderNavIcon(icon: SynrixIconKey, className: string) {
  switch (icon) {
    case 'folder':
      return <FolderOpen className={className} strokeWidth={1.75} aria-hidden="true" />;
    case 'add':
      return <SquarePlus className={className} strokeWidth={1.75} aria-hidden="true" />;
    case 'terminal':
      return <Terminal className={className} strokeWidth={1.75} aria-hidden="true" />;
    case 'cpu':
      return <Cpu className={className} strokeWidth={1.75} aria-hidden="true" />;
    case 'bot':
      return <Bot className={className} strokeWidth={1.75} aria-hidden="true" />;
  }
}

/**
 * Пункт бокового меню SYNRIX в стиле Glassmorphism (обводка на основе #E9EAF4).
 */
export const SidebarItem: React.FC<SidebarItemProps> = ({
  title,
  icon,
  selected,
  shortcutBadge,
  onClick,
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={selected ? 'page' : undefined}
      className={[
        'group flex w-full items-center justify-between rounded-[10px] px-3 py-2.5 text-left font-mono text-[13px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/35',
        selected
          ? 'synrix-blue-shimmer border border-[#E9EAF4]/25 font-semibold text-[#E9EAF4]'
          : 'border border-transparent bg-transparent font-normal text-[#94A3B8] hover:border-[#E9EAF4]/15 hover:bg-[#0C1139]/45 hover:text-[#E9EAF4]',
      ].join(' ')}
    >
      <span className="flex min-w-0 items-center gap-3">
        {renderNavIcon(
          icon,
          selected
            ? 'h-[18px] w-[18px] shrink-0 text-[#E9EAF4]'
            : 'h-[18px] w-[18px] shrink-0 text-[#94A3B8] group-hover:text-[#E9EAF4]'
        )}
        <span className="truncate whitespace-nowrap">{title}</span>
      </span>

      {shortcutBadge && (
        <kbd
          className={[
            'ml-2 shrink-0 rounded-[5px] border bg-[#050810]/65 px-1.5 py-0.5 font-mono text-[11px] font-medium tracking-wide whitespace-nowrap',
            selected
              ? 'border-[#E9EAF4]/28 text-[#94A3B8]'
              : 'border-[#E9EAF4]/16 text-[#64748B]',
          ].join(' ')}
        >
          {shortcutBadge}
        </kbd>
      )}
    </button>
  );
};
