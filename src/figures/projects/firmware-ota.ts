import { flow } from '../../lib/figure';

export default {
  overview: flow('A/B 升级：新版本先试运行，正常才确认，否则回到旧版本', {
    cols: 4,
    rows: 2,
    rowH: 92,
    pad: 22,
    nodes: {
      ok: { at: [0, 0], text: '当前版本', hot: true },
      write: { at: [1, 0], text: '写入新版本' },
      swap: { at: [2, 0], text: '切换' },
      trial: { at: [3, 0], text: '试运行' },
      back: { at: [3, 1], text: '回到旧版本' },
    },
    edges: [
      { from: 'ok', to: 'write' },
      { from: 'write', to: 'swap' },
      { from: 'swap', to: 'trial' },
      { from: 'trial', to: 'ok', ports: 'tt', text: '运行正常，确认升级', hot: true, swing: 16 },
      { from: 'trial', to: 'back', text: '不正常', shift: [-52, 0] },
      { from: 'back', to: 'ok', ports: 'lb', text: '恢复到升级前' },
    ],
  }),
};
