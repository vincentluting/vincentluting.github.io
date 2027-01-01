import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { LANG, i18n, localeOf } from '../i18n';
import { getPosts } from './posts';

/** The RSS feed of the language the URL is in: /rss.xml or /zh/rss.xml. */
export async function feed(context: APIContext) {
  const { t, l, site } = i18n(context.url);
  const locale = localeOf(context.url);
  const posts = await getPosts(locale);
  return rss({
    title: t.blog.feed(site.fullName),
    description: t.blog.feedDescription(site.fullName),
    site: new URL(l('/'), context.site!).toString(),
    items: posts.map((post) => ({
      title: post.data.title,
      description: post.data.description,
      pubDate: post.data.date,
      link: new URL(l(`/posts/${post.id}/`), context.site!).toString(),
    })),
    customData: `<language>${LANG[locale]}</language>`,
  });
}
