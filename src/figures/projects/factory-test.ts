import { flow } from '../../lib/figure';

export default {
  overview: flow('自动分析和人工确认进入同一份报告，结束后设备恢复可用', {
    cols: 4,
    rows: 2,
    rowH: 72,
    nodes: {
      probe: { at: [0, 0.5], text: '硬件检查' },
      rec: { at: [1, 0.5], text: '录制样本' },
      auto: { at: [2, 0], text: '自动分析' },
      man: { at: [2, 1], text: '人工确认' },
      rep: { at: [3, 0.5], text: '恢复并出报告', hot: true },
    },
    edges: [
      { from: 'probe', to: 'rec' },
      { from: 'rec', to: 'auto' },
      { from: 'rec', to: 'man' },
      { from: 'auto', to: 'rep', hot: true },
      { from: 'man', to: 'rep', hot: true },
    ],
  }),
};
