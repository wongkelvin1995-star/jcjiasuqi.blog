#!/usr/bin/env node
/**
 * 生成 docs/seo-keyword-map.csv（300 个候选关键词）。
 * - 001–060 为总指令 PART 05 指定关键词；061–300 按指定分类扩展。
 * - 不包含任何搜索量、竞争难度、排名或流量预测（未取得真实数据）。
 * - 目标 URL 必须是 dist/ 中真实存在的页面，否则脚本报错。
 * - 建设状态：已建设（独立页面以该词为主题）/ 已覆盖（在目标页内以章节或段落回答）/ 不单独建页（合并到目标页，避免重复页面）。
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const brands = JSON.parse(fs.readFileSync(path.join(root, 'src/data/brands.json'), 'utf8'));
const BR = Array.isArray(brands) ? brands : brands.brands;
const reports = JSON.parse(fs.readFileSync(path.join(root, 'src/data/speedtests.json'), 'utf8'));
const RP = Array.isArray(reports) ? reports : reports.reports;
const A = (s) => `/articles/${s}/`;

// [关键词, 搜索意图, 内容主题, 优先级, 目标URL, 页面类型, 数据需求, 冲突风险, 状态]
const K = [];
const add = (kw, intent, topic, pri, url, type, data, risk, status) => K.push([kw, intent, topic, pri, url, type, data, risk, status]);

// ---------- 001–060（指定） ----------
const H = '首页';
add('机场加速器', '综合（信息+商业调查）', '机场加速器认知与综合选购', 'SSS', '/', H, '品牌资料库、测速资料、知识文章', '中：/knowledge/airport-accelerator/ 与首页同主题，已以“定义”与“综合门户”区分', '已建设');
add('加速器', '信息型（含游戏/下载等混合意图）', '加速器类型与区别', 'SSS', '/accelerator/', '知识专题', '无需外部数据', '高：搜索意图可能来自游戏加速器，需在专题中区分产品类别', '已建设');
add('机场推荐', '商业调查型', '机场品牌推荐与评价依据', 'SSS', '/recommend/', '推荐专题', '品牌资料库、测速资料', '中：与 /ranking/ 区分为“按需求推荐”与“指标总表”', '已建设');
add('机场加速器推荐', '商业调查型', '首页推荐榜与推荐依据', 'SSS', '/', H, '品牌资料库', '中：与 /recommend/ 重叠，首页提供概览、专题提供完整推荐', '已建设');
add('机场网络加速器', '信息型', '机场类网络加速服务定义', 'SSS', '/knowledge/airport-accelerator/', '知识专题', '无', '低', '已覆盖');
add('网络加速器机场', '信息型', '同上（词序变体）', 'SSS', '/knowledge/airport-accelerator/', '知识专题', '无', '低：词序变体，不单独建页', '不单独建页');
add('好用的机场加速器', '商业调查型', '按需求选择品牌', 'SSS', '/recommend/', '推荐专题', '品牌资料库', '中：与“机场加速器推荐”合并', '已覆盖');
add('机场加速器哪个好', '商业调查型', '品牌比较与选择标准', 'SSS', A('how-to-read-recommendations'), '原创文章', '品牌资料库', '中：与 /compare/ 互链，文章讲方法、工具做比较', '已建设');
add('机场加速器有哪些', '导航/信息型', '品牌目录', 'SSS', '/brands/', '品牌目录', '品牌资料库（20 家）', '低', '已建设');
add('机场加速器怎么选', '信息/决策型', '选购指南', 'SSS', '/guides/', '指南专题', '无', '中：与新手文章区分为“完整指南”与“新手版”', '已建设');
add('网络加速器', '信息型', '网络加速器原理与类型', 'SS', '/accelerator/', '知识专题', '无', '高：与“加速器”合并在同一专题', '已覆盖');
add('网络加速器推荐', '商业调查型', '推荐页（限定为机场类服务）', 'SS', '/recommend/', '推荐专题', '品牌资料库', '中：需说明本站只研究机场类服务', '已覆盖');
add('加速器推荐', '商业调查型（意图混合）', '推荐页 + 加速器类型说明', 'SS', '/recommend/', '推荐专题', '品牌资料库', '高：可能指游戏加速器，页面已声明范围', '已覆盖');
add('VPN加速器', '信息型', '加速器与 VPN 的区别', 'SS', '/knowledge/accelerator-vpn/', '知识专题', '无', '中', '已建设');
add('机场VPN', '信息型', '机场服务与 VPN 的关系', 'SS', A('airport-accelerator-vs-vpn'), '原创文章', '无', '中：与知识专题互链，文章侧重服务模式', '已建设');
add('机场梯子', '信息型（口语）', '机场服务的口语称呼解释', 'SS', A('airport-accelerator-meaning'), '原创文章', '无', '低', '已覆盖');
add('稳定机场加速器', '商业调查型', '稳定性判断方法', 'SS', '/stability/', '专题页', '测速资料、线路资料', '中：与文章 judge-stability 区分为“数据专题”与“方法文章”', '已建设');
add('便宜机场加速器', '商业调查型', '低预算套餐', 'SS', '/budget/', '专题页', '套餐价格', '中：与文章 cheap-accelerator-worth-it 互链', '已建设');
add('高性价比机场加速器', '商业调查型', '性价比计算', 'SS', A('value-for-money-choice'), '原创文章', '套餐价格', '中：与 /budget/ 区分', '已建设');
add('大流量机场加速器', '商业调查型', '大流量套餐', 'SS', '/traffic/', '专题页', '套餐流量', '中：与文章 high-traffic-choice 互链', '已建设');
add('机场加速器品牌', '导航型', '品牌目录', 'SS', '/brands/', '品牌目录', '品牌资料库', '低', '已覆盖');
add('机场加速器大全', '导航型', '品牌目录', 'SS', '/brands/', '品牌目录', '品牌资料库', '低：合并至品牌目录', '不单独建页');
add('机场加速器排行榜', '商业调查型', '排行依据与指标总表', 'SS', '/ranking/', '排行页', '品牌资料库、测速资料', '中：未取得完整证据前不计算 AARI 分数', '已建设');
add('机场加速器导航', '导航型', '站点导航与品牌目录', 'SS', '/brands/', '品牌目录', '品牌资料库', '低', '不单独建页');
add('机场加速器测评', '商业调查型', '测速研究报告', 'SS', '/speedtest/', '测速专题', '站长提供的测速图（5 份）', '中：只展示已有资料，不写未发生的测评', '已建设');
add('机场加速器价格', '交易前决策', '价格总表', 'S', '/pricing/', '价格工具页', '套餐价格（152 个）', '低', '已建设');
add('机场加速器套餐', '交易前决策', '套餐筛选', 'S', '/pricing/', '价格工具页', '套餐价格', '低：与“价格”同页', '已覆盖');
add('机场加速器月付', '交易前决策', '月付与年付', 'S', A('monthly-vs-annual'), '原创文章', '套餐价格', '低', '已建设');
add('机场加速器年付', '交易前决策', '月付与年付', 'S', A('monthly-vs-annual'), '原创文章', '套餐价格', '低：与“月付”同篇', '已覆盖');
add('机场加速器流量', '信息/决策型', '流量规则', 'S', A('lines-nodes-traffic-explained'), '原创文章', '流量规则资料', '低', '已建设');
add('机场加速器性价比', '商业调查型', '性价比', 'S', A('value-for-money-choice'), '原创文章', '套餐价格', '中：与 019 同篇', '已覆盖');
add('机场加速器选购', '决策型', '选购指南', 'S', '/guides/', '指南专题', '无', '中：与 010 同页', '已覆盖');
add('机场加速器使用体验', '信息型', '体验差异原因', 'S', A('why-accelerator-experience-differs'), '原创文章', '无（不编造个人体验）', '中：不得虚构使用经验', '已建设');
add('机场加速器稳定性', '信息型', '稳定性判断', 'S', A('judge-stability'), '原创文章', '测速资料', '中：与 /stability/ 互链', '已建设');
add('机场加速器品牌对比', '商业调查型', '品牌比较器', 'S', '/compare/', '工具页', '品牌资料库', '低', '已建设');
add('新手机场加速器', '信息/决策型', '新手选购', 'S', '/guides/beginners/', '指南专题', '无', '中：与文章 beginner-choose-guide 互链', '已建设');
add('多设备机场加速器', '决策型', '设备数量与兼容性', 'S', '/clients/', '知识专题', '设备限制资料', '低', '已覆盖');
add('长期使用机场加速器', '决策型', '长期使用条件', 'S', A('long-term-use-conditions'), '原创文章', '套餐与售后资料', '低', '已建设');
add('机场加速器服务条件', '决策型', '购买前检查', 'S', A('pre-purchase-checklist'), '原创文章', '服务条款资料', '低', '已建设');
add('机场加速器售后', '决策型', '售后与退款', 'S', A('pre-purchase-checklist'), '原创文章', '售后资料', '低：品牌页“售后服务”章节覆盖', '已覆盖');
add('什么是机场加速器', '信息型', '定义', 'A', A('what-is-airport-accelerator'), '原创文章', '无', '中：与 /knowledge/airport-accelerator/ 区分为“入门长文”与“百科条目”', '已建设');
add('什么是加速器', '信息型', '加速器类型', 'A', A('what-is-accelerator'), '原创文章', '无', '中：与 /accelerator/ 互链', '已建设');
add('机场加速器是什么意思', '信息型', '名称含义', 'A', A('airport-accelerator-meaning'), '原创文章', '无', '低', '已建设');
add('机场加速器原理', '信息型', '工作原理', 'A', '/knowledge/airport-accelerator/', '知识专题', '无', '低', '已覆盖');
add('机场加速器和VPN区别', '信息型', '服务模式区别', 'A', '/knowledge/accelerator-vpn/', '知识专题', '无', '中：与 airport-accelerator-vs-vpn 文章互链', '已建设');
add('机场加速器和游戏加速器区别', '信息型', '产品类别区别', 'A', '/knowledge/game-accelerator/', '知识专题', '无', '中：与 game-accelerator-vs-airport 文章互链', '已建设');
add('网络加速器工作原理', '信息型', '原理', 'A', A('does-accelerator-increase-speed'), '原创文章', '无', '低', '已覆盖');
add('机场加速器测速', '信息型', '测速方法与报告', 'A', A('read-speedtest'), '原创文章', '测速资料', '中：与 /speedtest/ 区分为“方法”与“报告”', '已建设');
add('机场加速器节点', '信息型', '节点知识', 'A', '/knowledge/nodes/', '知识专题', '节点资料', '低', '已建设');
add('机场加速器线路', '信息型', '线路知识', 'A', '/network/', '知识专题', '线路资料', '低', '已建设');
add('机场加速器延迟', '信息型', '延迟指标', 'A', A('low-latency-better'), '原创文章', '测速资料', '低', '已建设');
add('机场加速器丢包率', '信息型', '丢包指标', 'A', '/knowledge/speedtest-metrics/', '知识专题', '无（现有测速图不含丢包数据）', '低', '已覆盖');
add('机场加速器下载速度', '信息型', '速度指标', 'A', '/knowledge/speedtest-metrics/', '知识专题', '无（现有测速图不含下载速度）', '低', '已覆盖');
add('机场加速器上传速度', '信息型', '速度指标', 'A', '/knowledge/speedtest-metrics/', '知识专题', '无', '低', '已覆盖');
add('机场加速器节点倍率', '信息型', '倍率说明', 'A', '/knowledge/nodes/', '知识专题', '倍率资料', '低', '已覆盖');
add('机场加速器出口IP', '信息型', '出口 IP 类型', 'A', '/knowledge/nodes/', '知识专题', '媒体解锁资料', '低', '已覆盖');
add('机场加速器客户端', '信息型', '客户端', 'A', '/clients/', '知识专题', '设备资料', '低', '已建设');
add('机场加速器设备兼容性', '信息型', '设备兼容', 'A', '/clients/', '知识专题', '设备资料', '低', '已覆盖');
add('机场加速器隐私保护', '信息型', '隐私与风险', 'A', '/risk-watch/', '知识专题', '无', '低', '已覆盖');
add('机场加速器消费风险', '信息型', '消费风险', 'A', '/risk-watch/', '知识专题', '无', '低', '已建设');

// ---------- 061–100：机场品牌及推荐搜索 ----------
for (const b of BR) {
  const n = b.name.replace(/（.*?）/, '');
  add(`${n}机场`, '导航型（品牌词）', `${n} 品牌资料`, 'B', `/brands/${b.slug}/`, '品牌详情页', '品牌资料库原值', '低：品牌词，页面声明非官网', '已建设');
}
const rec = [
  ['靠谱机场推荐', '/recommend/', '推荐专题'], ['新手机场推荐', '/guides/beginners/', '指南专题'], ['便宜机场推荐', '/budget/', '专题页'], ['稳定机场推荐', '/stability/', '专题页'],
  ['大流量机场推荐', '/traffic/', '专题页'], ['月付机场推荐', A('monthly-vs-annual'), '原创文章'], ['年付机场推荐', A('monthly-vs-annual'), '原创文章'], ['IEPL专线机场推荐', '/network/', '知识专题'],
  ['专线机场推荐', '/network/', '知识专题'], ['多设备机场推荐', '/clients/', '知识专题'], ['支持路由器的机场推荐', '/clients/', '知识专题'], ['流媒体机场推荐', '/recommend/', '推荐专题'],
  ['适合AI工具的机场推荐', '/recommend/', '推荐专题'], ['机场推荐对比', '/compare/', '工具页'], ['机场推荐榜单', '/ranking/', '排行页'], ['机场推荐标准', A('recommendation-metrics'), '原创文章'],
  ['机场推荐哪家好', A('how-to-read-recommendations'), '原创文章'], ['机场品牌推荐', '/recommend/', '推荐专题'], ['机场品牌目录', '/brands/', '品牌目录'], ['机场品牌资料', '/brands/', '品牌目录'],
];
for (const [kw, url, type] of rec) add(kw, '商业调查型', kw.replace('推荐', '') + '相关推荐依据', 'B', url, type, '品牌资料库', '中：并入既有专题，不新建同质推荐页', url === '/recommend/' ? '已覆盖' : '已覆盖');

// ---------- 101–150：加速器知识与网络技术 ----------
const know = [
  ['代理服务器是什么', '/knowledge/airport-accelerator/'], ['订阅链接是什么', '/clients/'], ['机场订阅怎么用', '/clients/'], ['Clash客户端', '/clients/'], ['Clash Verge', '/clients/'],
  ['Shadowrocket小火箭', '/clients/'], ['v2rayN', '/clients/'], ['sing-box', '/clients/'], ['Hiddify', '/clients/'], ['Stash客户端', '/clients/'],
  ['Shadowsocks协议', '/network/'], ['VMess协议', '/network/'], ['Trojan协议', '/network/'], ['VLESS协议', '/network/'], ['Hysteria2协议', '/network/'],
  ['Reality协议', '/network/'], ['IEPL专线', '/network/'], ['IPLC专线', '/network/'], ['中转线路', '/network/'], ['直连线路', '/network/'],
  ['BGP入口', '/network/'], ['专线和中转区别', '/network/'], ['节点倍率是什么', '/knowledge/nodes/'], ['流量倍率计算', '/knowledge/nodes/'], ['原生IP', '/knowledge/nodes/'],
  ['家宽IP', '/knowledge/nodes/'], ['分流规则', '/clients/'], ['规则模式和全局模式', '/clients/'], ['TUN模式', '/clients/'], ['DNS泄露', '/risk-watch/'],
  ['延迟是什么', '/knowledge/speedtest-metrics/'], ['Ping值', '/knowledge/speedtest-metrics/'], ['TCPing测试', '/knowledge/speedtest-metrics/'], ['网络丢包', '/knowledge/speedtest-metrics/'], ['网络抖动', '/knowledge/speedtest-metrics/'],
  ['带宽和网速区别', '/knowledge/speedtest-metrics/'], ['游戏加速器原理', '/knowledge/game-accelerator/'], ['下载加速器', '/accelerator/'], ['CDN加速', '/accelerator/'], ['加速器和代理区别', '/knowledge/accelerator-vpn/'],
  ['网络加速器安全吗', '/risk-watch/'], ['加速器隐私', '/risk-watch/'], ['加速器日志政策', '/risk-watch/'], ['软路由加速', '/clients/'], ['路由器加速器', '/clients/'],
  ['加速器能提高网速吗', A('does-accelerator-increase-speed')], ['加速器为什么慢', A('why-accelerator-experience-differs')], ['跨境网络访问合规', '/risk-watch/'], ['网络加速技术', '/network/'], ['加速器术语', '/knowledge/'],
];
for (const [kw, url] of know) add(kw, '信息型', kw, 'B', url, url.startsWith('/articles/') ? '原创文章' : '知识专题', '无外部数据需求（概念说明）', '低：作为章节或术语条目覆盖', '已覆盖');

// ---------- 151–200：套餐价格及消费决策 ----------
const price = [
  ['机场多少钱一个月', A('price-overview')], ['机场加速器一般多少钱', A('price-overview')], ['机场套餐对比', '/pricing/'], ['机场月付价格', '/pricing/'], ['机场年付价格', '/pricing/'],
  ['机场季付', '/pricing/'], ['机场半年付', '/pricing/'], ['机场两年付', '/pricing/'], ['不限时流量包', '/pricing/'], ['机场流量包', '/pricing/'],
  ['年付小包', '/pricing/'], ['机场每GB价格', '/tools/'], ['年付折算月付', '/tools/'], ['机场长期成本计算', '/tools/'], ['机场价格计算器', '/tools/'],
  ['便宜机场值得买吗', A('cheap-accelerator-worth-it')], ['10元机场', '/budget/'], ['20元以内机场', '/budget/'], ['低价机场风险', '/risk-watch/'], ['机场跑路', '/risk-watch/'],
  ['机场退款', A('pre-purchase-checklist')], ['机场试用', A('pre-purchase-checklist')], ['机场优惠码', '/pricing/'], ['机场付款方式', A('pre-purchase-checklist')], ['机场设备数量限制', '/clients/'],
  ['机场流量重置', A('lines-nodes-traffic-explained')], ['机场流量不够用', '/traffic/'], ['500G流量机场', '/traffic/'], ['1T流量机场', '/traffic/'], ['不限流量机场', '/traffic/'],
  ['机场专属套餐', '/pricing/'], ['机场购买前检查', A('pre-purchase-checklist')], ['机场选购清单', '/tools/'], ['机场购买步骤', '/guides/'], ['机场续费', A('long-term-use-conditions')],
  ['机场套餐怎么选', A('price-overview')], ['机场按需选择', '/guides/'], ['机场预算规划', '/budget/'], ['家庭共享机场', '/clients/'], ['学生机场', '/budget/'],
  ['机场性价比计算', A('value-for-money-choice')], ['机场价格差异原因', A('price-overview')], ['机场推广链接', '/disclosure/'], ['机场返利说明', '/disclosure/'], ['机场套餐变化', '/corrections/'],
  ['机场价格是否含优惠', '/methodology/'], ['机场年付风险', A('monthly-vs-annual')], ['机场先月付后年付', A('monthly-vs-annual')], ['机场消费者权益', '/risk-watch/'], ['机场客服渠道', A('pre-purchase-checklist')],
];
for (const [kw, url] of price) add(kw, '交易前决策', kw, 'B', url, url.startsWith('/articles/') ? '原创文章' : ['/tools/', '/pricing/'].includes(url) ? '工具页' : '专题页', url === '/pricing/' || url === '/budget/' || url === '/traffic/' ? '品牌资料库套餐原值' : '无或资料库字段', '中：价格类词集中到价格页与工具页，避免多页同质', '已覆盖');

// ---------- 201–250：节点测速及使用体验 ----------
const speed = [];
for (const r of RP) speed.push([`${r.brand === 'flycat' ? '飞猫云' : BR.find((b) => b.slug === r.brand)?.name.replace(/（.*?）/, '')}测速`, `/speedtest/${r.slug}/`, '测速报告页', r.image ? '站长提供的测速整理图（原值转录）' : '资料库文字测速记录（无图）']);
const speedMore = [
  ['机场晚高峰测速', '/speedtest/'], ['机场节点延迟对比', '/speedtest/'], ['机场节点超时', '/speedtest/'], ['机场测速工具', '/knowledge/speedtest-metrics/'], ['机场测速方法', A('read-speedtest')],
  ['机场测速结果怎么看', A('read-speedtest')], ['测速结果为什么不一样', A('why-speedtest-varies')], ['节点延迟高怎么办', A('low-latency-better')], ['低延迟机场', A('low-latency-better')], ['香港节点延迟', '/speedtest/'],
  ['日本节点延迟', '/speedtest/'], ['新加坡节点延迟', '/speedtest/'], ['美国节点延迟', '/speedtest/'], ['台湾节点延迟', '/speedtest/'], ['节点响应率', '/speedtest/'],
  ['机场节点数量', '/knowledge/nodes/'], ['机场节点地区', '/knowledge/nodes/'], ['机场稳定性测试', '/stability/'], ['机场高峰期体验', A('why-accelerator-experience-differs')], ['机场看视频卡顿', A('why-accelerator-experience-differs')],
  ['机场流媒体解锁', '/recommend/'], ['机场AI解锁', '/recommend/'], ['机场游戏延迟', '/knowledge/game-accelerator/'], ['机场加速效果验证', A('verify-acceleration-effect')], ['加速效果怎么判断', A('verify-acceleration-effect')],
  ['测速图怎么看', '/speedtest/'], ['机场测速样本', '/methodology/'], ['机场测速局限', '/methodology/'], ['TCP延迟和真实延迟', '/knowledge/speedtest-metrics/'], ['机场测速时间段', '/speedtest/'],
  ['机场节点异常', '/speedtest/'], ['机场测速报告', '/speedtest/'], ['机场延迟中位数', '/knowledge/speedtest-metrics/'], ['机场测速对比', '/compare/'], ['机场测速可信度', '/methodology/'],
  ['机场测速纠错', '/corrections/'], ['机场使用体验差异', A('why-accelerator-experience-differs')], ['机场客户端测速', '/clients/'], ['机场节点选择', '/knowledge/nodes/'], ['机场测速数据来源', '/methodology/'],
  ['机场下午时段测速', '/speedtest/'], ['机场深夜测速', '/speedtest/'], ['机场早间测速', '/speedtest/'], ['机场测速指标', '/knowledge/speedtest-metrics/'],
];
for (const [kw, url, type, data] of speed) add(kw, '信息/商业调查型', kw, 'B', url, type, data, '低：独立报告页，数据为原值', '已建设');
for (const [kw, url] of speedMore.slice(0, 50 - speed.length)) add(kw, '信息型', kw, 'C', url, url.startsWith('/articles/') ? '原创文章' : url.startsWith('/speedtest') ? '测速专题' : '专题页', url.startsWith('/speedtest') ? '测速资料（仅 5 份测速图）' : '无', '低：合并至既有页面', '已覆盖');

// ---------- 251–300：品牌长尾关键词及常见问题 ----------
for (const b of BR) {
  const n = b.name.replace(/（.*?）/, '');
  add(`${n}怎么样`, '商业调查型（品牌长尾）', `${n} 资料与适合人群`, 'C', `/brands/${b.slug}/`, '品牌详情页', '品牌资料库原值', '低：只陈述资料，不编造口碑', '已覆盖');
}
for (const b of BR) {
  const n = b.name.replace(/（.*?）/, '');
  add(`${n}价格`, '交易前决策（品牌长尾）', `${n} 套餐价格`, 'C', `/brands/${b.slug}/`, '品牌详情页', '品牌资料库套餐原值', '低', '已覆盖');
}
const faq = ['机场加速器合法吗', '机场加速器会泄露隐私吗', '机场加速器能用多久', '机场加速器为什么断流', '机场加速器能不能共享', '机场加速器支持哪些设备', '机场加速器怎么退款', '机场加速器推荐可信吗', '机场加速器常见问题', '机场加速器新手问题'];
for (const kw of faq) add(kw, '信息型（问答）', kw, 'C', '/faq/', 'FAQ 页', '无', '低：以 FAQ 条目回答，不单独建页', '已覆盖');

// ---------- 校验并输出 ----------
if (K.length !== 300) throw new Error(`关键词数量为 ${K.length}，应为 300`);
const seen = new Set();
for (const [kw, , , , url] of K) {
  if (seen.has(kw)) throw new Error(`重复关键词：${kw}`);
  seen.add(kw);
  const f = path.join(root, 'dist', url === '/' ? 'index.html' : url.replace(/^\//, '') + 'index.html');
  if (!fs.existsSync(f)) throw new Error(`目标 URL 不存在：${url}（${kw}）`);
}
// “已覆盖”须在目标页正文中真实出现关键词核心词，否则降级为“待补充内容”
const pageText = (url) => fs.readFileSync(path.join(root, 'dist', url === '/' ? 'index.html' : url.replace(/^\//, '') + 'index.html'), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, '').toLowerCase();
const core = (kw) => kw.replace(/(机场加速器|网络加速器|加速器|机场|推荐|是什么|怎么用|怎么看|怎么办|怎么选|怎么判断|怎么样|一般多少钱|多少钱一个月|计算器?|对比|协议|客户端|测试|值得买吗|吗|的|支持|适合|工具|以内)/g, '').trim().toLowerCase();
// 将核心短语拆成概念词：所有概念词都出现在目标页才算覆盖
const TERMS = ['价格', '延迟', '测速', '节点', '流量', '线路', '套餐', '模式', '区别', '原理', '风险', '安全', '隐私', '解锁', '数量', '选择', '体验', '效果', '方法', '样本', '局限', '来源', '时间段', '异常', '中位数', '可信度', '纠错', '付款方式', '重置', '步骤', '规划', '共享', '返利', '变化', '优惠', '权益', '合法', '退款', '断流', '新手', '问题', '清单', '差异', '原因', '卡顿', '高峰', '限制', '月付', '年付', '专线', '中转', '直连', '入口', '倍率', '代理', '服务器', '响应率', '设备', '多', '和', '与', '为什么', '怎么', '能不能', '会', '能用多久', '不够用', '先', '后', '按需', '购买', '成本', '长期', '折算', '每', '是否含', '跑路', '技术', '网络', '晚', '早间', '深夜', '下午'];
const STOP = new Set(['多', '和', '与', '为什么', '怎么', '能不能', '会', '先', '后', '每', '是否含', '晚']);
const split = (c) => {
  const re = new RegExp(`(${TERMS.slice().sort((a, b) => b.length - a.length).join('|')})`, 'g');
  return c.split(re).map((s) => s.trim()).filter((s) => s && !STOP.has(s));
};
let downgraded = 0;
for (const r of K) {
  if (r[8] !== '已覆盖') continue;
  const c = core(r[0]);
  if (c.length < 2) continue;
  const text = pageText(r[4]);
  const missing = split(c).filter((t) => !text.includes(t));
  if (missing.length) { r[8] = '待补充内容'; r[7] = `${r[7]}；目标页尚未出现：${missing.join('、')}`; downgraded++; }
}
console.log(`核心词核验：${downgraded} 个“已覆盖”降级为“待补充内容”`);
const esc = (v) => (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v);
const head = ['编号', '关键词名称', '搜索意图', '内容主题', '优先级', '目标URL', '页面类型', '数据需求', '关键词冲突风险', '内容建设状态'];
const lines = [head.join(',')].concat(K.map((r, i) => [String(i + 1).padStart(3, '0'), ...r].map(esc).join(',')));
fs.writeFileSync(path.join(root, 'docs', 'seo-keyword-map.csv'), '﻿' + lines.join('\r\n') + '\r\n');
const st = K.reduce((m, r) => ((m[r[8]] = (m[r[8]] || 0) + 1), m), {});
console.log(`已生成 docs/seo-keyword-map.csv：${K.length} 个关键词；目标 URL 全部存在；状态统计 ${JSON.stringify(st)}`);
