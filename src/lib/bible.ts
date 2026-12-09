import bibleMetaRaw from '../../data/bible-meta.json';
import type { BibleBook, BibleMeta, VideoItem } from '../types';

export const bibleMeta = bibleMetaRaw as BibleMeta;

export const bookMap = new Map<string, BibleBook>(
  bibleMeta.books.map((b) => [b.id, b])
);

export const categoryMap = new Map(
  bibleMeta.categories.map((c) => [c.id, c])
);

export function getBookById(bookId: string | null): BibleBook | undefined {
  if (!bookId) return undefined;
  return bookMap.get(bookId);
}

export function formatChapterLabel(book: BibleBook | undefined, video: VideoItem): string {
  if (!book) return video.topicName || '專題分享';
  if (video.isIntro) return `${book.name} · 導論`;
  const unit = book.unit || '章';
  if (video.chapter && video.chapterEnd && video.chapterEnd !== video.chapter) {
    return `${book.name} 第 ${video.chapter}–${video.chapterEnd} ${unit}`;
  }
  if (video.chapter) {
    return `${book.name} 第 ${video.chapter} ${unit}`;
  }
  return book.name;
}

export function formatDate(iso: string): string {
  if (!iso) return '';
  try {
    const d = new Date(iso);
    return `${d.getFullYear()}/${String(d.getMonth() + 1).padStart(2, '0')}/${String(
      d.getDate()
    ).padStart(2, '0')}`;
  } catch {
    return '';
  }
}
