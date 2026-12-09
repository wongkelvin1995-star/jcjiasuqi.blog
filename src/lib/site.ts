export const SITE = {
  url: 'https://jcjiasuqi.blog',
  name: '机场加速器',
  nameEn: 'Airport Accelerator',
  author: '啊南',
  authorUrl: '/author/anan/',
  tagline: '网络加速服务研究与机场品牌推荐',
  description:
    '机场加速器是由啊南编辑的中文网络加速技术研究与机场推荐博客，提供机场加速器知识、机场品牌资料、套餐价格对比、真实节点测速及网络加速服务选购指南，帮助读者认识加速器并了解不同机场品牌的实际服务条件。',
  locale: 'zh_CN',
  launched: '2026-12-08',
  // 正式取得 Bing Webmaster Tools 验证码后填入（或设置环境变量 BING_SITE_VERIFICATION）；留空则不输出标签
  bingVerification: (import.meta.env.BING_SITE_VERIFICATION as string | undefined) ?? '',
};

export const NAV = [
  { href: '/', label: '首页' },
  { href: '/accelerator/', label: '加速器知识' },
  { href: '/recommend/', label: '机场推荐' },
  { href: '/brands/', label: '品牌目录' },
  { href: '/speedtest/', label: '测速研究' },
  { href: '/pricing/', label: '价格对比' },
  { href: '/knowledge/', label: '技术百科' },
  { href: '/tools/', label: '选购工具' },
  { href: '/articles/', label: '原创文章' },
  { href: '/faq/', label: '常见问题' },
];

export const TOPLINKS = [
  { href: '/about/', label: '关于本站' },
  { href: '/methodology/', label: '评测方法' },
  { href: '/disclosure/', label: '推广披露' },
  { href: '/corrections/', label: '资料纠错' },
  { href: '/contact/', label: '联系反馈' },
];

export const FOOTER_COLS = [
  {
    title: '机场推荐',
    links: [
      { href: '/recommend/', label: '机场推荐' },
      { href: '/ranking/', label: '编辑推荐顺序' },
      { href: '/brands/', label: '品牌资料目录' },
      { href: '/compare/', label: '品牌对比' },
      { href: '/speedtest/', label: '测速研究' },
    ],
  },
  {
    title: '价格研究',
    links: [
      { href: '/pricing/', label: '套餐价格总表' },
      { href: '/budget/', label: '便宜机场加速器' },
      { href: '/traffic/', label: '大流量机场加速器' },
      { href: '/stability/', label: '稳定性研究' },
      { href: '/tools/', label: '成本计算工具' },
    ],
  },
  {
    title: '加速器百科',
    links: [
      { href: '/accelerator/', label: '什么是加速器' },
      { href: '/knowledge/airport-accelerator/', label: '什么是机场加速器' },
      { href: '/knowledge/accelerator-vpn/', label: '加速器和VPN区别' },
      { href: '/network/', label: '线路知识' },
      { href: '/clients/', label: '客户端知识' },
    ],
  },
  {
    title: '选购指南',
    links: [
      { href: '/guides/', label: '选购指南' },
      { href: '/guides/beginners/', label: '新手选购' },
      { href: '/risk-watch/', label: '消费风险' },
      { href: '/faq/', label: '常见问题' },
      { href: '/articles/', label: '原创文章' },
    ],
  },
  {
    title: '关于本站',
    links: [
      { href: '/about/', label: '关于本站' },
      { href: '/author/anan/', label: '作者啊南' },
      { href: '/methodology/', label: '评测方法与资料来源' },
      { href: '/disclosure/', label: '商业推广披露' },
      { href: '/corrections/', label: '资料纠错及更新' },
      { href: '/privacy/', label: '隐私政策' },
      { href: '/contact/', label: '联系与反馈' },
    ],
  },
];

export const KNOWLEDGE_CATEGORIES: Record<number, string> = {
  1: '加速器基础知识',
  2: '机场加速器知识',
  3: '网络代理与VPN知识',
  4: '网络线路知识',
  5: '网络节点知识',
  6: '网络测速知识',
  7: '客户端兼容性知识',
  8: '消费者选购知识',
};

export const ARTICLE_GROUPS = ['核心知识', '技术百科', '品牌选择', '价格研究', '测速研究'] as const;

export const abs = (p: string) => new URL(p, SITE.url).href;
