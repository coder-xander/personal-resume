/**
 * Figure builders — 项目正文里的示意图。
 *
 * 每个函数返回一段内联 SVG，颜色全部来自 .fig-* 类名，随明暗主题切换。
 * 画布固定 720 宽，与正文栏等宽，图中 13px 文字即实际显示大小。
 */

const W = 720;

export interface Figure {
  svg: string;
  caption: string;
}

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

type Anchor = 'start' | 'middle' | 'end';

const text = (x: number, y: number, value: string, cls = '', anchor: Anchor = 'start') =>
  `<text class="fig-text ${cls}" x="${x}" y="${y}" text-anchor="${anchor}">${escape(value)}</text>`;

/** A box on opaque paper, so lines drawn earlier never show through it. */
const box = (cls: string, x: number, y: number, w: number, h: number, rx: number) => {
  const shape = `x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}"`;
  return `<rect class="fig-paper" ${shape} /><rect class="${cls}" ${shape} />`;
};

const frame = (height: number, body: string, caption: string): Figure => ({
  caption,
  svg: `<svg class="figure" viewBox="0 0 ${W} ${height}" role="img" aria-label="${escape(caption)}">${body}</svg>`,
});

/** Rough advance width at 13px: CJK is full-width, Latin a little over half. */
const measure = (value: string, size = 13) =>
  [...value].reduce((sum, char) => sum + (/[\u2e80-\uffef]/.test(char) ? size : size * 0.58), 0);

/* ---------- connectors ---------------------------------------------------- */

type Side = 'l' | 'r' | 't' | 'b';
type Point = [number, number];

