export interface CopyBlock {
  title: string;
  paragraphs: string[];
}
export interface FaqItem {
  id: number;
  group: string;
  q: string;
  a: string;
}

const copyMod = import.meta.glob<{ default: Record<string, CopyBlock> }>('../data/page-copy.json', { eager: true });
const faqMod = import.meta.glob<{ default: FaqItem[] }>('../data/faq.json', { eager: true });

export const COPY: Record<string, CopyBlock> = Object.values(copyMod)[0]?.default ?? {};
export const FAQ: FaqItem[] = Object.values(faqMod)[0]?.default ?? [];
export const copy = (key: string): CopyBlock | null => COPY[key] ?? null;
