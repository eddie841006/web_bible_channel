import { CheckCircle2, Filter } from 'lucide-react';
import { useState } from 'react';
import { bibleMeta } from '../lib/bible';
import type { RouteState, VideoItem } from '../types';

interface BibleMapViewProps {
  videos: VideoItem[];
  watchedIds: string[];
  navigate: (r: RouteState) => void;
}

export function BibleMapView({ videos, watchedIds, navigate }: BibleMapViewProps) {
  const [testament, setTestament] = useState<'ALL' | 'OT' | 'NT'>('ALL');
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  // 每卷書統計
  const chaptersByBook = new Map<string, Set<number>>();
  const videosByBook = new Map<string, VideoItem[]>();
  for (const v of videos) {
    if (!v.bookId) continue;
    if (!videosByBook.has(v.bookId)) videosByBook.set(v.bookId, []);
    videosByBook.get(v.bookId)!.push(v);

    if (v.chapter) {
      if (!chaptersByBook.has(v.bookId)) chaptersByBook.set(v.bookId, new Set());
      const end = v.chapterEnd || v.chapter;
      for (let ch = v.chapter; ch <= end; ch++) {
        chaptersByBook.get(v.bookId)!.add(ch);
      }
    }
  }

  const visibleCategories = bibleMeta.categories.filter(
    (c) => testament === 'ALL' || c.testament === testament
  );

  return (
    <div className="space-y-8">
      {/* Header + Filters */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#EAE2D6] pb-6 sm:flex-row sm:items-end dark:border-[#342F2A]">
        <div>
          <h1 className="font-serif-tc text-2xl font-bold text-[#2D2926] dark:text-[#F2ECE4]">
            聖經 66 卷總覽
          </h1>
          <p className="mt-1 text-sm text-[#746B62] dark:text-[#9F958A]">
            依傳統聖經分類排列，快速檢視各書卷的收錄進度與個人靈修紀錄
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#E5DDD0] bg-white p-1 dark:border-[#3A342E] dark:bg-[#252220]">
            {(
              [
                { id: 'ALL', label: '全部 (66)' },
                { id: 'OT', label: '舊約 (39)' },
                { id: 'NT', label: '新約 (27)' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                onClick={() => setTestament(tab.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  testament === tab.id
                    ? 'bg-[#B07D52] text-white'
                    : 'text-[#625950] hover:text-[#2D2926] dark:text-[#B5AAA0]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <button
            onClick={() => setOnlyAvailable((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
              onlyAvailable
                ? 'border-[#B07D52] bg-[#F4E9DD] text-[#8E5E36] dark:bg-[#352B23] dark:text-[#DFB386]'
                : 'border-[#E5DDD0] bg-white text-[#625950] dark:border-[#3A342E] dark:bg-[#252220] dark:text-[#B5AAA0]'
            }`}
          >
            <Filter className="h-3.5 w-3.5" />
            僅顯示已有影音
          </button>
        </div>
      </div>

      {/* Categories */}
      <div className="space-y-10">
        {visibleCategories.map((cat) => {
          const books = bibleMeta.books
            .filter((b) => b.category === cat.id)
            .filter((b) => !onlyAvailable || (videosByBook.get(b.id)?.length || 0) > 0);

          if (books.length === 0) return null;

          return (
            <section key={cat.id}>
              <div className="mb-3.5 flex items-baseline gap-2.5">
                <h2 className="font-serif-tc text-lg font-bold text-[#2D2926] dark:text-[#F2ECE4]">
                  {cat.name}
                </h2>
                <span className="text-xs text-[#9A9086] dark:text-[#837A70]">{cat.en}</span>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
                {books.map((book) => {
                  const bookVideos = videosByBook.get(book.id) || [];
                  const coveredCount = chaptersByBook.get(book.id)?.size || 0;
                  const watchedInBook = bookVideos.filter((v) =>
                    watchedIds.includes(v.videoId)
                  ).length;
                  const hasVideos = bookVideos.length > 0;
                  const pct = Math.min(100, Math.round((coveredCount / book.chapters) * 100));
                  const unit = book.unit || '章';

                  return (
                    <button
                      key={book.id}
                      onClick={() => navigate({ view: 'book', bookId: book.id })}
                      className={`group flex flex-col rounded-2xl border p-3.5 text-left transition-all cursor-pointer ${
                        hasVideos
                          ? 'border-[#E2D6C5] bg-white hover:-translate-y-0.5 hover:border-[#B07D52] hover:shadow-sm dark:border-[#3C352E] dark:bg-[#24211E] dark:hover:border-[#8C6442]'
                          : 'border-[#EFE9E0] bg-[#F7F3EC]/60 opacity-70 hover:opacity-100 dark:border-[#2C2824] dark:bg-[#1F1D1B]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-medium text-[#9A9086] dark:text-[#837A70]">
                          {book.short}
                        </span>
                        {watchedInBook > 0 && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#5A7A64] dark:text-[#84AE92]">
                            <CheckCircle2 className="h-3 w-3" />
                            {watchedInBook}
                          </span>
                        )}
                      </div>

                      <div className="font-serif-tc mt-1.5 text-[15px] font-bold text-[#2D2926] group-hover:text-[#8E5E36] dark:text-[#F2ECE4] dark:group-hover:text-[#DFB386]">
                        {book.name}
                      </div>

                      <div className="mt-0.5 text-[11px] text-[#8E847A] dark:text-[#8A8076]">
                        {hasVideos
                          ? `已收錄 ${coveredCount}/${book.chapters}${unit}`
                          : `共 ${book.chapters}${unit} · 待收錄`}
                      </div>

                      <div className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-[#EFE7DC] dark:bg-[#332E29]">
                        <div
                          className={`h-full rounded-full transition-all ${
                            hasVideos ? 'bg-[#B07D52]' : 'bg-transparent'
                          }`}
                          style={{ width: hasVideos ? `${Math.max(pct, 8)}%` : '0%' }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
