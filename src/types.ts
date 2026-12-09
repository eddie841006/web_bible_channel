export interface BibleCategory {
  id: string;
  testament: 'OT' | 'NT';
  name: string;
  en: string;
}

export interface BibleBook {
  id: string;
  order: number;
  testament: 'OT' | 'NT';
  category: string;
  name: string;
  short: string;
  en: string;
  chapters: number;
  unit?: string;
  aliases?: string[];
}

export interface BibleMeta {
  categories: BibleCategory[];
  books: BibleBook[];
}

export interface ChannelPlaylist {
  id: string;
  title: string;
  itemCount: number;
}

export interface ChannelInfo {
  id: string;
  name: string;
  handle: string;
  youtubeUrl: string;
  youtubeChannelId: string;
  avatar: string;
  verse: string;
  description: string;
  accentColor: string;
  videoCount: number;
  playlists: ChannelPlaylist[];
}

export type ResourceKind =
  | 'youtube'
  | 'youtube-playlist'
  | 'mp3'
  | 'elibrary'
  | 'article'
  | 'hymn'
  | 'link';

export interface ParsedResource {
  section: string;
  sectionLabel: string;
  kind: ResourceKind;
  title: string;
  speaker: string;
  meta: string;
  note: string;
  startSeconds: number | null;
  url: string;
  youtubeId: string | null;
  playlistId: string | null;
  isCurrent: boolean;
}

export interface VideoDetail {
  description: string;
  scripture: string;
  resources: ParsedResource[];
}

export interface VideoItem {
  videoId: string;
  channelId: string;
  title: string;
  description: string;
  publishedAt: string;
  duration: string;
  thumbnail: string;
  playlists: string[];
  bookId: string | null;
  chapter: number | null;
  chapterEnd: number | null;
  isIntro: boolean;
  topicId: string | null;
  topicName: string | null;
  parseSource: 'auto' | 'override';
  ytCount?: number;
  playlistCount?: number;
  resourceCount?: number;
}

export interface CatalogData {
  generatedAt: string;
  isSampleData?: boolean;
  hasDetailShards?: boolean;
  channels: ChannelInfo[];
  videos: VideoItem[];
}

export type RouteState =
  | { view: 'home' }
  | { view: 'bible' }
  | { view: 'book'; bookId: string; highlightChapter?: number }
  | { view: 'watch'; videoId: string }
  | { view: 'topics'; topicId?: string }
  | { view: 'channels' }
  | { view: 'search'; query: string };
