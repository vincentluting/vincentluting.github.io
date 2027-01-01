// @ts-check
/**
 * The Chinese typeface (Noto Serif SC, OFL) is 1.5 MB per weight, far too much
 * to send to a visitor. After the build this goes through the finished pages
 * and gives each one a font with only the characters it uses. A new post
 * needs nothing special: its characters are found here.
 *
 * In `npm run dev` the full font is used instead, in the slices that
 * @fontsource ships.
 */
import { createHash } from 'node:crypto';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
// @ts-ignore: the package has no types.
import subsetFont from 'subset-font';

const require = createRequire(import.meta.url);
const HAN = /[\u2e80-\u2fdf\u3000-\u303f\u31c0-\u31ef\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/gu;
// Quotation marks, dash and ellipsis are in the file with the Latin letters.
const PUNCTUATION = /[\u2014\u2018\u2019\u201c\u201d\u2026]/gu;
/** Fonts smaller than this go into the page itself and save a request. */
const INLINE_BELOW = 6 * 1024;

/** @param {string} part @param {number} weight */
const source = (part, weight) =>
  readFileSync(require.resolve(`@fontsource/noto-serif-sc/files/noto-serif-sc-${part}-${weight}-normal.woff2`));
/** @param {string} text @param {RegExp} re */
const unique = (text, re) => [...new Set(text.match(re) ?? [])].sort().join('');
/** @param {string} html */
const visible = (html) =>
  html
    .replace(/<(script|style|head)\b[\s\S]*?<\/\1>/g, '')
    .replace(/<[^>]+>/g, '')
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex, n) => String.fromCodePoint(parseInt(n, hex ? 16 : 10)));

/** @returns {import('astro').AstroIntegration} */
export default function chineseFont() {
  return {
    name: 'chinese-font',
    hooks: {
      'astro:config:setup': ({ command, injectScript }) => {
        if (command !== 'dev') return;
        for (const weight of [400, 600]) injectScript('page-ssr', `import '@fontsource/noto-serif-sc/${weight}.css';`);
      },
      'astro:build:done': async ({ dir, logger }) => {
        const dist = fileURLToPath(dir);
        mkdirSync(join(dist, 'fonts'), { recursive: true });
        /** @type {Map<string, Promise<Buffer>>} */
        const made = new Map();
        /** @param {string} part @param {number} weight @param {string} chars */
        const subset = (part, weight, chars) => {
          const key = `${part}-${weight}-${chars}`;
          if (!made.has(key)) made.set(key, subsetFont(source(part, weight), chars, { targetFormat: 'woff2' }));
          return /** @type {Promise<Buffer>} */ (made.get(key));
        };

        let pages = 0;
        let largest = 0;
        const files = readdirSync(dist, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.html'));
        for (const file of files) {
          const path = join(dist, file);
          const html = readFileSync(path, 'utf8');
          const isZh = /<html[^>]* lang="?zh/.test(html);
          const text = visible(html);
          const han = unique(text, HAN);
          if (!han) continue;
          const bold = isZh
            ? unique([...html.matchAll(/<(h2|h3|strong)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => visible(m[2])).join(''), HAN)
            : '';
          // On an English page the quotation marks stay English.
          const marks = isZh ? unique(text, PUNCTUATION) : '';

          let css = '';
          let preload = '';
          let size = 0;
          for (const [part, weight, chars] of /** @type {const} */ ([
            ['chinese-simplified', 400, han],
            ['latin', 400, marks],
            ['chinese-simplified', 600, bold],
          ])) {
            if (!chars) continue;
            const font = await subset(part, weight, chars);
            size += font.length;
            let url = `data:font/woff2;base64,${font.toString('base64')}`;
            if (font.length >= INLINE_BELOW) {
              url = `/fonts/song-${weight}-${createHash('sha256').update(font).digest('hex').slice(0, 10)}.woff2`;
              writeFileSync(join(dist, url), font);
              if (weight === 400) preload = `<link rel="preload" as="font" type="font/woff2" href="${url}" crossorigin>`;
            }
            const range = [...chars].map((c) => `U+${c.codePointAt(0)?.toString(16)}`).join(',');
            css += `@font-face{font-family:"VL Song";font-weight:${weight};font-display:swap;src:url(${url}) format("woff2");unicode-range:${range}}`;
          }
          writeFileSync(path, html.replace('</head>', () => `${preload}<style>${css}</style></head>`));
          pages++;
          largest = Math.max(largest, size);
        }
        logger.info(`${pages} pages got their own Chinese font, at most ${Math.round(largest / 1024)} KB.`);
      },
    },
  };
}
