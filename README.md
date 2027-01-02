# vincentluting.github.io

Personal site of Vincent Lu, an IT project manager in Utrecht focused on IT, data and AI projects. It brings together selected work, the Deep Dive thesis project, and writing about AI, work and life between China and the Netherlands.
Live at **https://vincentluting.github.io**.

Built with [Astro 7](https://astro.build), Tailwind CSS 4 and self-hosted fonts (Newsreader +
IBM Plex Mono). The design is "ink on paper", kept quiet: a fine paper grain, large serif type
with a lot of room around it, a vermilion VL seal, and motion that feels like ink and paper. There is no client-side framework.
About 7 KB of JavaScript (gzipped) runs on first load; a further cinematic layer (GSAP) is
fetched afterwards, and only while motion is on:

| Effect | Where | Code |
|---|---|---|
| Ink drifting through water behind the hero: three drops when the page opens, then the water comes to rest and answers the cursor and clicks (WebGL, desktop only; skipped on low-power devices, and it sleeps when off-screen or idle) | Home | `src/scripts/fluid-ink.ts`, adapted from [astro-sumi](https://github.com/kpab/astro-sumi) (MIT, © 2026 kpab) |
| A painting hidden under the paper (Huang Gongwang, public domain) that the cursor uncovers like a wet brush. The hero shows one glimpse of it by itself, so people know it is there. It opens in the hero and in the margins beside the content, never under text | Home | `src/components/ink/PageInk.astro`, `src/scripts/fluid-ink.ts` (mode `page`) |
| Ink-bleed title reveal, signature, seal stamp, scroll reveal | All pages | `src/scripts/motion.ts`, `src/styles/global.css` |
| Page transitions: the new page spreads out like ink on wet paper | All pages | `@view-transition` in `src/components/BaseHead.astro`, the look in `src/styles/global.css` (Chrome, Edge, Safari) |
| Headings revealed line by line, cards dropped onto the page, background parallax behind the hero, signature written as you scroll | All pages | `src/scripts/cinema.ts` ([GSAP](https://gsap.com) SplitText + ScrollTrigger) |
| Two brush strokes that come from both sides of the page and meet, drawn as you scroll | Home | `src/components/home/Between.astro` (Firefox shows them finished) |
| Magnetic buttons and cards that tip towards the pointer (mouse only, not on reading pages) | Home, About, Stories | `src/scripts/pointer.ts` |
| Reading progress thread down the right edge | Stories, posts | `src/styles/global.css` (CSS only) |

Everything is decoration on top of a complete page. Scrolling is native (no smooth-scroll
library), and reveal animations only hide text that is still off-screen when the script runs, so
a failed script never leaves text invisible. Visitors can switch the motion off with the wave
button in the header (saved in their browser), and it is off by default for people whose system
asks for reduced motion. Print shows every page in black on white, without buttons and
navigation, also from the dark theme. The signature is a fixed SVG path in `src/lib/shapes.ts`
(made once with the OFL font Mrs Saint Delafield).

## Develop

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static output in dist/, then scripts/check-dist.mjs
npm run preview    # serve dist/ locally
npm run check      # astro check (types + template errors)
```

Requires Node 22.12+ (see `.nvmrc`).

`npm run build` removes HTML comments from the built pages and then runs
`scripts/check-dist.mjs`, which fails the build if a `TODO(Vincent)` note, a drafting remark or a
phone number reaches `dist/`. The notes stay in the Markdown source; they are never published.

## Two languages

English is at `/`, Chinese at `/zh/`. Both use the same templates
(`src/pages/[...locale]/`), so a change to the design applies to both.

- **Texts are written per language, not translated line by line.** They live in separate files:

| | English | Chinese |
|---|---|---|
| Name, contact links, portrait | `src/data/site.yaml` | the same file |
| Job title, home page intro, description | `src/data/site.yaml` | `src/data/site.zh.yaml` |
| About, things I made | `src/data/about.yaml` | `src/data/about.zh.yaml` |
| Posts | `src/content/posts/` | `src/content/zh/posts/` |
| Case studies | `src/content/stories/` | `src/content/zh/stories/` |
| Buttons, labels, page titles | `src/i18n/ui.ts` | the same file |
| Deep Dive and Echo blocks | `src/components/work/` | the same files |
| Share image | `public/og-default.png` | `public/og-zh.png` |

- **A post does not need a translation.** Two posts with the same `slug` (or file name) are a
  pair: the language switch goes from one to the other, and search engines are told (`hreflang`).
  For a post without a twin the switch goes to the blog page of the other language, and that page
  shows a link to the posts it does not have.
- **Chinese font.** Noto Serif SC, cut down after the build to the characters each page uses
  (`src/integrations/chinese-font.mjs`, under 100 KB a page). Sizes and line heights for Chinese are in
  the `:lang(zh)` block of `src/styles/global.css`.

How the Chinese should read: like telling a friend. Short everyday words, the facts first, no dashes, no
"不是……而是……" for effect, no rows of three, no closing slogan. Never turn a translated quotation back into
Chinese as if it were the original: paraphrase it or look the original up.

## Design rules

A few fixed rules keep the site orderly as it grows. Follow them when you add
a page or a section.

- **One grid.** From 64rem up, every section sits on 12 columns: its label on
  the left (4 columns), its content on the right (8). Below that the label
  stacks on top. Use `GridSection` for home sections and page groups and
  `PageHeader` for page tops; the footer and the case study and post pages use
  the same `page-grid` utility. The home hero uses the same 12 columns (text 8,
  portrait 4) and fills the first screen on wide displays.
- **One type scale.** Sizes come only from the tokens in
  `src/styles/global.css`. Two fixed mono sizes: `text-meta` (12) and
  `text-label` (13). Body is `text-body` (18). The serif sizes grow with the
  window: `text-lead` (20–22), `text-title` (22–28, list rows), `text-h3`
  (26–34), `text-h2` (32–52, section and article titles), `text-h1` (40–76,
  page titles) and `text-display` (52–124, the greeting). Headings are set in
  the regular weight; size does the work, not boldness. IBM Plex Mono is for
  labels and meta, Newsreader for everything else.
- **Quiet paper.** The page is a fine, even grain and nothing else, and the
  header is the top of the same sheet. Photos are clean prints on a narrow mat
  (`photo-print`), not torn sheets, and page titles carry no decoration. The
  ink lives in four places only: the hero, the two strokes below it, the seal and the signature. The
  share image (`public/og-default.png`) follows the hero.
- **Level lines.** Things that stand side by side share a line: the label and
  the page title start at the same height, a row's meta line and its title
  stand on the same baseline, and the ring is centred on the title's first
  line.
- **Clean breaks.** Titles of rows, case studies and posts go through
  `TitleText`, so a line never ends on a small word ("of a") and never splits a
  name ("Amazon Ads") or a short compound ("self-service").
- **Lines.** Dividers between sections are as wide as the content. Only the
  page frame (the bottom of the hero band, the top of the footer) runs edge to
  edge.
- **Lists, not cards, for text.** Every list row is `ListRow`: a meta line,
  the title, an optional description, and an arrow in a ring on the title's
  line (→ on this site, ↗ to another site). From 48rem up the meta line stands
  in its own narrow column left of the title; a row without meta takes
  `indent` to stay aligned with the rows above it, and a row without a link has
  no arrow. The list itself takes
  `row-list`: on wide screens the first title starts level with the label on
  the left and a line closes the list, on phones the line stands on top. The
  link that leads on from a list or paragraph ("All work") is `MoreLink`, also
  for profiles and other sites.
- **Easy to hit.** Every small link or button carries `tap-area`: it looks the
  same, but the area around it is at least 44px each way on touch screens.
- **Arrows are `Arrow`, never typed.** Neither font has → or ↗, so as text
  they look different on every device.
- **One word per thing.** The navigation word is the eyebrow of its section
  and page (Work, About, Blog, Contact). A teaser on the home page and the page
  it leads to share the same heading. Work items are called case studies. The
  home page follows the order of the navigation.
- **Ink.** Vermilion means "you can click this" or "this is me" (the name, the seal,
  the signature); labels that are not links are grey.
- **Reading.** Long text (`.prose`) keeps about 70 characters a line (38rem).

## Editing content without code

All text on the site lives in plain YAML and Markdown files, and the repo has a
[Pages CMS](https://pagescms.org) config (`.pages.yml`). To edit through forms:

1. Go to https://app.pagescms.org and sign in with GitHub.
2. Install the Pages CMS GitHub App for this repository (one-time).
3. Open the repo. You get sections for Profile & contact, About page,
   Case studies, How I work, Testimonials and Blog, plus image uploads.
4. Save. Each save is a commit to `main`, and the site rebuilds in about a minute.

You can also edit the same files directly on github.com (pencil icon on a file).

## Where things live

| What | Where |
|---|---|
| Name, the short intro on the home page, contact links, portrait, Search Console code | `src/data/site.yaml` |
| Case studies (the Work page) | `src/content/stories/<slug>.md`. `order` sets the order. On the home page the one with `homeStory` comes first as a story, then the results of the next two |
| Things I made (Work page and the Work section of the home page) | `made` in `src/data/about.yaml`. Leave `href` out for something without a page |
| Deep Dive and Echo blocks on the Work page | `src/components/work/DeepDive.astro`, `src/components/work/Echo.astro` |
| About page story and hobbies | `src/data/about.yaml`. `homeIntro` is the short introduction on the home page, `homeLine` the large sentence above the two ink strokes |
| Contact block (the footer of every page) | `src/components/Footer.astro` |
| Working methods draft | `src/content/pages/how-i-work.md` (unlisted at `/how-i-work/`) |
| Testimonials | `src/data/testimonials.yaml` — not shown on any page at the moment |
| Blog posts | `src/content/posts/<slug>.md` — `archive: true` lists a post under "Earlier notes" at the end of the blog page and keeps it off the home page (same URL, still in RSS). The newest post with `homeLists` is shown large on the home page |
| Uploaded images (portrait, post covers) | `src/assets/uploads/` — referenced as `/src/assets/uploads/<file>` |
| CV PDF (optional) | `public/cv/`, referenced as `/cv/<file>.pdf` in `cvPath`. It is empty now, so the site has no CV download; the buttons come back when you set it |
| Default social share image | `public/og-default.png` (1200×630) |
| Colours, fonts, dark mode tokens | `src/styles/global.css` |

The YAML files are validated at build time (`src/data/types.ts`). If a value is
missing or malformed, `npm run build` (and the GitHub Action) fails with a message
naming the file and field.

## Adding a story

In Pages CMS: Case studies → Add. Give it a title like the start of a story ("Why vendors on Amazon waited so long for an answer"),
add a short title only if the title is longer than about 45 characters (a shorter version with the same meaning, used for the browser tab and Google), and write the body with these headings: The situation, The hard part, What I did, What came out of it, and,
only in your own words, What I would do differently. Use the public highlight fields for your specific contribution and an attributable outcome. Notes like `<!-- TODO(Vincent): ... -->` are HTML comments removed from the built site.

## Adding a post

In Pages CMS: Blog → Add. Or create `src/content/posts/my-slug.md`:

```md
---
title: "Post title"
description: "One or two sentences used in cards, SEO and RSS."
date: 2026-01-31
tags: ["ai"]
cover: /src/assets/uploads/posts/my-slug.webp
coverAlt: "What the image shows"
---

Body in Markdown.
```

The file name becomes the URL: `/posts/my-slug/`.

## Deploy

Every push to `main` runs `.github/workflows/deploy.yml`, which builds the site with
`withastro/action` and publishes it to GitHub Pages (source: GitHub Actions).
