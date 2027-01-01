import { getCollection, type CollectionEntry } from 'astro:content';
import { other, type Locale } from '../i18n';

export type Post = CollectionEntry<'posts'> | CollectionEntry<'postsZh'>;

/** Published posts in one language, newest first. */
export async function getPosts(locale: Locale): Promise<Post[]> {
  const posts: Post[] = await getCollection(locale === 'zh' ? 'postsZh' : 'posts', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

/** True when the other language has posts that do not exist in this one. */
export async function hasOnlyInOther(locale: Locale): Promise<boolean> {
  const here = new Set((await getPosts(locale)).map((p) => p.id));
  return (await getPosts(other(locale))).some((p) => !here.has(p.id));
}
