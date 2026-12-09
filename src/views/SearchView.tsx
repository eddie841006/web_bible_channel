import { Search } from 'lucide-react';
import { useState } from 'react';
import { VideoCard } from '../components/VideoCard';
import { bibleMeta, getBookById } from '../lib/bible';
import type { ChannelInfo, RouteState, VideoItem } from '../types';

interface SearchViewProps {
  initialQuery: string;
  videos: VideoItem[];
  channels: ChannelInfo[];
  watchedIds: string[];
  navigate: (r: RouteState) => void;
}

export function SearchView({
  initialQuery,
  videos,
  channels,
  watchedIds,
  navigate,
}: SearchViewProps) {
  const [query, setQuery] = useState(initialQuery);
  const channelMap = new Map(channels.map((c) => [c.id, c]));

  const q = query.trim().toLowerCase();

  const matchedBooks = q
    ? bibleMeta.books.filter(
        (b) =>
          b.name.toLowerCase().includes(q) ||
          b.en.toLowerCase().includes(q) ||
          b.short.toLowerCase().includes(q)
      )
    : [];

  const matchedVideos = q
    ? videos.filter((v) => {
        const book = getBookById(v.bookId);
        return (
          v.title.toLowerCase().includes(q) ||
          v.description.toLowerCase().includes(q) ||
          (v.topicName && v.topicName.toLowerCase().includes(q)) ||
          (book && (book.name.toLowerCase().includes(q) || book.en.toLowerCase().includes(q)))
        );
      })
    : [];

  return (
    <div className="space-y-8">
      <div className="mx-auto max-w-2xl">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-[#91867B]" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="輸入書卷名、章節（如：箴言 21）、或主題關鍵字…"
            autoFocus
            className="w-full rounded-2xl border border-[#DFD5C7] bg-white py-3.5 pl-12 pr-4 text-base text-[#2D2926] shadow-xs outline-none focus:border-[#B07D52] dark:border-[#3A342E] dark:bg-[#24211E] dark:text-[#F2ECE4]"
          />
        </div>
      </div>

      {!q ? (
        <div className="py-12 text-center text-sm text-[#8E847A]">
          請輸入關鍵字開始搜尋，例如：「哈巴谷書」、「箴言」、「導論」、「見證」
        </div>
      ) : (
        <div className="space-y-8">
          {matchedBooks.length > 0 && (
            <section>
              <h2 className="font-serif-tc mb-3 text-base font-bold text-[#2D2926] dark:text-[#F2ECE4]">
                相關經卷 ({matchedBooks.length})
              </h2>
              <div className="flex flex-wrap gap-2">
                {matchedBooks.map((b) => (
                  <button
                    key={b.id}
                    onClick={() => navigate({ view: 'book', bookId: b.id })}
                    className="rounded-xl border border-[#E2D6C5] bg-white px-4 py-2 text-sm font-medium text-[#2D2926] hover:border-[#B07D52] hover:text-[#8E5E36] dark:border-[#3A342E] dark:bg-[#24211E] dark:text-[#F2ECE4] cursor-pointer"
                  >
                    {b.name} <span className="text-xs text-[#9A9086]">{b.en}</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          <section>
            <h2 className="font-serif-tc mb-4 text-base font-bold text-[#2D2926] dark:text-[#F2ECE4]">
              符合的影音 ({matchedVideos.length})
            </h2>
            {matchedVideos.length === 0 ? (
              <p className="rounded-2xl border border-dashed border-[#DFD5C7] py-12 text-center text-sm text-[#8E847A] dark:border-[#3A342E]">
                找不到包含「{query}」的影音內容。
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {matchedVideos.map((v) => (
                  <VideoCard
                    key={v.videoId}
                    video={v}
                    channel={channelMap.get(v.channelId)}
                    watched={watchedIds.includes(v.videoId)}
                    showChannelBadge={channels.length > 1}
                    onOpen={() => navigate({ view: 'watch', videoId: v.videoId })}
                  />
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
