import { flow } from '../../lib/figure';

export default {
  overview: flow('按固定顺序执行，任何一步失败都会停下并给出提示', {
    cols: 4,
    rows: 1,
    rowH: 74,
    nodes: {
      s0: { at: [0, 0], text: '检查固件' },
      s1: { at: [1, 0], text: '刷写' },
      s2: { at: [2, 0], text: '重启' },
      s3: { at: [3, 0], text: '确认开机', hot: true },
    },
    edges: [
      { from: 's0', to: 's1' },
      { from: 's1', to: 's2' },
      { from: 's2', to: 's3', hot: true },
    ],
  }),
};
