import { flow } from '../../lib/figure';

export default {
  overview: flow('预览和录制走两条独立的通路，界面卡顿不会影响保存的数据', {
    cols: 4,
    rows: 2,
    rowH: 82,
    nodes: {
      dev: { at: [0, 0.5], text: '采集设备' },
      rtc: { at: [1.1, 0], text: '实时预览' },
      ui: { at: [2.1, 0], text: '画面与波形' },
      raw: { at: [1.1, 1], text: '电脑录制', hot: true },
      file: { at: [2.1, 1], text: 'MCAP 文件', hot: true },
      ros: { at: [3.1, 1], text: 'ROS 2 导出' },
    },
    edges: [
      { from: 'dev', to: 'rtc' },
      { from: 'rtc', to: 'ui' },
      { from: 'dev', to: 'raw', hot: true },
      { from: 'raw', to: 'file', hot: true },
      { from: 'file', to: 'ros' },
    ],
  }),
};
