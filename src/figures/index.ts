/** Figures for each project, keyed by project id. Markdown refers to them as
    `<div data-figure="name"></div>`; the project page swaps in the drawing. */
import type { Figure } from '../lib/figure';

const modules = import.meta.glob<{ default: Record<string, Figure> }>('./projects/*.ts', { eager: true });

const byProject = new Map(
  Object.entries(modules).map(([path, module]) => [path.split('/').pop()!.replace('.ts', ''), module.default]),
);

const PLACEHOLDER = /<div data-figure="([^"]+)"\s*><\/div>/g;

export const insertFigures = (projectId: string, html: string) => {
  const figures = byProject.get(projectId) ?? {};
  const used = new Set<string>();
  const result = html.replace(PLACEHOLDER, (_, name: string) => {
    const figure = figures[name];
    if (!figure) throw new Error(`${projectId}: figure "${name}" is not defined`);
    used.add(name);
    return `<figure class="article-figure"><div class="article-figure-scroll" tabindex="0" role="group" aria-label="示意图，可左右滚动" data-pagefind-ignore>${figure.svg}</div><figcaption>${figure.caption}<span class="article-figure-hint" data-pagefind-ignore>左右滑动查看全图</span></figcaption></figure>`;
  });
  const unused = Object.keys(figures).filter((name) => !used.has(name));
  if (unused.length) throw new Error(`${projectId}: unused figures ${unused.join(', ')}`);
  // Wide tables scroll inside their own box instead of widening the page.
  return result
    .replace(/<table>/g, '<div class="table-scroll"><table>')
    .replace(/<\/table>/g, '</table></div>');
};
