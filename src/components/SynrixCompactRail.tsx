import React from 'react';
import {
  SYNRIX_NAV_ITEMS,
  type SynrixNavId,
} from '../synrix/navigation';
import { renderNavIcon } from './SidebarItem';

interface SynrixCompactRailProps {
  activeNavId: SynrixNavId;
  onSelectNav: (id: SynrixNavId) => void;
}

/**
 * Компактная стеклянная панель для ландшафтного режима.
 */
export const SynrixCompactRail: React.FC<SynrixCompactRailProps> = ({
  activeNavId,
  onSelectNav,
}) => {
  return (
    <aside
      aria-label="Компактная навигация SYNRIX"
      className="synrix-glass-panel z-20 flex w-[68px] shrink-0 flex-col items-center border-r py-4 font-mono"
    >
      <span className="font-mono text-lg font-bold tracking-[0.08em] text-[#E9EAF4] select-none">
        SX
      </span>

      <nav
        aria-label="Иконки разделов"
        className="mt-5 flex flex-col items-center gap-2"
      >
        {SYNRIX_NAV_ITEMS.map((item) => {
          const selected = activeNavId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectNav(item.id)}
              title={item.label}
              aria-label={item.label}
              aria-current={selected ? 'page' : undefined}
              className={[
                'flex h-11 w-11 items-center justify-center rounded-[10px] transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/35',
                selected
                  ? 'synrix-blue-shimmer border border-[#E9EAF4]/30 text-[#E9EAF4]'
                  : 'border border-transparent text-[#94A3B8] hover:border-[#E9EAF4]/20 hover:bg-[#E9EAF4]/6 hover:text-[#E9EAF4]',
              ].join(' ')}
            >
              {renderNavIcon(item.icon, 'h-[19px] w-[19px]')}
            </button>
          );
        })}
      </nav>
    </aside>
  );
};
