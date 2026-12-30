import { flow } from '../../lib/figure';

export default {
  overview: flow('数据先检查再上传，计算完成后归档到设备档案', {
    cols: 5,
    rows: 1,
    rowH: 74,
    nodes: {
      s0: { at: [0, 0], text: '导入数据' },
      s1: { at: [1, 0], text: '检查' },
      s2: { at: [2, 0], text: '上传' },
      s3: { at: [3, 0], text: '云端计算' },
      s4: { at: [4, 0], text: '归档', hot: true },
    },
    edges: [
      { from: 's0', to: 's1' },
      { from: 's1', to: 's2' },
      { from: 's2', to: 's3' },
      { from: 's3', to: 's4', hot: true },
    ],
  }),
};
