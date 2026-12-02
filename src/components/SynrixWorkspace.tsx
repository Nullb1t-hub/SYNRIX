import React, { useCallback, useLayoutEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  GitBranch,
  Menu,
  Minus,
  Pencil,
  Plus,
  RotateCw,
  Terminal,
} from 'lucide-react';
import type { OrientationMode, WorkspaceMode } from '../synrix/navigation';
import {
  SNAP_GRID_STEP,
  clampZoom,
  computeQuadraticBezierSvgPath,
  type NodeConnection,
  type Point2D,
  type PortSide,
  type SynrixNode,
} from '../synrix/nodes';
import { DraggableNodeCard } from './DraggableNodeCard';
import { RealCliTerminal } from './RealCliTerminal';

interface SynrixWorkspaceProps {
  projectName: string;
  workspaceMode: WorkspaceMode;
  nodes: readonly SynrixNode[];
  connections: readonly NodeConnection[];
  drawerOpen: boolean;
  orientation: OrientationMode;
  terminalInput: string;
  terminalHistory: readonly string[];
  onBackToDashboard: () => void;
  onRequestRenameActiveProject: () => void;
  onOpenDrawer: () => void;
  onToggleOrientation: () => void;
  onSelectWorkspaceMode: (mode: WorkspaceMode) => void;
  onMoveNode: (id: string, dx: number, dy: number) => void;
  onSnapNode: (id: string) => void;
  onRenameNode: (id: string, title: string) => void;
  onUpdateNodeCode: (id: string, code: string) => void;
  onConnectPorts: (
    fromNodeId: string,
    fromSide: PortSide,
    toNodeId: string,
    toSide: PortSide
  ) => void;
  onAddNode: () => void;
  onTerminalInputChange: (val: string) => void;
  onSubmitTerminalCommand: () => void;
  onInterruptTerminal: () => void;
  onClearTerminal: () => void;
}

interface ActivePortAnchor {
  nodeId: string;
  side: PortSide;
}

function triggerHapticFeedback(): void {
  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    navigator.vibrate(12);
  }
}

/**
 * Основная рабочая область SYNRIX в стиле выразительного матового стекла (#06091D -> #0C1139):
 * - Бесконечное полотно для нод с Pinch-to-Zoom / Wheel-Zoom (0.5x..2.0x), Pan и Snap-to-Grid (20px).
 * - Перетаскивание нод корректно работает при любом зуме.
 * - Тактильная отдача при начале перетаскивания ноды и переключении Терминал/Ноды.
 */
