import brandsFile from '../data/brands.json';
import speedFile from '../data/speedtests.json';

export type Period = 'monthly' | 'quarterly' | 'semiannual' | 'annual' | 'biennial' | 'triennial' | 'once';
export const PERIOD_LABEL: Record<string, string> = {
  monthly: '月付',
  quarterly: '季付',
  semiannual: '半年付',
  annual: '年付',
  biennial: '两年付',
  triennial: '三年付',
  once: '一次性',
};
export const PERIOD_MONTHS: Record<string, number> = { monthly: 1, quarterly: 3, semiannual: 6, annual: 12, biennial: 24, triennial: 36 };
export const GROUP_LABEL: Record<string, string> = {
  periodic: '周期套餐',
  'annual-mini': '年付小包',
  'unlimited-time': '不限时流量包',
  dedicated: '独享 / 定制',
  other: '其他',
};
export const CATEGORY_LABEL: Record<string, string> = {
  budget: '低门槛价格',
  traffic: '大流量档位',
  beginner: '新手友好',
  annual: '年付性价比',
  dedicated: '独享定制线路',
  'multi-region': '多地区节点',
  timepack: '不限时流量包',
  'refund-unclear': '退款需核实',
};

export interface Plan {
  name: string;
  group: string;
  raw: string;
  trafficGB: number | null;
  trafficCycle: string | null;
  prices: Partial<Record<Period, number>>;
  note: string | null;
  deviceLimit: number | null;
  monthlyEquivalent: Record<string, number>;
}

export interface BrandNotes {
  tagline: string;
  summary: string;
  sections: {
    services: string;
    pricing: string;
    network: string;
    speedtest: string;
    compat: string;
    strengths: string[];
    limitations: string[];
    audience: string;
    afterSales: string;
    conclusion: string;
  };
  categories: string[];
}

type RawBrand = (typeof brandsFile.brands)[number];
export type Brand = Omit<RawBrand, 'plans'> & { plans: Plan[]; notes: BrandNotes | null };

const noteModules = import.meta.glob<{ default: Record<string, BrandNotes> }>('../data/brand-notes-*.json', { eager: true });
const NOTES: Record<string, BrandNotes> = Object.assign({}, ...Object.values(noteModules).map((m) => m.default));

export const BRAND_SOURCE = { file: brandsFile.source, updated: brandsFile.sourceUpdated as string, imported: brandsFile.importedAt };

export const brands: Brand[] = (brandsFile.brands as unknown as Brand[]).map((b) => ({ ...b, notes: NOTES[b.slug] ?? null }));
export const getBrand = (slug: string) => brands.find((b) => b.slug === slug);

export const periodic = (b: Brand) => b.plans.filter((p) => p.group === 'periodic');
export const minMonthly = (b: Brand): number | null => {
  const v = periodic(b).map((p) => p.prices.monthly).filter((x): x is number => typeof x === 'number');
  return v.length ? Math.min(...v) : null;
};
export const entryPlan = (b: Brand) => {
  const ps = periodic(b).filter((p) => typeof p.prices.monthly === 'number');
  return ps.sort((a, c) => (a.prices.monthly! - c.prices.monthly!))[0] ?? null;
};
/** 周期套餐年付折月最低值（年付总价 ÷ 12，仅为折算，并非可购买的月付价） */
export const minAnnualPerMonth = (b: Brand): number | null => {
  const v = periodic(b).map((p) => (typeof p.prices.annual === 'number' ? p.prices.annual / 12 : null)).filter((x): x is number => x != null);
  return v.length ? Math.round(Math.min(...v) * 100) / 100 : null;
};
export const maxMonthlyTraffic = (b: Brand): number | null => {
  const v = periodic(b).map((p) => p.trafficGB).filter((x): x is number => typeof x === 'number');
  return v.length ? Math.max(...v) : null;
};
export const annualMini = (b: Brand) => b.plans.filter((p) => p.group === 'annual-mini');
export const hasGroup = (b: Brand, g: string) => b.plans.some((p) => p.group === g);
export const perGB = (price: number | undefined | null, gb: number | null) => (price != null && gb ? Math.round((price / gb) * 1000) / 1000 : null);

export const money = (v: number | null | undefined) => (v == null ? '未知' : `¥${Number.isInteger(v) ? v : v.toFixed(2).replace(/0$/, '')}`);
export const gbText = (v: number | null | undefined) => (v == null ? '未知' : v >= 1000 && v % 100 === 0 ? `${v} GB（${v / 1000} TB）` : `${v} GB`);
export const unknown = (v: string | null | undefined, fallback = '未知 / 待核查') => (v && v.trim() ? v : fallback);

export const nodeCountText = (b: Brand) => {
  const n = b.network.nodeCount;
  if (n == null) return '未知';
  return `${n}${b.network.nodeCountPlus ? '+' : ''} 个`;
};

// ---------- 测速 ----------
export type Report = (typeof speedFile.reports)[number] & {
  image: null | {
    file: string;
    original: string;
    width: number;
    height: number;
    alt: string;
    displayWidth?: number;
    displayHeight?: number;
    fullFile?: string;
  };
  abnormalNodes?: [string, number][];
};
export const reports = speedFile.reports as unknown as Report[];
export const reportsForBrand = (slug: string) => reports.filter((r) => r.brand === slug);
export const getReport = (slug: string) => reports.find((r) => r.slug === slug);

// 资料库统计（首页“网站资料研究概况”用，全部由数据实时计算）
export const stats = () => {
  const allPlans = brands.flatMap((b) => b.plans);
  return {
    brands: brands.length,
    plans: allPlans.length,
    periodicPlans: allPlans.filter((p) => p.group === 'periodic').length,
    reports: reports.length,
    reportImages: reports.filter((r) => r.image).length,
    brandSpeedRecords: brands.filter((b) => b.speedtestRaw.length && !/待观察/.test(b.speedtestRaw.join(''))).length,
  };
};
