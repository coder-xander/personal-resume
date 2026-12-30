import { flow } from '../../lib/figure';

export default {
  overview: flow('虚线是控制，实线是数据：控制核心只决定启停，数据不经过它', {
    cols: 4,
    rows: 3,
    rowH: 78,
    nodes: {
      entry: { at: [0, 0], text: '按键 · 蓝牙 · 网络' },
      core: { at: [1.5, 0], text: 'Device Core', hot: true },
      acq: { at: [0, 1.5], text: '采集' },
      bus: { at: [1.5, 1.5], text: '数据分发' },
      rec: { at: [3, 0.8], text: '录制' },
      pre: { at: [3, 1.5], text: '预览' },
      ext: { at: [3, 2.2], text: '其他应用' },
    },
    edges: [
      { from: 'entry', to: 'core' },
      { from: 'core', to: 'acq', ports: 'bt', dash: true, text: '启停' },
      { from: 'core', to: 'rec', ports: 'rt', dash: true, text: '启停' },
      { from: 'acq', to: 'bus', hot: true },
      { from: 'bus', to: 'rec', hot: true },
      { from: 'bus', to: 'pre', hot: true },
      { from: 'bus', to: 'ext', hot: true },
    ],
  }),
};
