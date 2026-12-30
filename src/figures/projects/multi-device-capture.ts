import { flow } from '../../lib/figure';

export default {
  overview: flow('一次多机录制：全员就绪后一起开始，各自保存，最后逐台核对', {
    cols: 4,
    rows: 3,
    rowH: 66,
    nodes: {
      user: { at: [0, 1], text: '操作者' },
      group: { at: [1, 1], text: '就绪检查', hot: true },
      a: { at: [2, 0], text: '设备 A' },
      b: { at: [2, 1], text: '设备 B' },
      c: { at: [2, 2], text: '设备 C' },
      sum: { at: [3, 1], text: '逐台核对', hot: true },
    },
    edges: [
      { from: 'user', to: 'group' },
      { from: 'group', to: 'a' },
      { from: 'group', to: 'b' },
      { from: 'group', to: 'c' },
      { from: 'a', to: 'sum', hot: true },
      { from: 'b', to: 'sum', hot: true },
      { from: 'c', to: 'sum', hot: true },
    ],
  }),
};
