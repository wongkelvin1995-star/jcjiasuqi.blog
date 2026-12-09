// @ts-check
import { defineConfig } from 'astro/config';

// 统一 HTTPS + 非 www + 结尾斜杠策略
export default defineConfig({
  site: 'https://jcjiasuqi.blog',
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'auto' },
  compressHTML: true,
  prefetch: false,
  devToolbar: { enabled: false },
  markdown: {
    shikiConfig: { theme: 'github-light' },
  },
});