const rounded = (points: Point[], radius = 10) => {
  let path = `M${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length - 1; i += 1) {
    const [px, py] = points[i - 1];
    const [x, y] = points[i];
    const [nx, ny] = points[i + 1];
    const before = Math.hypot(x - px, y - py);
    const after = Math.hypot(nx - x, ny - y);
    const r = Math.min(radius, before / 2, after / 2);
    if (r < 1) {
      path += `L${x} ${y}`;
      continue;
    }
    path += `L${x - ((x - px) / before) * r} ${y - ((y - py) / before) * r}`;
    path += `Q${x} ${y} ${x + ((nx - x) / after) * r} ${y + ((ny - y) / after) * r}`;
  }
  const last = points[points.length - 1];
  return `${path}L${last[0]} ${last[1]}`;
};

const arrow = ([x, y]: Point, [px, py]: Point, hot: boolean) => {
  const angle = Math.atan2(y - py, x - px);
  const wing = (turn: number) =>
    `${(x - 8 * Math.cos(angle + turn)).toFixed(1)} ${(y - 8 * Math.sin(angle + turn)).toFixed(1)}`;
  return `<path class="${hot ? 'fig-hot' : 'fig-soft'}" d="M${wing(0.5)}L${x} ${y}L${wing(-0.5)}" />`;
};

/* ---------- flow: boxes on a grid, joined by elbow connectors -------------- */

export interface FlowNode {
  /** Column and row; fractions are allowed for centring. */
  at: [number, number];
  text: string;
  sub?: string;
  hot?: boolean;
  /** plain = label without a box. */
  plain?: boolean;
  w?: number;
  h?: number;
}

export interface FlowEdge {
  from: string;
  to: string;
  text?: string;
  hot?: boolean;
  dash?: boolean;
  /** Exit and entry sides, e.g. "rb"; inferred from the layout when omitted. */
  ports?: `${Side}${Side}`;
  /** How far a same-side loop swings out. */
  swing?: number;
  /** Slides the exit and entry points along their sides. */
  slide?: Point;
  /** Nudges the label. */
  shift?: Point;
}

export const flow = (
  caption: string,
  options: { cols: number; rows: number; rowH?: number; nodes: Record<string, FlowNode>; edges: FlowEdge[]; pad?: number },
): Figure => {
  const { cols, rows, rowH = 84, nodes, edges, pad = 0 } = options;
  const colW = W / cols;
  const boxes = Object.fromEntries(
    Object.entries(nodes).map(([id, node]) => {
      const content = Math.max(measure(node.text), node.sub ? measure(node.sub, 11.5) : 0);
      const w = node.w ?? Math.max(76, Math.round(content + 32));
      const h = node.h ?? (node.sub ? 54 : 42);
      return [id, { ...node, w, h, x: colW * (node.at[0] + 0.5), y: pad + rowH * (node.at[1] + 0.5) }];
    }),
  );

  const port = (id: string, side: Side): Point => {
    const box = boxes[id];
    if (!box) throw new Error(`Unknown figure node: ${id}`);
    if (side === 'l') return [box.x - box.w / 2, box.y];
    if (side === 'r') return [box.x + box.w / 2, box.y];
    if (side === 't') return [box.x, box.y - box.h / 2];
    return [box.x, box.y + box.h / 2];
  };

  const lines = edges.map((edge) => {
    const a = boxes[edge.from];
    const b = boxes[edge.to];
    if (!a || !b) throw new Error(`Unknown figure edge: ${edge.from} → ${edge.to}`);
    const vertical = Math.abs(a.x - b.x) < 1;
    const inferred = vertical ? (b.y > a.y ? 'bt' : 'tb') : b.x > a.x ? 'rl' : 'lr';
    const [exit, entry] = (edge.ports ?? inferred) as unknown as [Side, Side];
    const slid = ([x, y]: Point, side: Side, by: number): Point =>
      side === 'l' || side === 'r' ? [x, y + by] : [x + by, y];
    const start = slid(port(edge.from, exit), exit, edge.slide?.[0] ?? 0);
    const end = slid(port(edge.to, entry), entry, edge.slide?.[1] ?? 0);
    const [x1, y1] = start;
    const [x2, y2] = end;
    const sideways = (side: Side) => side === 'l' || side === 'r';
    const swing = edge.swing ?? 26;

    let middle: Point[];
    if (sideways(exit) && sideways(entry)) {
      if (exit === entry) {
        const x = exit === 'r' ? Math.max(x1, x2) + swing : Math.min(x1, x2) - swing;
        middle = [[x, y1], [x, y2]];
      } else {
        const x = (x1 + x2) / 2;
        middle = y1 === y2 ? [] : [[x, y1], [x, y2]];
      }
    } else if (!sideways(exit) && !sideways(entry)) {
      if (exit === entry) {
        const y = exit === 'b' ? Math.max(y1, y2) + swing : Math.min(y1, y2) - swing;
        middle = [[x1, y], [x2, y]];
      } else {
        const y = (y1 + y2) / 2;
        middle = x1 === x2 ? [] : [[x1, y], [x2, y]];
      }
    } else {
      middle = sideways(exit) ? [[x2, y1]] : [[x1, y2]];
    }

    const points = [start, ...middle, end];
    let label = '';
    if (edge.text) {
      let best = 0;
      let at = 0;
      for (let i = 0; i < points.length - 1; i += 1) {
        const length = Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
        if (length > best + 1) {
          best = length;
          at = i;
        }
      }
      const [sx, sy] = points[at];
      const [ex, ey] = points[at + 1];
      const flat = Math.abs(ey - sy) < 1;
      const [dx, dy] = edge.shift ?? [0, 0];
      label = text(
        (sx + ex) / 2 + (flat ? 0 : 8) + dx,
        (sy + ey) / 2 + (flat ? -8 : 4) + dy,
        edge.text,
        `is-note is-over${edge.hot ? ' is-hot' : ''}`,
        flat ? 'middle' : 'start',
      );
    }
    const line = `<path class="${edge.hot ? 'fig-hot' : 'fig-soft'}${edge.dash ? ' is-dash' : ''}" d="${rounded(points)}" />`;
    return { line: line + arrow(end, points[points.length - 2], Boolean(edge.hot)), label };
  });

  const shapes = Object.values(boxes)
    .map((node) => {
      const label = node.sub
        ? text(node.x, node.y - 4, node.text, 'is-strong', 'middle') + text(node.x, node.y + 15, node.sub, 'is-note', 'middle')
        : text(node.x, node.y + 5, node.text, node.plain ? (node.hot ? 'is-hot' : '') : 'is-strong', 'middle');
      if (node.plain) return label;
      return box(node.hot ? 'fig-node' : 'fig-pane', node.x - node.w / 2, node.y - node.h / 2, node.w, node.h, 13) + label;
    })
    .join('');

  return frame(
    rows * rowH + pad * 2,
    lines.map(({ line }) => line).join('') + shapes + lines.map(({ label }) => label).join(''),
    caption,
  );
};

/* ---------- sequence: who tells whom, top to bottom ------------------------ */

export type SequenceStep =
  | { from: number; to: number; text: string; hot?: boolean; dash?: boolean }
  | { on: number; text: string; hot?: boolean };

export const sequence = (caption: string, lanes: string[], steps: SequenceStep[]): Figure => {
  const gap = W / lanes.length;
  const x = (lane: number) => gap * (lane + 0.5);
  const stepH = 46;
  const top = 44;
  const height = top + 30 + steps.length * stepH;

  const heads = lanes
    .map((name, lane) => {
      const w = Math.max(84, measure(name) + 30);
      return `<path class="fig-line is-dash" d="M${x(lane)} ${top}V${height - 6}" />${box('fig-pane', x(lane) - w / 2, 4, w, 36, 12)}${text(x(lane), 27, name, 'is-strong', 'middle')}`;
    })
    .join('');

  const body = steps
    .map((step, index) => {
      const y = top + 42 + index * stepH;
      if ('on' in step) {
        const w = measure(step.text) + 26;
        return `${box(`fig-chip${step.hot ? ' is-hot' : ''}`, x(step.on) - w / 2, y - 20, w, 30, 15)}${text(x(step.on), y, step.text, step.hot ? 'is-hot' : '', 'middle')}`;
      }
      const start: Point = [x(step.from), y];
      const end: Point = [x(step.to), y];
      return `<path class="${step.hot ? 'fig-hot' : 'fig-soft'}${step.dash ? ' is-dash' : ''}" d="M${start[0]} ${y}H${end[0]}" />${arrow(end, start, Boolean(step.hot))}${text((start[0] + end[0]) / 2, y - 9, step.text, step.hot ? 'is-over is-hot' : 'is-over', 'middle')}`;
    })
    .join('');

  return frame(height, heads + body, caption);
};

/* ---------- layers: a stack with the parts of each layer ------------------- */

export const layers = (
  caption: string,
  rows: { name: string; items: string[]; hot?: boolean }[],
): Figure => {
  const rowH = 58;
  const height = rows.length * rowH + (rows.length - 1) * 8 + 4;
  const body = rows
    .map((row, index) => {
      const y = 2 + index * (rowH + 8);
      let cursor = 168;
      const chips = row.items
        .map((item) => {
          const w = measure(item) + 26;
          const chip = `<rect class="fig-chip" x="${cursor}" y="${y + 14}" width="${w}" height="30" rx="15" />${text(cursor + w / 2, y + 34, item, '', 'middle')}`;
          cursor += w + 8;
          return chip;
        })
        .join('');
      if (cursor > W - 8) throw new Error(`Figure row too wide: ${row.name}`);
      return `<rect class="${row.hot ? 'fig-node' : 'fig-pane'}" x="1" y="${y}" width="${W - 2}" height="${rowH}" rx="14" />${text(20, y + 34, row.name, 'is-strong')}${chips}`;
    })
    .join('');
  return frame(height, body, caption);
};

/* ---------- segments: how data is laid out or cut --------------------------- */

export const segments = (
  caption: string,
  rows: { name: string; parts: { size: number; text?: string; hot?: boolean; gap?: boolean }[] }[],
): Figure => {
  const left = 112;
  const rowH = 62;
  const body = rows
    .map((row, index) => {
      const y = 8 + index * rowH;
      const total = row.parts.reduce((sum, part) => sum + part.size, 0);
      let cursor = left;
      const parts = row.parts
        .map((part) => {
          const w = ((W - left - 2) * part.size) / total;
          const cell = part.gap
            ? ''
            : `<rect class="${part.hot ? 'fig-node' : 'fig-pane'}" x="${cursor + 1.5}" y="${y}" width="${w - 3}" height="40" rx="8" />${part.text ? text(cursor + w / 2, y + 25, part.text, part.hot ? 'is-strong' : '', 'middle') : ''}`;
          cursor += w;
          return cell;
        })
        .join('');
      return text(0, y + 25, row.name) + parts;
    })
    .join('');
  return frame(rows.length * rowH - 4, body, caption);
};
