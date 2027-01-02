import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const postSchema = z.object({
  title: z.string(),
  description: z.string(),
  date: z.coerce.date(),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
  cover: z.string().optional(),
  coverAlt: z.string().optional(),
  /** Shown at the top of the post, e.g. "Written in 2024, in the first months of my MBA." */
  note: z.string().nullish(),
  /**
   * Earlier notes: kept online at the same URL and in the RSS feed, but
   * listed under "Earlier notes" at the end of the blog page and left off
   * the home page, so the first thing a visitor reads is the recent voice.
   */
  archive: z.boolean().default(false),
  /**
   * Two short lists from the post. The newest post that has them is shown
   * large on the home page: the first list fades, the second stands out.
   */
  homeLists: z.object({
    fadedIntro: z.string(),
    faded: z.array(z.string()),
    strongIntro: z.string(),
    strong: z.array(z.string()),
  }).nullish(),
});

// English and Chinese posts are two separate lists. A post does not need a
// twin; two files with the same name (or the same `slug`) are each other's
// translation, and the language switch then goes from one to the other.
const posts = defineCollection({
  loader: glob({ base: './src/content/posts', pattern: '**/*.md' }),
  schema: postSchema,
});
const postsZh = defineCollection({
  loader: glob({ base: './src/content/zh/posts', pattern: '**/*.md' }),
  schema: postSchema,
});

/** Work stories: the long version of what a CV line can only hint at. */
const storySchema = z.object({
  title: z.string(),
  /** Short title for the browser tab and Google (about 45 characters). */
  shortTitle: z.string().nullish(),
  summary: z.string(),
  company: z.string(),
  role: z.string(),
  period: z.string(),
  // Pages CMS may write an empty value; treat it as "at the end".
  order: z.number().nullish().transform((v) => v ?? 99),
  draft: z.boolean().default(false),
  /** id of the matching job in src/data/experience.yaml, if any */
  job: z.string().nullish(),
  /** Public text drawn from the case study. */
  highlights: z.object({
    contribution: z.string(),
    outcome: z.string(),
  }).nullish(),
  /** A moment from the case study, told on the home page. One story has it. */
  homeStory: z.object({ title: z.string(), text: z.string() }).nullish(),
  // Drafting notes retained for the author.
  tldr: z.object({
    context: z.string(),
    myRole: z.string(),
    team: z.string().nullish(),
    stakeholders: z.string().nullish(),
    numbers: z
      .array(z.object({ value: z.string(), label: z.string(), how: z.string().nullish() }))
      .default([]),
    skills: z.array(z.string()).default([]),
  }).nullish(),
  links: z.array(z.object({ label: z.string(), href: z.string() })).nullish().transform((v) => v ?? []),
  cover: z.string().optional(),
  coverAlt: z.string().optional(),
});
const stories = defineCollection({
  loader: glob({ base: './src/content/stories', pattern: '**/*.md' }),
  schema: storySchema,
});
const storiesZh = defineCollection({
  loader: glob({ base: './src/content/zh/stories', pattern: '**/*.md' }),
  schema: storySchema,
});

/** Stand-alone text pages such as How I work. */
const pages = defineCollection({
  loader: glob({ base: './src/content/pages', pattern: '**/*.md' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    updated: z.coerce.date().optional(),
  }),
});

export const collections = { posts, postsZh, stories, storiesZh, pages };
