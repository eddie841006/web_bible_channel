import { ArrowRight, BookOpen, CheckCircle2, Compass, PlayCircle, Sparkles } from 'lucide-react';
import { VideoCard } from '../components/VideoCard';
import { bibleMeta, formatChapterLabel, getBookById } from '../lib/bible';
import type { ChannelInfo, RouteState, VideoItem } from '../types';

interface HomeViewProps {
  videos: VideoItem[];
  channels: ChannelInfo[];
  watchedIds: string[];
  lastWatchedId: string | null;
  navigate: (r: RouteState) => void;
}

export function HomeView({
  videos,
  channels,
  watchedIds,
  lastWatchedId,
  navigate,
}: HomeViewProps) {
  const channelMap = new Map(channels.map((c) => [c.id, c]));
  const primaryChannel = channels[0];

  const recentVideos = videos.slice(0, 6);
  const lastWatchedVideo = lastWatchedId
    ? videos.find((v) => v.videoId === lastWatchedId)
    : null;

  // 統計每卷書的收錄章數
  const bookStats = new Map<string, Set<number>>();
  const bookIntroCount = new Map<string, number>();
  for (const v of videos) {
    if (!v.bookId) continue;
    if (v.isIntro) {
      bookIntroCount.set(v.bookId, (bookIntroCount.get(v.bookId) || 0) + 1);
    }
    if (v.chapter) {
      if (!bookStats.has(v.bookId)) bookStats.set(v.bookId, new Set());
      const end = v.chapterEnd || v.chapter;
      for (let ch = v.chapter; ch <= end; ch++) {
        bookStats.get(v.bookId)!.add(ch);
      }
    }
  }

  const activeBooks = bibleMeta.books
    .filter((b) => (bookStats.get(b.id)?.size || 0) > 0 || (bookIntroCount.get(b.id) || 0) > 0)
    .slice(0, 8);

  const coveredBooksCount = bibleMeta.books.filter(
    (b) => (bookStats.get(b.id)?.size || 0) > 0 || (bookIntroCount.get(b.id) || 0) > 0
  ).length;

  // 專題整理
  const topicCounts = new Map<string, { id: string; name: string; count: number }>();
  for (const v of videos) {
    if (!v.bookId && v.topicId && v.topicName) {
      const existing = topicCounts.get(v.topicId);
      if (existing) existing.count++;
      else topicCounts.set(v.topicId, { id: v.topicId, name: v.topicName, count: 1 });
    }
  }
  const topics = Array.from(topicCounts.values());

  return (
    <div className="space-y-12">
      {/* Morning Devotional Hero */}
      <section className="morning-hero-bg relative overflow-hidden rounded-3xl border border-[#EAE2D6] p-6 sm:p-10 dark:border-[#342F2A]">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full bg-[#F2E7D9] px-3.5 py-1 text-xs font-medium text-[#8E5E36] dark:bg-[#352B23] dark:text-[#DFB386]">
            <Sparkles className="h-3.5 w-3.5" />
            每日清晨靈修 · 聖經經卷系統整理
          </div>

          <h1 className="font-serif-tc mt-4 text-2xl font-bold leading-relaxed text-[#2D2926] sm:text-3xl dark:text-[#F2ECE4]">
            求你使我清晨得聽你慈愛之言，
            <br className="hidden sm:inline" />
            因我倚靠你。
          </h1>

          <p className="mt-3 text-sm leading-relaxed text-[#6E655C] sm:text-base dark:text-[#B5AAA0]">
            {primaryChannel?.description ||
              '依聖經 66 卷書與章節脈絡整理教會影音，讓每日讀經、逐章查經與專題靈修更有架構。'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              onClick={() => navigate({ view: 'bible' })}
              className="inline-flex items-center gap-2 rounded-xl bg-[#B07D52] px-5 py-2.5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[#96663F] cursor-pointer"
            >
              <BookOpen className="h-4 w-4" />
              瀏覽聖經 66 卷
            </button>
            <button
              onClick={() => navigate({ view: 'topics' })}
              className="inline-flex items-center gap-2 rounded-xl border border-[#DDD3C5] bg-white/80 px-5 py-2.5 text-sm font-medium text-[#4A433C] transition-colors hover:border-[#B07D52] hover:text-[#8E5E36] dark:border-[#3E3832] dark:bg-[#252220] dark:text-[#E5DDD4] cursor-pointer"
            >
              <Compass className="h-4 w-4" />
              專題與概論
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="mt-8 grid grid-cols-3 gap-3 border-t border-[#E6DDD0]/80 pt-6 sm:max-w-lg dark:border-[#342F2A]">
          <div>
            <div className="font-serif-tc text-xl font-bold text-[#2D2926] sm:text-2xl dark:text-[#F2ECE4]">
              {videos.length}
            </div>
            <div className="text-xs text-[#746B62] dark:text-[#9F958A]">收錄影音</div>
          </div>
          <div>
            <div className="font-serif-tc text-xl font-bold text-[#2D2926] sm:text-2xl dark:text-[#F2ECE4]">
              {coveredBooksCount}
              <span className="text-sm font-normal text-[#91867B]"> / 66</span>
            </div>
            <div className="text-xs text-[#746B62] dark:text-[#9F958A]">涵蓋經卷</div>
          </div>
          <div>
            <div className="font-serif-tc text-xl font-bold text-[#5A7A64] sm:text-2xl dark:text-[#84AE92]">
              {watchedIds.length}
            </div>
            <div className="text-xs text-[#746B62] dark:text-[#9F958A]">我的靈修足跡</div>
          </div>
        </div>
      </section>

      {/* Continue Watching */}
      {lastWatchedVideo && (
        <section className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#DFD4C4] bg-[#F7F1E8] p-5 sm:flex-row sm:items-center dark:border-[#3A332C] dark:bg-[#24201C]">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#5A7A64]/15 text-[#5A7A64] dark:bg-[#5A7A64]/25 dark:text-[#92BCA0]">
              <PlayCircle className="h-6 w-6" />
            </div>
            <div>
              <div className="text-xs font-medium text-[#746B62] dark:text-[#A3988C]">
                繼續上次靈修
              </div>
              <div className="font-serif-tc text-base font-semibold text-[#2D2926] dark:text-[#F2ECE4]">
                {lastWatchedVideo.title}
              </div>
              <div className="text-xs text-[#8E5E36] dark:text-[#DFB386]">
                {formatChapterLabel(getBookById(lastWatchedVideo.bookId), lastWatchedVideo)}
              </div>
            </div>
          </div>
          <button
            onClick={() => navigate({ view: 'watch', videoId: lastWatchedVideo.videoId })}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#2D2926] px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-[#47403B] dark:bg-[#B07D52] dark:hover:bg-[#96663F] cursor-pointer"
          >
            前往觀看
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </section>
      )}

      {/* Active Bible Books */}
      <section>
        <div className="mb-5 flex items-end justify-between">
          <div>
            <h2 className="font-serif-tc text-xl font-bold text-[#2D2926] dark:text-[#F2ECE4]">
              已收錄經卷快速導覽
            </h2>
            <p className="mt-1 text-xs text-[#746B62] dark:text-[#9F958A]">
              點擊書卷進入章節方格，按順序逐章靈修
            </p>
          </div>
          <button
            onClick={() => navigate({ view: 'bible' })}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#8E5E36] hover:underline dark:text-[#DFB386] cursor-pointer"
          >
            查看全部 66 卷
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
          {activeBooks.map((book) => {
            const count = bookStats.get(book.id)?.size || 0;
            const pct = Math.min(100, Math.round((count / book.chapters) * 100));
            const unit = book.unit || '章';
            return (
              <button
                key={book.id}
                onClick={() => navigate({ view: 'book', bookId: book.id })}
                className="group flex flex-col rounded-2xl border border-[#EAE2D6] bg-white p-4 text-left transition-all hover:-translate-y-0.5 hover:border-[#C9A785] hover:shadow-sm dark:border-[#342F2A] dark:bg-[#24211E] dark:hover:border-[#634C38] cursor-pointer"
              >
                <div className="flex items-start justify-between">
                  <span className="rounded-md bg-[#F4E9DD] px-2 py-0.5 text-[10px] font-medium text-[#8E5E36] dark:bg-[#352B23] dark:text-[#DFB386]">
                    {book.testament === 'OT' ? '舊約' : '新約'}
                  </span>
                  <span className="text-[11px] font-medium text-[#746B62] dark:text-[#A3988C]">
                    {count} / {book.chapters} {unit}
                  </span>
                </div>
                <div className="font-serif-tc mt-2.5 text-base font-bold text-[#2D2926] group-hover:text-[#8E5E36] dark:text-[#F2ECE4] dark:group-hover:text-[#DFB386]">
                  {book.name}
                </div>
                <div className="text-[11px] text-[#9A9086] dark:text-[#837A70]">{book.en}</div>
                <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[#EFE7DC] dark:bg-[#342E29]">
                  <div
                    className="h-full rounded-full bg-[#B07D52] transition-all"
                    style={{ width: `${Math.max(pct, 6)}%` }}
                  />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Latest Videos */}
      <section>
        <div className="mb-5 flex items-end justify-between">
          <div>
            <h2 className="font-serif-tc text-xl font-bold text-[#2D2926] dark:text-[#F2ECE4]">
              最新上架靈修
            </h2>
            <p className="mt-1 text-xs text-[#746B62] dark:text-[#9F958A]">
              依發佈時間排序的近期經卷與專題影音
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {recentVideos.map((v) => (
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
      </section>

      {/* Topics Strip */}
      {topics.length > 0 && (
        <section>
          <div className="mb-4 flex items-end justify-between">
            <div>
              <h2 className="font-serif-tc text-xl font-bold text-[#2D2926] dark:text-[#F2ECE4]">
                專題、概論與見證
              </h2>
              <p className="mt-1 text-xs text-[#746B62] dark:text-[#9F958A]">
                除逐章讀經外，適合建立整全聖經觀的專題系列
              </p>
            </div>
            <button
              onClick={() => navigate({ view: 'topics' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#8E5E36] hover:underline dark:text-[#DFB386] cursor-pointer"
            >
              瀏覽全部專題
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {topics.map((t) => (
              <button
                key={t.id}
                onClick={() => navigate({ view: 'topics', topicId: t.id })}
                className="flex items-center justify-between rounded-2xl border border-[#EAE2D6] bg-white p-4 text-left transition-all hover:border-[#C9A785] dark:border-[#342F2A] dark:bg-[#24211E] cursor-pointer"
              >
                <div>
                  <div className="font-serif-tc font-semibold text-[#2D2926] dark:text-[#F2ECE4]">
                    {t.name}
                  </div>
                  <div className="mt-0.5 text-xs text-[#746B62] dark:text-[#9F958A]">
                    共 {t.count} 部影音
                  </div>
                </div>
                <CheckCircle2 className="h-5 w-5 text-[#C9A785] opacity-70" />
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
