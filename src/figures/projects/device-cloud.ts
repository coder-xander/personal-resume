import { layers } from '../../lib/figure';

export default {
  overview: layers('平台各部分的分工，业务规则和权限只维护一份', [
    { name: '使用入口', items: ['Web 控制台', 'Vera Agent', '现场工具'] },
    { name: '业务服务', items: ['设备', '权限', '升级', '操作记录'], hot: true },
    { name: '消息与存储', items: ['MQTT', 'PostgreSQL'] },
    { name: '设备', items: ['状态上报', '执行操作', '返回结果'] },
  ]),
};
