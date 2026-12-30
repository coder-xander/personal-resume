import { flow } from '../../lib/figure';

export default {
  overview: flow('桥接服务连接两端：Windows 侧收发 IP 包，设备侧收发以太网帧', {
    cols: 4,
    rows: 1,
    rowH: 74,
    nodes: {
      app: { at: [0, 0], text: '桌面应用' },
      net: { at: [1, 0], text: 'Wintun 虚拟网卡' },
      svc: { at: [2, 0], text: '桥接服务', hot: true },
      dev: { at: [3, 0], text: 'USB 采集设备' },
    },
    edges: [
      { from: 'app', to: 'net' },
      { from: 'net', to: 'svc' },
      { from: 'svc', to: 'dev', hot: true },
    ],
  }),
};
