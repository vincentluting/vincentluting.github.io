import { z } from 'astro/zod';

const str = z.string().trim();
const optStr = str.optional().or(z.literal('').transform(() => undefined));

export const SiteSchema = z.object({
  name: str,
  preferredName: str,
  fullName: str,
  role: str,
  tagline: str,
  headline: str,
  heroIntro: str.default(''),
  location: str,
  email: str,
  linkedin: z.url(),
  github: z.url().optional().or(z.literal('').transform(() => undefined)),
  cvPath: z.string().default(''),
  portrait: str,
  url: z.url(),
  description: str,
  languages: z.array(z.object({ name: str, level: str, short: optStr })).default([]),
  googleSiteVerification: z.string().default(''),
});

/** What is written differently on the Chinese pages (site.zh.yaml). */
export const SiteZhSchema = SiteSchema.pick({
  role: true,
  tagline: true,
  headline: true,
  heroIntro: true,
  location: true,
  description: true,
  languages: true,
});

/** Something I made, with a link to it or to the story about it, if there is one. */
export const MadeSchema = z.object({ name: str, what: str, href: optStr });

export const AboutSchema = z.object({
  intro: z.array(str).default([]),
  homeIntro: str.default(''),
  /** The sentence under the greeting: a quiet start and the part in large type. */
  homeLine: z.object({ before: str.default(''), line: str }).nullish(),
  hobbies: z.array(str).default([]),
  made: z.array(MadeSchema).nullish().transform((v) => v ?? []),
});

export const TestimonialSchema = z.object({
  quote: str,
  name: str,
  title: str,
  company: optStr,
  relation: optStr,
  link: optStr,
});
export const TestimonialsFileSchema = z.object({ items: z.array(TestimonialSchema).nullish().transform((v) => v ?? []) });

export type Site = z.infer<typeof SiteSchema>;
export type About = z.infer<typeof AboutSchema>;
export type Testimonial = z.infer<typeof TestimonialSchema>;
