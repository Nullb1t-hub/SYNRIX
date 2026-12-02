import React, { useRef, useState } from 'react';
import type { PortSide, SynrixNode } from '../synrix/nodes';

interface DraggableNodeCardProps {
  node: SynrixNode;
  zoom: number;
  activeAnchorSide: PortSide | null;
  onMove: (id: string, dx: number, dy: number) => void;
  onSnap: (id: string) => void;
  onHaptic?: () => void;
  onRename: (id: string, title: string) => void;
  onUpdateCode: (id: string, code: string) => void;
  onPortPointerDown: (
    nodeId: string,
    side: PortSide,
    event: React.PointerEvent<HTMLButtonElement>
  ) => void;
  registerPortRef: (
    nodeId: string,
    side: PortSide,
    el: HTMLButtonElement | null
  ) => void;
}

/**
 * Стеклянная карточка Нода (переливающийся градиент #06091D -> #0C1139):
 * - Перетаскивание учитывает текущий zoom канваса (0.5x..2.0x).
 * - При отпускании нода плавно примагничивается к узлам 20px-сетки (Snap-to-Grid).
 * - Вызывает тактильную отдачу при начале перетаскивания.
 */
export const DraggableNodeCard: React.FC<DraggableNodeCardProps> = ({
  node,
  zoom,
  activeAnchorSide,
  onMove,
  onSnap,
  onHaptic,
  onRename,
  onUpdateCode,
  onPortPointerDown,
  registerPortRef,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [isEditingTitle, setIsEditingTitle] = useState(false);
  const [titleDraft, setTitleDraft] = useState(node.title);
  const [isEditingCode, setIsEditingCode] = useState(false);
  const [codeDraft, setCodeDraft] = useState(node.code);

  const dragOriginRef = useRef<{
    startX: number;
    startY: number;
    lastX: number;
    lastY: number;
    moved: boolean;
  } | null>(null);

  const handleCardPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    if (isEditingTitle || isEditingCode) return;
    event.stopPropagation();
    dragOriginRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastY: event.clientY,
      moved: false,
    };
  };

  const handleCardPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragOriginRef.current;
    if (!state) return;

    if (!state.moved) {
      const totalDist = Math.hypot(
        event.clientX - state.startX,
        event.clientY - state.startY
      );
      if (totalDist < 5) return;
      state.moved = true;
      setIsDragging(true);
      onHaptic?.();
      event.currentTarget.setPointerCapture(event.pointerId);
    }

    const safeZoom = zoom > 0 ? zoom : 1;
    const dx = (event.clientX - state.lastX) / safeZoom;
    const dy = (event.clientY - state.lastY) / safeZoom;
    state.lastX = event.clientX;
    state.lastY = event.clientY;
    if (dx !== 0 || dy !== 0) {
      onMove(node.id, dx, dy);
    }
  };

  const handleCardPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = dragOriginRef.current;
    if (!state) return;
    const wasMoved = state.moved;
    if (wasMoved && event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragOriginRef.current = null;
    setIsDragging(false);
    if (wasMoved) {
      onSnap(node.id);
    }
  };

  const commitTitle = () => {
    onRename(node.id, titleDraft);
    setIsEditingTitle(false);
  };

  const commitCode = () => {
    onUpdateCode(node.id, codeDraft);
    setIsEditingCode(false);
  };

  const isActive = isDragging || isEditingTitle || isEditingCode || activeAnchorSide !== null;

  return (
    <div
      data-testid={`node-${node.id}`}
      data-x={Math.round(node.x)}
      data-y={Math.round(node.y)}
      style={{ transform: `translate3d(${node.x}px, ${node.y}px, 0)` }}
      className={[
        'absolute px-2.5 select-none',
        isDragging ? 'transition-none' : 'transition-transform duration-150 ease-out',
        isActive ? 'z-20' : 'z-10',
      ].join(' ')}
    >
      <div
        role="region"
        aria-label={`Нод ${node.title}`}
        onPointerDown={handleCardPointerDown}
        onPointerMove={handleCardPointerMove}
        onPointerUp={handleCardPointerUp}
        onPointerCancel={handleCardPointerUp}
        className={[
          'synrix-glass-card w-[280px] max-w-[calc(100vw-44px)] touch-none rounded-[14px] border p-3.5 font-mono transition-colors duration-150',
          isActive
            ? 'border-[#E9EAF4]/45'
            : 'border-[#E9EAF4]/25 hover:border-[#E9EAF4]/38',
          isDragging ? 'cursor-grabbing' : isEditingCode ? 'cursor-default' : 'cursor-grab',
        ].join(' ')}
      >
        <div className="flex items-center justify-between gap-2">
          {isEditingTitle ? (
            <input
              type="text"
              autoFocus
              aria-label="Редактировать название нода"
              value={titleDraft}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => setTitleDraft(e.target.value)}
              onBlur={commitTitle}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  commitTitle();
                } else if (e.key === 'Escape') {
                  setTitleDraft(node.title);
                  setIsEditingTitle(false);
                }
              }}
              className="min-w-0 flex-1 rounded-[6px] border border-[#E9EAF4]/30 bg-[#050810]/70 px-2 py-1 font-mono text-[13px] font-medium text-[#E9EAF4] focus:outline-none"
            />
          ) : (
            <button
              type="button"
              onClick={() => {
                setTitleDraft(node.title);
                setIsEditingTitle(true);
              }}
              title="Нажмите, чтобы переименовать"
              className="min-w-0 flex-1 truncate rounded-[6px] px-1 py-0.5 text-left font-mono text-[14px] font-medium text-[#E9EAF4] transition-colors hover:bg-[#E9EAF4]/8 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/35"
            >
              {node.title}
            </button>
          )}

          {isEditingCode && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={commitCode}
              className="synrix-blue-shimmer shrink-0 rounded-[6px] border border-[#E9EAF4]/25 px-2.5 py-1 font-mono text-[11px] font-medium text-[#E9EAF4]"
            >
              Готово
            </button>
          )}
        </div>

        <div
          onDoubleClick={() => {
            setCodeDraft(node.code);
            setIsEditingCode(true);
          }}
          title="Двойной клик для редактирования кода"
          className={[
            'mt-2.5 rounded-[10px] border bg-[#050810]/60 px-3 py-2 transition-colors',
            isEditingCode ? 'border-[#E9EAF4]/40' : 'border-[#E9EAF4]/18 hover:border-[#E9EAF4]/30',
          ].join(' ')}
        >
          {isEditingCode ? (
            <textarea
              autoFocus
              aria-label={`Редактировать код ${node.title}`}
              rows={4}
              value={codeDraft}
              onPointerDown={(e) => e.stopPropagation()}
              onChange={(e) => {
                setCodeDraft(e.target.value);
                onUpdateCode(node.id, e.target.value);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Escape' || ((e.metaKey || e.ctrlKey) && e.key === 'Enter')) {
                  commitCode();
                }
              }}
              className="w-full resize-y bg-transparent font-mono text-xs leading-[18px] text-[#E9EAF4] focus:outline-none"
            />
          ) : (
            <pre
              data-testid={`code-${node.id}`}
              className="line-clamp-6 whitespace-pre-wrap break-words font-mono text-xs leading-[18px] text-[#94A3B8]"
            >
              {node.code}
            </pre>
          )}
        </div>
      </div>

      {/* Левый порт */}
      <button
        ref={(el) => registerPortRef(node.id, 'left', el)}
        type="button"
        data-testid={`port-${node.id}-left`}
        aria-label={`Левый порт ${node.title}`}
        onPointerDown={(e) => {
          e.stopPropagation();
          onPortPointerDown(node.id, 'left', e);
        }}
        className={[
          'absolute top-1/2 left-0 h-[18px] w-[18px] -translate-y-1/2 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9EAF4]/45',
          activeAnchorSide === 'left'
            ? 'border-[#E9EAF4]/70 bg-[#0C1139]'
            : 'border-[#E9EAF4]/30 bg-[#06091D] hover:border-[#E9EAF4]/55',
        ].join(' ')}
      />

      {/* Правый порт */}
      <button
        ref={(el) => registerPortRef(node.id, 'right', el)}
        type="button"
        data-testid={`port-${node.id}-right`}
        aria-label={`Правый порт ${node.title}`}
        onPointerDown={(e) => {
          e.stopPropagation();
          onPortPointerDown(node.id, 'right', e);
        }}
        className={[
          'absolute top-1/2 right-0 h-[18px] w-[18px] -translate-y-1/2 rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#E9EAF4]/45',
          activeAnchorSide === 'right'
            ? 'border-[#E9EAF4]/70 bg-[#0C1139]'
            : 'border-[#E9EAF4]/30 bg-[#06091D] hover:border-[#E9EAF4]/55',
        ].join(' ')}
      />
    </div>
  );
};
