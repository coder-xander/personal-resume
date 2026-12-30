import { flow } from '../../lib/figure';

export default {
  overview: flow('不同传感器的数据在同一次录制里汇合，连同时间信息一起保存', {
    cols: 3,
    rows: 3,
    rowH: 66,
    nodes: {
      cam: { at: [0, 0], text: '相机' },
      mic: { at: [0, 1], text: '麦克风' },
      imu: { at: [0, 2], text: '姿态传感器' },
      rec: { at: [1, 1], text: '录制会话', hot: true },
      media: { at: [2, 0], text: '视频与音频' },
      time: { at: [2, 1], text: '时间信息' },
      meta: { at: [2, 2], text: '会话信息' },
    },
    edges: [
      { from: 'cam', to: 'rec' },
      { from: 'mic', to: 'rec' },
      { from: 'imu', to: 'rec' },
      { from: 'rec', to: 'media', hot: true },
      { from: 'rec', to: 'time', hot: true },
      { from: 'rec', to: 'meta', hot: true },
    ],
  }),
};
