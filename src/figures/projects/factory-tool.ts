import { flow } from '../../lib/figure';

export default {
  overview: flow('每一步写入后都读回确认，无法确认的结果单独处理', {
    cols: 4,
    rows: 3,
    rowH: 66,
    nodes: {
      plug: { at: [0, 1], text: '连接设备' },
      write: { at: [1, 1], text: '执行并读回' },
      ok: { at: [2.1, 0], text: '确认成功', hot: true },
      bad: { at: [2.1, 1], text: '确认失败' },
      unk: { at: [2.1, 2], text: '暂时无法确认' },
      next: { at: [3.1, 0], text: '下一步', hot: true },
      undo: { at: [3.1, 1], text: '恢复' },
      later: { at: [3.1, 2], text: '重连后核对' },
    },
    edges: [
      { from: 'plug', to: 'write' },
      { from: 'write', to: 'ok', hot: true },
      { from: 'write', to: 'bad' },
      { from: 'write', to: 'unk' },
      { from: 'ok', to: 'next', hot: true },
      { from: 'bad', to: 'undo' },
      { from: 'unk', to: 'later' },
    ],
  }),
};
