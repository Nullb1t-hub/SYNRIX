/**
 * Чистая логика графа нодов, портов, кривых Безье и терминала SYNRIX.
 */

export type PortSide = 'left' | 'right';

export const SNAP_GRID_STEP = 20;
export const MIN_CANVAS_ZOOM = 0.5;
export const MAX_CANVAS_ZOOM = 2.0;

export interface SynrixNode {
  id: string;
  title: string;
  code: string;
  x: number;
  y: number;
}

export interface NodeConnection {
  id: string;
  fromNodeId: string;
  fromSide: PortSide;
  toNodeId: string;
  toSide: PortSide;
}

export interface Point2D {
  x: number;
  y: number;
}

export function createInitialNodes(): SynrixNode[] {
  return [
    {
      id: 'node_main',
      title: 'Main Code',
      code: 'fun main() {\n    println("Hello SYNRIX")\n}',
      x: 0,
      y: 0,
    },
  ];
}

export function snapToGrid(value: number, step = SNAP_GRID_STEP): number {
  if (step <= 0) return value;
  return Math.round(value / step) * step;
}

export function clampZoom(zoom: number): number {
  return Math.min(MAX_CANVAS_ZOOM, Math.max(MIN_CANVAS_ZOOM, zoom));
}

export function moveNode(
  nodes: readonly SynrixNode[],
  id: string,
  dx: number,
  dy: number
): SynrixNode[] {
  return nodes.map((node) =>
    node.id === id ? { ...node, x: node.x + dx, y: node.y + dy } : node
  );
}

/**
 * Плавно примагничивает ноду к ближайшему узлу сетки (20px/20dp) по завершении перетаскивания.
 */
export function snapNodeToGrid(
  nodes: readonly SynrixNode[],
  id: string,
  step = SNAP_GRID_STEP
): SynrixNode[] {
  return nodes.map((node) =>
    node.id === id
      ? { ...node, x: snapToGrid(node.x, step), y: snapToGrid(node.y, step) }
      : node
  );
}

/**
 * Создаёт пустую карточку нода с кодом по умолчанию (кнопка "+ Нода").
 */
export function addEmptyNode(nodes: readonly SynrixNode[]): SynrixNode[] {
  const nextIndex = nodes.length + 1;
  const step = ((nextIndex - 2) % 3) + 1;
  const newNode: SynrixNode = {
    id: `node_${nextIndex}_${Date.now()}`,
    title: 'Node',
    code: `fun node${nextIndex}() {\n    // Пустой узел SYNRIX\n}`,
    x: (step - 1) * 36,
    y: step * 140 - 40,
  };
  return [...nodes, newNode];
}

/**
 * Создаёт карточку нода из кода, введённого в терминале ("Сохранить как Ноду").
 */
export function addNodeFromCode(
  nodes: readonly SynrixNode[],
  code: string,
  title = 'Terminal Node'
): SynrixNode[] | null {
  const trimmed = code.trim();
  if (!trimmed) {
    return null;
  }
  const nextIndex = nodes.length + 1;
  const step = ((nextIndex - 2) % 3) + 1;
  const newNode: SynrixNode = {
    id: `node_term_${nextIndex}_${Date.now()}`,
    title: title.trim() || 'Terminal Node',
    code: trimmed,
    x: (step - 1) * 32,
    y: (step - 1) * 48 - 110,
  };
  return [...nodes, newNode];
}

export function updateNode(
  nodes: readonly SynrixNode[],
  id: string,
  patch: Partial<Pick<SynrixNode, 'title' | 'code'>>
): SynrixNode[] {
  return nodes.map((node) => {
    if (node.id !== id) return node;
    const nextTitle =
      patch.title !== undefined ? patch.title.trim() || 'Node' : node.title;
    const nextCode = patch.code !== undefined ? patch.code : node.code;
    return { ...node, title: nextTitle, code: nextCode };
  });
}

/**
 * Добавляет связь между двумя портами разных нодов без дубликатов.
 */
export function addConnection(
  connections: readonly NodeConnection[],
  fromNodeId: string,
  fromSide: PortSide,
  toNodeId: string,
  toSide: PortSide
): NodeConnection[] {
  if (fromNodeId === toNodeId) {
    return [...connections];
  }

  const duplicate = connections.some(
    (conn) =>
      (conn.fromNodeId === fromNodeId &&
        conn.fromSide === fromSide &&
        conn.toNodeId === toNodeId &&
        conn.toSide === toSide) ||
      (conn.fromNodeId === toNodeId &&
        conn.fromSide === toSide &&
        conn.toNodeId === fromNodeId &&
        conn.toSide === fromSide)
  );
  if (duplicate) {
    return [...connections];
  }

  return [
    ...connections,
    {
      id: `${fromNodeId}:${fromSide}->${toNodeId}:${toSide}`,
      fromNodeId,
      fromSide,
      toNodeId,
      toSide,
    },
  ];
}

/**
 * Строит плавную квадратичную кривую Безье (эквивалент Path.quadraticBezierTo) между двумя портами.
 */
export function computeQuadraticBezierSvgPath(start: Point2D, end: Point2D): string {
  const midX = (start.x + end.x) / 2;
  const midY = (start.y + end.y) / 2;
  const horizontalOffset = Math.max(Math.abs(end.x - start.x) * 0.25, 24);
  const c1x = end.x >= start.x ? midX : midX + horizontalOffset;
  const c1y = start.y;
  const c2x = 2 * midX - c1x;
  const c2y = end.y;
  return `M ${start.x.toFixed(1)} ${start.y.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${midX.toFixed(1)} ${midY.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${end.x.toFixed(1)} ${end.y.toFixed(1)}`;
}
