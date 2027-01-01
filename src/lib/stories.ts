import { getCollection, type CollectionEntry } from 'astro:content';
import type { Locale } from '../i18n';

export type Story = CollectionEntry<'stories'> | CollectionEntry<'storiesZh'>;

/** Published stories in one language, in reading order. */
export async function getStories(locale: Locale): Promise<Story[]> {
  const stories: Story[] = await getCollection(locale === 'zh' ? 'storiesZh' : 'stories', ({ data }) => !data.draft);
  return stories.sort((a, b) => a.data.order - b.data.order || a.data.title.localeCompare(b.data.title));
}

/** Unique view-transition name so a card title can morph into the story's h1. */
export const storyTransition = (id: string) => `story-${id.replace(/[^a-z0-9-]/gi, '-')}`;
