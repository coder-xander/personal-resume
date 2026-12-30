import { layers } from '../../lib/figure';

export default {
  overview: layers('系统按职责分层，每一层可以单独维护', [
    { name: '镜像交付', items: ['版本', '文件清单', '校验'], hot: true },
    { name: '运行环境', items: ['系统组件', '网络', '诊断工具'] },
    { name: '内核与驱动', items: ['相机', '传感器', '音频', '无线'] },
    { name: '板级支持', items: ['启动', '设备树', '电源'] },
  ]),
};
