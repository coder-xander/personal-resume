import { sequence } from '../../lib/figure';

export default {
  overview: sequence('一次提问的过程：模型选择工具，权限和执行始终在平台一侧', ['用户', 'Vera', '设备管理平台', '设备'], [
    { from: 0, to: 1, text: '提问' },
    { from: 1, to: 2, text: '调用工具' },
    { on: 2, text: '检查权限' },
    { from: 2, to: 3, text: '查询或执行' },
    { from: 3, to: 2, text: '实际结果', hot: true },
    { from: 2, to: 1, text: '工具结果', hot: true },
    { from: 1, to: 0, text: '回答', hot: true },
  ]),
};
