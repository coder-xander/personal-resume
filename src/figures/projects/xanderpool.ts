import { flow, segments } from '../../lib/figure';

export default {
  pick: flow('提交任务时依次判断：先用空闲线程，再考虑扩容，最后排到任务最少的线程', {
    cols: 4,
    rows: 2,
    rowH: 96,
    nodes: {
      submit: { at: [0, 0], text: '提交任务' },
      idle: { at: [1, 0], text: '有空闲线程？' },
      grow: { at: [2, 0], text: '未到线程上限？' },
      least: { at: [3, 0], text: '任务最少的线程' },
      use: { at: [1, 1], text: '直接交给它', hot: true },
      create: { at: [2, 1], text: '新建线程', hot: true },
      queue: { at: [3, 1], text: '进入它的队列', hot: true },
    },
    edges: [
      { from: 'submit', to: 'idle' },
      { from: 'idle', to: 'grow', text: '否' },
      { from: 'grow', to: 'least', text: '否' },
      { from: 'idle', to: 'use', text: '是', hot: true },
      { from: 'grow', to: 'create', text: '是', hot: true },
      { from: 'least', to: 'queue', hot: true },
    ],
  }),
  deque: segments('同一个队列两头取：所属线程拿最新的任务，窃取者拿最早的任务', [
    {
      name: '取用方向',
      parts: [
        { size: 1.3, text: '所属线程 ←', hot: true },
        { size: 2.4, gap: true },
        { size: 1.3, text: '→ 窃取者', hot: true },
      ],
    },
    {
      name: '任务队列',
      parts: [
        { size: 1, text: '最新' },
        { size: 1, text: '任务 4' },
        { size: 1, text: '任务 3' },
        { size: 1, text: '任务 2' },
        { size: 1, text: '最早' },
      ],
    },
  ]),
  loop: flow('工作线程的循环：本地没有任务就去别处窃取，仍然没有才休眠', {
    cols: 4,
    rows: 2,
    rowH: 92,
    nodes: {
      local: { at: [0, 0], text: '取本地任务' },
      steal: { at: [1.5, 0], text: '随机挑一个线程窃取' },
      sleep: { at: [3, 0], text: '休眠等待' },
      run: { at: [1.5, 1], text: '执行任务', hot: true },
    },
    edges: [
      { from: 'local', to: 'steal', text: '没有' },
      { from: 'steal', to: 'sleep', text: '没有' },
      { from: 'steal', to: 'run', text: '窃取成功', hot: true },
      { from: 'local', to: 'run', ports: 'bl', text: '有任务', hot: true },
      { from: 'sleep', to: 'local', ports: 'tt', text: '新任务唤醒', dash: true, swing: 14 },
    ],
    pad: 20,
  }),
};
