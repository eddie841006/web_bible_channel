import { ArrowLeft, BookOpen, CheckCircle2, Layers, Play, Sparkles } from 'lucide-react';
import { categoryMap, formatDate, getBookById } from '../lib/bible';
import type { ChannelInfo, RouteState, VideoItem } from '../types';

interface BookDetailViewProps {
  bookId: string;
  highlightChapter?: number;
  videos: VideoItem[];
  channels: ChannelInfo[];
  watchedIds: string[];
  navigate: (r: RouteState) => void;
}

export function BookDetailView({
  bookId,
  highlightChapter,
  videos,
  channels,
  watchedIds,
  navigate,
}: BookDetailViewProps) {
  const book = getBookById(bookId);
  const channelMap = new Map(channels.map((c) => [c.id, c]));

  if (!book) {
    return (
      <div className="rounded-2xl border border-[#EAE2D6] bg-white p-10 text-center dark:border-[#342F2A] dark:bg-[#24211E]">
        <p className="text-sm text-[#746B62]">找不到對應的聖經書卷。</p>
        <button
          onClick={() => navigate({ view: 'bible' })}
          className="mt-4 rounded-xl bg-[#B07D52] px-4 py-2 text-xs font-medium text-white cursor-pointer"
        >
          返回聖經 66 卷
        </button>
      </div>
    );
  }

  const category = categoryMap.get(book.category);
  const unit = book.unit || '章';

  const bookVideos = videos.filter((v) => v.bookId === book.id);
  const introVideos = bookVideos.filter((v) => v.isIntro);

  // 按章節分組（支援多頻道同一章並列顯示！）
  const videosByChapter = new Map<number, VideoItem[]>();
  for (const v of bookVideos) {
    if (!v.chapter) continue;
    const end = v.chapterEnd || v.chapter;
    for (let ch = v.chapter; ch <= end; ch++) {
      if (!videosByChapter.has(ch)) videosByChapter.set(ch, []);
      videosByChapter.get(ch)!.push(v);
    }
  }

  const availableChapters = Array.from(videosByChapter.keys()).sort((a, b) => a - b);
  const allChapters = Array.from({ length: book.chapters }, (_, i) => i + 1);

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <button
        onClick={() => navigate({ view: 'bible' })}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#746B62] transition-colors hover:text-[#8E5E36] dark:text-[#A3988C] dark:hover:text-[#DFB386] cursor-pointer"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        返回聖經 66 卷
      </button>

      {/* Book Header */}
      <section className="morning-hero-bg rounded-3xl border border-[#EAE2D6] p-6 sm:p-8 dark:border-[#342F2A]">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-full bg-[#F2E7D9] px-3 py-0.5 text-xs font-medium text-[#8E5E36] dark:bg-[#352B23] dark:text-[#DFB386]">
            {book.testament === 'OT' ? '舊約聖經' : '新約聖經'} · {category?.name}
          </span>
          <span className="text-xs text-[#746B62] dark:text-[#A3988C]">
            已收錄 {availableChapters.length} / {book.chapters} {unit}
          </span>
        </div>

        <h1 className="font-serif-tc mt-3 text-3xl font-bold text-[#2D2926] dark:text-[#F2ECE4]">
          {book.name}
          <span className="ml-3 font-sans text-base font-normal text-[#8E847A] dark:text-[#9A9086]">
            {book.en}
          </span>
        </h1>

        {/* Progress Bar */}
        <div className="mt-4 max-w-md">
          <div className="h-2 w-full overflow-hidden rounded-full bg-[#E9DFD2] dark:bg-[#342F2A]">
            <div
              className="h-full rounded-full bg-[#B07D52] transition-all"
              style={{
                width: `${Math.round((availableChapters.length / book.chapters) * 100)}%`,
              }}
            />
          </div>
        </div>
      </section>

      {/* Book Intro Spotlight */}
      {introVideos.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-[#B07D52]" />
            <h2 className="font-serif-tc text-lg font-bold text-[#2D2926] dark:text-[#F2ECE4]">
              書卷導論與背景
            </h2>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {introVideos.map((v) => {
              const watched = watchedIds.includes(v.videoId);
              const ch = channelMap.get(v.channelId);
              return (
                <button
                  key={v.videoId}
                  onClick={() => navigate({ view: 'watch', videoId: v.videoId })}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-[#E2D3C0] bg-[#FBF6EF] p-4 text-left transition-all hover:border-[#B07D52] dark:border-[#41362C] dark:bg-[#27221E] cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#8E5E36] dark:text-[#DFB386]">
                      <span>{ch?.name}</span>
                      {v.duration && <span>· {v.duration}</span>}
                      {(v.ytCount || 0) > 1 && (
                        <span className="inline-flex items-center gap-0.5 rounded-md bg-[#EFE2D2] px-1.5 py-0.5 text-[10px] font-medium text-[#7A4E29] dark:bg-[#3E3228] dark:text-[#E7BF94]">
                          <Layers className="h-3 w-3" />
                          含 {v.ytCount} 部影音
                        </span>
                      )}
                      {watched && (
                        <span className="inline-flex items-center gap-0.5 text-[#5A7A64] dark:text-[#84AE92]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          已靈修
                        </span>
                      )}
                    </div>
                    <div className="font-serif-tc mt-1 truncate text-base font-semibold text-[#2D2926] dark:text-[#F2ECE4]">
                      {v.title}
                    </div>
                    {v.description && (
                      <p className="mt-1 line-clamp-1 text-xs text-[#746B62] dark:text-[#9F958A]">
                        {v.description}
                      </p>
                    )}
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#B07D52] text-white">
                    <Play className="ml-0.5 h-4 w-4 fill-current" />
                  </div>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* Chapter Matrix */}
      <section className="rounded-2xl border border-[#EAE2D6] bg-white p-5 sm:p-6 dark:border-[#342F2A] dark:bg-[#24211E]">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-serif-tc text-lg font-bold text-[#2D2926] dark:text-[#F2ECE4]">
            章節快速導覽
          </h2>
          <div className="flex items-center gap-4 text-[11px] text-[#746B62] dark:text-[#9F958A]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#B07D52]" /> 已有影音
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#5A7A64]" /> 已靈修
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#EFE9E0] dark:bg-[#332E29]" /> 待收錄
            </span>
          </div>
        </div>

        <div className="grid grid-cols-6 gap-2 sm:grid-cols-10 md:grid-cols-12">
          {allChapters.map((chNum) => {
            const chVideos = videosByChapter.get(chNum) || [];
            const hasVideo = chVideos.length > 0;
            const isWatchedCh = chVideos.some((v) => watchedIds.includes(v.videoId));
            const isHighlighted = highlightChapter === chNum;

            return (
              <button
                key={chNum}
                disabled={!hasVideo}
                onClick={() => {
                  if (chVideos.length === 1) {
                    navigate({ view: 'watch', videoId: chVideos[0].videoId });
                  } else if (chVideos.length > 1) {
                    const el = document.getElementById(`chapter-${chNum}`);
                    el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  }
                }}
                className={`relative flex h-10 items-center justify-center rounded-xl text-sm font-medium transition-all ${
                  isWatchedCh
                    ? 'bg-[#5A7A64] text-white hover:bg-[#496552] cursor-pointer'
                    : hasVideo
                      ? 'bg-[#F4E9DD] text-[#8E5E36] hover:bg-[#B07D52] hover:text-white dark:bg-[#382E25] dark:text-[#DFB386] dark:hover:bg-[#B07D52] dark:hover:text-white cursor-pointer'
                      : 'bg-[#F5F1EB] text-[#BEB5AA] dark:bg-[#2B2723] dark:text-[#5B544D] cursor-not-allowed'
                } ${isHighlighted ? 'ring-2 ring-[#B07D52] ring-offset-2 dark:ring-offset-[#24211E]' : ''}`}
              >
                {chNum}
                {chVideos.length > 1 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#2D2926] text-[9px] text-white">
                    {chVideos.length}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* Chapter-by-Chapter List */}
      <section className="space-y-4">
        <h2 className="font-serif-tc text-lg font-bold text-[#2D2926] dark:text-[#F2ECE4]">
          逐章影音清單
        </h2>

        {availableChapters.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD5C7] bg-white/50 py-14 text-center dark:border-[#3A342E] dark:bg-[#24211E]/50">
            <BookOpen className="h-8 w-8 text-[#C7B9A8]" />
            <p className="mt-3 text-sm font-medium text-[#625950] dark:text-[#B5AAA0]">
              目前尚未收錄《{book.name}》的逐章影音
            </p>
            <p className="mt-1 text-xs text-[#9A9086] dark:text-[#837A70]">
              待頻道上架或擴充更多教會頻道後，系統將自動歸檔至此。
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {availableChapters.map((chNum) => {
              const chVideos = videosByChapter.get(chNum) || [];
              return (
                <div
                  key={chNum}
                  id={`chapter-${chNum}`}
                  className="rounded-2xl border border-[#EAE2D6] bg-white p-4 dark:border-[#342F2A] dark:bg-[#24211E]"
                >
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="font-serif-tc text-sm font-bold text-[#8E5E36] dark:text-[#DFB386]">
                      {book.name} 第 {chNum} {unit}
                    </span>
                    {chVideos.length > 1 && (
                      <span className="text-[11px] text-[#746B62] dark:text-[#9F958A]">
                        共 {chVideos.length} 部講解（可跨頻道對照）
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-[#F1EAE0] dark:divide-[#302B26]">
                    {chVideos.map((v) => {
                      const watched = watchedIds.includes(v.videoId);
                      const ch = channelMap.get(v.channelId);
                      return (
                        <div
                          key={v.videoId}
                          onClick={() => navigate({ view: 'watch', videoId: v.videoId })}
                          className="group flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0 cursor-pointer"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-medium text-[#2D2926] group-hover:text-[#8E5E36] dark:text-[#F2ECE4] dark:group-hover:text-[#DFB386]">
                                {v.title}
                              </span>
                              {(v.ytCount || 0) > 1 && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#F4E9DD] px-2 py-0.5 text-[10px] font-medium text-[#8E5E36] dark:bg-[#352B23] dark:text-[#DFB386]">
                                  <Layers className="h-2.5 w-2.5" />
                                  含 {v.ytCount} 部講道
                                </span>
                              )}
                              {watched && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-[#EBF2ED] px-2 py-0.5 text-[10px] font-medium text-[#5A7A64] dark:bg-[#233329] dark:text-[#8EC09F]">
                                  <CheckCircle2 className="h-3 w-3" />
                                  已靈修
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[#8E847A] dark:text-[#8E847A]">
                              <span>{ch?.name}</span>
                              {v.duration && <span>· {v.duration}</span>}
                              {v.publishedAt && <span>· {formatDate(v.publishedAt)}</span>}
                            </div>
                          </div>

                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F4E9DD] text-[#8E5E36] transition-colors group-hover:bg-[#B07D52] group-hover:text-white dark:bg-[#352B23] dark:text-[#DFB386]">
                            <Play className="ml-0.5 h-4 w-4 fill-current" />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