export const SynrixWorkspace: React.FC<SynrixWorkspaceProps> = ({
  projectName,
  workspaceMode,
  nodes,
  connections,
  drawerOpen,
  orientation,
  terminalInput,
  terminalHistory,
  onBackToDashboard,
  onRequestRenameActiveProject,
  onOpenDrawer,
  onToggleOrientation,
  onSelectWorkspaceMode,
  onMoveNode,
  onSnapNode,
  onRenameNode,
  onUpdateNodeCode,
  onConnectPorts,
  onAddNode,
  onTerminalInputChange,
  onSubmitTerminalCommand,
  onInterruptTerminal,
  onClearTerminal,
}) => {
  const stageRef = useRef<HTMLDivElement | null>(null);
  const canvasInnerRef = useRef<HTMLDivElement | null>(null);
  const portRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  const [stageSize, setStageSize] = useState<{ width: number; height: number }>({
    width: 800,
    height: 600,
  });
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<Point2D>({ x: 0, y: 0 });

  const [portCenters, setPortCenters] = useState<Record<string, Point2D>>({});
  const [activeAnchor, setActiveAnchor] = useState<ActivePortAnchor | null>(null);
  const activeAnchorRef = useRef<ActivePortAnchor | null>(null);
  const [dragPreviewEnd, setDragPreviewEnd] = useState<Point2D | null>(null);

  const activePointersRef = useRef<Map<number, Point2D>>(new Map());
  const pinchBaseRef = useRef<{ dist: number; zoom: number } | null>(null);
  const panStartRef = useRef<{ lastX: number; lastY: number } | null>(null);

  const updateActiveAnchor = useCallback((next: ActivePortAnchor | null) => {
    activeAnchorRef.current = next;
    setActiveAnchor(next);
  }, []);

  const registerPortRef = useCallback(
    (nodeId: string, side: PortSide, el: HTMLButtonElement | null) => {
      const key = `${nodeId}:${side}`;
      if (el) {
        portRefs.current.set(key, el);
      } else {
        portRefs.current.delete(key);
      }
    },
    []
  );

  const measurePorts = useCallback(() => {
    const stage = stageRef.current;
    const inner = canvasInnerRef.current;
    if (!stage || !inner) return;
    setStageSize({ width: stage.clientWidth, height: stage.clientHeight });

    const innerRect = inner.getBoundingClientRect();
    const safeZoom = zoom > 0 ? zoom : 1;
    const next: Record<string, Point2D> = {};

    portRefs.current.forEach((el, key) => {
      const rect = el.getBoundingClientRect();
      next[key] = {
        x: (rect.left - innerRect.left + rect.width / 2) / safeZoom,
        y: (rect.top - innerRect.top + rect.height / 2) / safeZoom,
      };
    });
    setPortCenters(next);
  }, [zoom]);

  useLayoutEffect(() => {
    if (workspaceMode !== 'NODES') return;
    measurePorts();
    const stage = stageRef.current;
    if (!stage || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(() => measurePorts());
    observer.observe(stage);
    return () => observer.disconnect();
  }, [measurePorts, nodes, connections, orientation, drawerOpen, workspaceMode, zoom, pan]);

  const handleCanvasPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === 'mouse') return;
    activePointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });
    event.currentTarget.setPointerCapture(event.pointerId);

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      pinchBaseRef.current = { dist: Math.max(dist, 1), zoom };
      panStartRef.current = null;
    } else if (activePointersRef.current.size === 1) {
      panStartRef.current = { lastX: event.clientX, lastY: event.clientY };
    }
  };

  const handleCanvasPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!activePointersRef.current.has(event.pointerId)) return;
    activePointersRef.current.set(event.pointerId, {
      x: event.clientX,
      y: event.clientY,
    });

    if (activePointersRef.current.size === 2 && pinchBaseRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      const scaleRatio = dist / pinchBaseRef.current.dist;
      setZoom(clampZoom(pinchBaseRef.current.zoom * scaleRatio));
      return;
    }

    if (activePointersRef.current.size === 1 && panStartRef.current) {
      const dx = event.clientX - panStartRef.current.lastX;
      const dy = event.clientY - panStartRef.current.lastY;
      panStartRef.current = { lastX: event.clientX, lastY: event.clientY };
      setPan((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
    }
  };

  const handleCanvasPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(event.pointerId);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    if (activePointersRef.current.size < 2) {
      pinchBaseRef.current = null;
    }
    if (activePointersRef.current.size === 1) {
      const remaining = Array.from(activePointersRef.current.values())[0];
      panStartRef.current = { lastX: remaining.x, lastY: remaining.y };
    } else {
      panStartRef.current = null;
    }
  };

  const handleCanvasWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const factor = event.deltaY < 0 ? 1.08 : 0.92;
    setZoom((prev) => clampZoom(Number((prev * factor).toFixed(3))));
  };

  const handlePortPointerDown = (
    nodeId: string,
    side: PortSide,
    event: React.PointerEvent<HTMLButtonElement>
  ) => {
    const inner = canvasInnerRef.current;
    if (!inner) return;

    const startX = event.clientX;
    const startY = event.clientY;
    let moved = false;

    const onWindowMove = (moveEvent: PointerEvent) => {
      const dist = Math.hypot(moveEvent.clientX - startX, moveEvent.clientY - startY);
      if (dist >= 4) {
        moved = true;
      }
      if (moved) {
        const innerRect = inner.getBoundingClientRect();
        const safeZoom = zoom > 0 ? zoom : 1;
        updateActiveAnchor({ nodeId, side });
        setDragPreviewEnd({
          x: (moveEvent.clientX - innerRect.left) / safeZoom,
          y: (moveEvent.clientY - innerRect.top) / safeZoom,
        });
      }
    };

    const onWindowUp = (upEvent: PointerEvent) => {
      window.removeEventListener('pointermove', onWindowMove);
      window.removeEventListener('pointerup', onWindowUp);
      window.removeEventListener('pointercancel', onWindowUp);

      if (moved) {
        const innerRect = inner.getBoundingClientRect();
        const safeZoom = zoom > 0 ? zoom : 1;
        const dropPoint: Point2D = {
          x: (upEvent.clientX - innerRect.left) / safeZoom,
          y: (upEvent.clientY - innerRect.top) / safeZoom,
        };

        let bestTarget: ActivePortAnchor | null = null;
        let bestDist = 42;
        portRefs.current.forEach((el, key) => {
          const [targetNodeId, targetSide] = key.split(':') as [string, PortSide];
          if (targetNodeId === nodeId) return;
          const rect = el.getBoundingClientRect();
          const cx = (rect.left - innerRect.left + rect.width / 2) / safeZoom;
          const cy = (rect.top - innerRect.top + rect.height / 2) / safeZoom;
          const d = Math.hypot(cx - dropPoint.x, cy - dropPoint.y);
          if (d <= bestDist) {
            bestDist = d;
            bestTarget = { nodeId: targetNodeId, side: targetSide };
          }
        });

        if (bestTarget) {
          onConnectPorts(
            nodeId,
            side,
            (bestTarget as ActivePortAnchor).nodeId,
            (bestTarget as ActivePortAnchor).side
          );
        }
        updateActiveAnchor(null);
        setDragPreviewEnd(null);
      } else {
        const prev = activeAnchorRef.current;
        if (!prev) {
          updateActiveAnchor({ nodeId, side });
        } else if (prev.nodeId === nodeId && prev.side === side) {
          updateActiveAnchor(null);
        } else {
          onConnectPorts(prev.nodeId, prev.side, nodeId, side);
          updateActiveAnchor(null);
        }
        setDragPreviewEnd(null);
      }
    };

    window.addEventListener('pointermove', onWindowMove);
    window.addEventListener('pointerup', onWindowUp);
    window.addEventListener('pointercancel', onWindowUp);
  };

  const activeStartPoint = activeAnchor
    ? portCenters[`${activeAnchor.nodeId}:${activeAnchor.side}`]
    : undefined;

  const gridSpacing = SNAP_GRID_STEP * zoom;
  const gridOffsetX = stageSize.width / 2 + pan.x;
  const gridOffsetY = stageSize.height / 2 + pan.y;

  return (
    <main
      aria-label="Рабочая область SYNRIX"
      className="relative flex flex-1 flex-col overflow-hidden font-mono"
    >
      {/* Верхняя стеклянная панель: меню, Проекты, название + карандаш, и одна иконка поворота экрана */}
      <div className="relative z-20 flex items-center justify-between gap-2 p-3">
        <div className="flex min-w-0 items-center gap-2">
          {orientation === 'portrait' && !drawerOpen && (
            <button
              type="button"
              onClick={onOpenDrawer}
              aria-label="Открыть боковое меню"
              className="synrix-glass-card flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border text-[#94A3B8] transition-all hover:border-[#E9EAF4]/40 hover:text-[#E9EAF4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40"
            >
              <Menu className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={onBackToDashboard}
            aria-label="Назад к проектам"
            className="synrix-glass-card flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border px-2.5 text-xs text-[#94A3B8] transition-all hover:border-[#E9EAF4]/40 hover:text-[#E9EAF4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Проекты</span>
          </button>

          <span className="truncate px-1 text-xs font-medium text-[#E9EAF4]">
            {projectName}
          </span>

          <button
            type="button"
            onClick={onRequestRenameActiveProject}
            aria-label="Переименовать проект"
            title="Переименовать проект"
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] border border-transparent text-[#94A3B8] transition-colors hover:border-[#E9EAF4]/25 hover:bg-[#E9EAF4]/8 hover:text-[#E9EAF4]"
          >
            <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <button
          type="button"
          onClick={onToggleOrientation}
          aria-label="Повернуть экран"
          aria-pressed={orientation === 'landscape'}
          title="Повернуть экран"
          className="synrix-glass-card flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] border text-[#94A3B8] transition-all hover:border-[#E9EAF4]/40 hover:text-[#E9EAF4] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40"
        >
          <RotateCw className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Рабочая область: либо классический CLI-терминал со спецклавишами, либо бесконечное полотно Нод */}
      {workspaceMode === 'TERMINAL' ? (
        <section
          aria-label="Терминал проекта SYNRIX"
          className="flex flex-1 flex-col overflow-hidden px-3 pb-1 sm:px-5 animate-[fadeIn_180ms_ease-out]"
        >
          <RealCliTerminal
            history={terminalHistory}
            input={terminalInput}
            onInputChange={onTerminalInputChange}
            onSubmitCommand={onSubmitTerminalCommand}
            onInterruptTerminal={onInterruptTerminal}
            onClearTerminal={onClearTerminal}
            glassFrame
          />
        </section>
      ) : (
        <div
          ref={stageRef}
          data-testid="infinite-nodes-canvas"
          data-zoom={zoom.toFixed(2)}
          onPointerDown={handleCanvasPointerDown}
          onPointerMove={handleCanvasPointerMove}
          onPointerUp={handleCanvasPointerUp}
          onPointerCancel={handleCanvasPointerUp}
          onWheel={handleCanvasWheel}
          className="relative flex flex-1 touch-none items-center justify-center overflow-hidden animate-[fadeIn_180ms_ease-out]"
        >
          {/* Бесконечная точечная сетка с шагом 20px, синхронизированная с панорамированием и зумом */}
          <svg
            className="pointer-events-none absolute inset-0 h-full w-full"
            aria-hidden="true"
          >
            <defs>
              <pattern
                id="synrix-dot-grid"
                x={gridOffsetX}
                y={gridOffsetY}
                width={gridSpacing}
                height={gridSpacing}
                patternUnits="userSpaceOnUse"
              >
                <circle
                  cx={0}
                  cy={0}
                  r={Math.max(0.65, Math.min(1.6, 0.95 * zoom))}
                  fill="#1A2246"
                />
                <circle
                  cx={gridSpacing}
                  cy={0}
                  r={Math.max(0.65, Math.min(1.6, 0.95 * zoom))}
                  fill="#1A2246"
                />
                <circle
                  cx={0}
                  cy={gridSpacing}
                  r={Math.max(0.65, Math.min(1.6, 0.95 * zoom))}
                  fill="#1A2246"
                />
                <circle
                  cx={gridSpacing}
                  cy={gridSpacing}
                  r={Math.max(0.65, Math.min(1.6, 0.95 * zoom))}
                  fill="#1A2246"
                />
              </pattern>
            </defs>
            <rect width="100%" height="100%" fill="url(#synrix-dot-grid)" />
          </svg>

          {/* Масштабируемый и панорамируемый контейнер с кривыми Безье и нодами */}
          <div
            ref={canvasInnerRef}
            style={{
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
            className="relative flex h-full w-full items-center justify-center"
          >
            <svg
              data-testid="graph-connections-layer"
              className="pointer-events-none absolute inset-0 z-0 h-full w-full overflow-visible"
              aria-hidden="true"
            >
              {connections.map((conn) => {
                const start = portCenters[`${conn.fromNodeId}:${conn.fromSide}`];
                const end = portCenters[`${conn.toNodeId}:${conn.toSide}`];
                if (!start || !end) return null;
                return (
                  <path
                    key={conn.id}
                    data-testid={`edge-${conn.id}`}
                    d={computeQuadraticBezierSvgPath(start, end)}
                    fill="none"
                    stroke="#3E52A8"
                    strokeWidth={2}
                    strokeLinecap="round"
                  />
                );
              })}

              {activeStartPoint && dragPreviewEnd && (
                <path
                  d={computeQuadraticBezierSvgPath(activeStartPoint, dragPreviewEnd)}
                  fill="none"
                  stroke="#94A3B8"
                  strokeWidth={2}
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                />
              )}
            </svg>

            {nodes.map((node) => (
              <DraggableNodeCard
                key={node.id}
                node={node}
                zoom={zoom}
                activeAnchorSide={
                  activeAnchor?.nodeId === node.id ? activeAnchor.side : null
                }
                onMove={onMoveNode}
                onSnap={onSnapNode}
                onHaptic={triggerHapticFeedback}
                onRename={onRenameNode}
                onUpdateCode={onUpdateNodeCode}
                onPortPointerDown={handlePortPointerDown}
                registerPortRef={registerPortRef}
              />
            ))}
          </div>

          {/* Панель управления масштабом (0.5x..2.0x) и сброс вида */}
          <div
            onPointerDown={(e) => e.stopPropagation()}
            className="synrix-glass-card absolute top-3 right-3 z-20 flex items-center gap-1 rounded-[10px] border p-1"
          >
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(Number((z - 0.25).toFixed(2))))}
              aria-label="Уменьшить масштаб"
              className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#94A3B8] transition-colors hover:bg-[#E9EAF4]/12 hover:text-[#E9EAF4]"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              aria-label="Сбросить масштаб"
              title="Сбросить масштаб (100%)"
              className="min-w-[44px] rounded-[6px] px-1.5 py-1 text-center text-[11px] font-medium tabular-nums text-[#E9EAF4] transition-colors hover:bg-[#E9EAF4]/12"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => setZoom((z) => clampZoom(Number((z + 0.25).toFixed(2))))}
              aria-label="Увеличить масштаб"
              className="flex h-7 w-7 items-center justify-center rounded-[6px] text-[#94A3B8] transition-colors hover:bg-[#E9EAF4]/12 hover:text-[#E9EAF4]"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Нижняя стеклянная панель-переключатель режимов с тактильной отдачей */}
      <div className="relative z-20 flex justify-center pb-4 pt-2">
        <div
          role="tablist"
          aria-label="Переключатель режимов рабочей области"
          className="synrix-glass-card flex items-center gap-1.5 rounded-[14px] border p-1.5"
        >
          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'TERMINAL'}
            onClick={() => {
              if (workspaceMode !== 'TERMINAL') {
                triggerHapticFeedback();
                onSelectWorkspaceMode('TERMINAL');
              }
            }}
            className={[
              'flex h-9 items-center gap-1.5 rounded-[10px] border px-3.5 font-mono text-[13px] whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40',
              workspaceMode === 'TERMINAL'
                ? 'synrix-blue-shimmer border-[#E9EAF4]/30 font-semibold text-[#E9EAF4]'
                : 'border-[#E9EAF4]/12 bg-transparent text-[#94A3B8] hover:border-[#E9EAF4]/25 hover:bg-[#E9EAF4]/6 hover:text-[#E9EAF4]',
            ].join(' ')}
          >
            <Terminal className="h-4 w-4" aria-hidden="true" />
            <span>Терминал</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'NODES'}
            onClick={() => {
              if (workspaceMode !== 'NODES') {
                triggerHapticFeedback();
                onSelectWorkspaceMode('NODES');
              }
            }}
            className={[
              'flex h-9 items-center gap-1.5 rounded-[10px] border px-3.5 font-mono text-[13px] whitespace-nowrap transition-all duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40',
              workspaceMode === 'NODES'
                ? 'synrix-blue-shimmer border-[#E9EAF4]/30 font-semibold text-[#E9EAF4]'
                : 'border-[#E9EAF4]/12 bg-transparent text-[#94A3B8] hover:border-[#E9EAF4]/25 hover:bg-[#E9EAF4]/6 hover:text-[#E9EAF4]',
            ].join(' ')}
          >
            <GitBranch className="h-4 w-4" aria-hidden="true" />
            <span>Ноды</span>
          </button>

          {workspaceMode === 'NODES' && (
            <button
              type="button"
              onClick={onAddNode}
              aria-label="+ Нода"
              className="synrix-blue-shimmer flex h-9 items-center gap-1.5 rounded-[10px] border border-[#E9EAF4]/25 px-3.5 font-mono text-[13px] font-medium text-[#E9EAF4] whitespace-nowrap transition-all focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#E9EAF4]/40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Нода</span>
            </button>
          )}
        </div>
      </div>
    </main>
  );
};
