import { flow } from '../../lib/figure';

export default {
  overview: flow('外设先通过检查，再与设备数据进入同一次录制', {
    cols: 4,
    rows: 2,
    rowH: 72,
    nodes: {
      ext: { at: [0, 0], text: '穿戴外设' },
      check: { at: [1.1, 0], text: '录制前检查' },
      dev: { at: [1.1, 1], text: '设备采集' },
      rec: { at: [2.1, 0.5], text: '同一次录制', hot: true },
      out: { at: [3.1, 0.5], text: '完整性检查' },
    },
    edges: [
      { from: 'ext', to: 'check' },
      { from: 'check', to: 'rec' },
      { from: 'dev', to: 'rec' },
      { from: 'rec', to: 'out', hot: true },
    ],
  }),
};
