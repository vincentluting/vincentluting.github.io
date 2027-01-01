/**
 * All site content lives in the YAML files next to this module. They are
 * editable without touching code (directly on GitHub or through Pages CMS,
 * see .pages.yml). This module parses and validates them at build time so a
 * typo in the YAML fails the build with a readable message instead of
 * producing a broken page.
 */
import YAML from 'yaml';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import type { z } from 'astro/zod';
import siteRaw from './site.yaml?raw';
import siteZhRaw from './site.zh.yaml?raw';
import aboutRaw from './about.yaml?raw';
import aboutZhRaw from './about.zh.yaml?raw';
import testimonialsRaw from './testimonials.yaml?raw';
import { AboutSchema, TestimonialsFileSchema, SiteSchema, SiteZhSchema } from './types';

function load<T extends z.ZodTypeAny>(file: string, schema: T, raw: string): z.infer<T> {
  let data: unknown;
  try {
    data = YAML.parse(raw);
  } catch (e) {
    throw new Error(`src/data/${file} is not valid YAML: ${(e as Error).message}`);
  }
  const result = schema.safeParse(data);
  if (!result.success) {
    const issues = result.error.issues.map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`).join('\n');
    throw new Error(`src/data/${file} has invalid content:\n${issues}`);
  }
  return result.data;
}

export const site = load('site.yaml', SiteSchema, siteRaw);

/** URL of the CV PDF, or undefined when the file is not in public/ (buttons are then hidden). */
export const cvUrl: string | undefined = (() => {
  const path = site.cvPath?.trim();
  if (!path) return undefined;
  const onDisk = join(process.cwd(), 'public', path.replace(/^\//, ''));
  if (!existsSync(onDisk)) {
    console.warn(`[site] CV not found at public${path}; hiding the Download CV buttons.`);
    return undefined;
  }
  return encodeURI(path);
})();
export const about = load('about.yaml', AboutSchema, aboutRaw);

/**
 * The texts of both languages. site.zh.yaml only holds what is written
 * differently in Chinese; name, email, links and portrait come from site.yaml.
 */
export const content = {
  en: { site, about },
  zh: {
    site: { ...site, ...load('site.zh.yaml', SiteZhSchema, siteZhRaw) },
    about: load('about.zh.yaml', AboutSchema, aboutZhRaw),
  },
};
export const testimonials = load('testimonials.yaml', TestimonialsFileSchema, testimonialsRaw).items;

export type * from './types';
