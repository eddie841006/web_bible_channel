import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Headphones,
  Layers,
  ListVideo,
  Music,
  Play,
  Radio,
  User,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { useVideoDetail } from '../hooks/useVideoDetail';
import { formatChapterLabel, formatDate, getBookById } from '../lib/bible';
import type { ChannelInfo, ParsedResource, RouteState, VideoItem } from '../types';

interface WatchViewProps {
  videoId: string;
  videos: VideoItem[];
  channels: ChannelInfo[];
  hasDetailShards?: boolean;
  isWatched: (id: string) => boolean;
  markWatched: (id: string) => void;
  toggleWatched: (id: string) => void;
  navigate: (r: RouteState) => void;
}

type ActivePlayerState =
  | {
      type: 'video';
      youtubeId: string;
      title: string;
      speaker: string;
      meta: string;
      note: string;
      startSeconds: number | null;
      url: string;
    }
  | {
      type: 'playlist';
      playlistId: string;
      title: string;
      speaker: string;
      meta: string;
      url: string;
    };

export function WatchView({
  videoId,
  videos,
  channels,
  hasDetailShards,
  isWatched,
  markWatched,
  toggleWatched,
  navigate,
}: WatchViewProps) {
  const video = videos.find((v) => v.videoId === videoId);
  const channelMap = new Map(channels.map((c) => [c.id, c]));
  const { detail, loading: detailLoading } = useVideoDetail(video, hasDetailShards);

  // 同頁切換播放器狀態（預設為本頁主影片，點擊右側系列清單即可在同頁切換）
  const [activePlayer, setActivePlayer] = useState<ActivePlayerState | null>(null);
  const [activeMp3Url, setActiveMp3Url] = useState<string | null>(null);
  const [showRawDesc, setShowRawDesc] = useState(false);

  // 切換不同影片頁面時重置狀態
  useEffect(() => {
    if (!video) return;
    setActivePlayer({
      type: 'video',
      youtubeId: video.videoId,
      title: video.title,
      speaker: '',
      meta: '',
      note: '',
      startSeconds: null,
      url: `https://www.youtube.com/watch?v=${video.videoId}`,
    });
    setActiveMp3Url(null);
    setShowRawDesc(false);
    markWatched(video.videoId);
  }, [video, markWatched]);

  // 整理本頁所有系列與相關 YouTube 影片佇列
  const { youtubeQueue, playlistItems, audioItems, articleItems, hymnItems } = useMemo(() => {
    const resources = detail?.resources || [];

    const ytList: ParsedResource[] = resources.filter((r) => r.kind === 'youtube');
    const playlists: ParsedResource[] = resources.filter((r) => r.kind === 'youtube-playlist');
    const audios: ParsedResource[] = resources.filter(
      (r) => r.kind === 'mp3' || r.kind === 'elibrary'
    );
    const articles: ParsedResource[] = resources.filter(
      (r) => r.kind === 'article' || r.kind === 'link'
    );
    const hymns: ParsedResource[] = resources.filter((r) => r.kind === 'hymn');

    // 確保主影片本身也出現在清單中（若簡介沒貼回自己的網址，自動補在第一筆）
    const queue: ParsedResource[] = [...ytList];
    if (video && !video.videoId.startsWith('SAMPLE_')) {
      const hasMain = queue.some((item) => item.youtubeId === video.videoId);
      if (!hasMain) {
        queue.unshift({
          section: 'sermon',
          sectionLabel: '講道',
          kind: 'youtube',
          title: video.title,
          speaker: '',
          meta: '主影片',
          note: '',
          startSeconds: null,
          url: `https://www.youtube.com/watch?v=${video.videoId}`,
          youtubeId: video.videoId,
          playlistId: null,
          isCurrent: true,
        });
      }
    }

    return {
      youtubeQueue: queue,
      playlistItems: playlists,
      audioItems: audios,
      articleItems: articles,
      hymnItems: hymns,
    };
  }, [detail, video]);

  // 當詳情載入後，若目前播的就是主影片，補上簡介裡解析出的講員/備註資訊
  useEffect(() => {
    if (!video || !activePlayer || activePlayer.type !== 'video') return;
    if (activePlayer.youtubeId === video.videoId && !activePlayer.speaker) {
      const matched = youtubeQueue.find((q) => q.youtubeId === video.videoId);
      if (matched && (matched.speaker || matched.meta || matched.note)) {
        setActivePlayer((prev) =>
          prev && prev.type === 'video' && prev.youtubeId === video.videoId
            ? {
                ...prev,
                title: matched.title || prev.title,
                speaker: matched.speaker,
                meta: matched.meta,
                note: matched.note,
                startSeconds: matched.startSeconds,
              }
            : prev
        );
      }
    }
  }, [youtubeQueue, video, activePlayer]);

  if (!video) {
    return (
      <div className="rounded-2xl border border-[#EAE2D6] bg-white p-10 text-center dark:border-[#342F2A] dark:bg-[#24211E]">
        <p className="text-sm text-[#746B62]">找不到此部影音。</p>
        <button
          onClick={() => navigate({ view: 'home' })}
          className="mt-4 rounded-xl bg-[#B07D52] px-4 py-2 text-xs font-medium text-white cursor-pointer"
        >
          返回首頁
        </button>
      </div>
    );
  }

  const book = getBookById(video.bookId);
  const channel = channelMap.get(video.channelId);
  const isSample = video.videoId.startsWith('SAMPLE_');

  const currentYtId =
    activePlayer?.type === 'video' ? activePlayer.youtubeId : video.videoId;
  const watched = isWatched(currentYtId);

  const hasSidebar = youtubeQueue.length > 1 || playlistItems.length > 0;
  const activeQueueIndex =
    activePlayer?.type === 'video'
      ? youtubeQueue.findIndex((q) => q.youtubeId === activePlayer.youtubeId)
      : -1;

  const watchedInQueueCount = youtubeQueue.filter(
    (q) => q.youtubeId && isWatched(q.youtubeId)
  ).length;

  const selectQueueVideo = (item: ParsedResource) => {
    if (!item.youtubeId) return;
    setActivePlayer({
      type: 'video',
      youtubeId: item.youtubeId,
      title: item.title,
      speaker: item.speaker,
      meta: item.meta,
      note: item.note,
      startSeconds: item.startSeconds,
      url: item.url,
    });
    markWatched(item.youtubeId);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const selectPlaylist = (item: ParsedResource) => {
    if (!item.playlistId) return;
    setActivePlayer({
      type: 'playlist',
      playlistId: item.playlistId,
      title: item.title,
      speaker: item.speaker,
      meta: item.meta,
      url: item.url,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // 計算同書卷的上一章與下一章
  let prevBookVideo: VideoItem | null = null;
  let nextBookVideo: VideoItem | null = null;

  if (book) {
    const sameBookOrdered = videos
      .filter((v) => v.bookId === book.id && v.channelId === video.channelId)
      .sort((a, b) => {
        if (a.isIntro && !b.isIntro) return -1;
        if (!a.isIntro && b.isIntro) return 1;
        return (a.chapter || 0) - (b.chapter || 0);
      });

    const idx = sameBookOrdered.findIndex((v) => v.videoId === video.videoId);
    if (idx > 0) prevBookVideo = sameBookOrdered[idx - 1];
    if (idx !== -1 && idx < sameBookOrdered.length - 1)
      nextBookVideo = sameBookOrdered[idx + 1];
  }

  // 同章節其他頻道影片（為多頻道擴充準備）
  const sameChapterOtherChannels =
    book && video.chapter
      ? videos.filter(
          (v) =>
            v.videoId !== video.videoId &&
            v.bookId === book.id &&
            v.chapter === video.chapter
        )
      : [];

  // 組合內嵌播放器 URL
  const embedSrc = (() => {
    if (!activePlayer) return '';
    if (activePlayer.type === 'playlist') {
      return `https://www.youtube-nocookie.com/embed/videoseries?list=${encodeURIComponent(
        activePlayer.playlistId
      )}&rel=0`;
    }
    const params = new URLSearchParams({ rel: '0' });
    if (activePlayer.startSeconds && activePlayer.startSeconds > 0) {
      params.set('start', String(activePlayer.startSeconds));
    }
    return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
      activePlayer.youtubeId
    )}?${params.toString()}`;
  })();

  const hasExtraResources =
    audioItems.length > 0 || articleItems.length > 0 || hymnItems.length > 0;

  return (
    <div className={hasSidebar ? 'space-y-6' : 'mx-auto max-w-4xl space-y-6'}>
      {/* Top Breadcrumb */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          onClick={() =>
            book
              ? navigate({
                  view: 'book',
                  bookId: book.id,
                  highlightChapter: video.chapter || undefined,
                })
              : navigate({ view: 'topics', topicId: video.topicId || undefined })
          }
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#746B62] hover:text-[#8E5E36] dark:text-[#A3988C] dark:hover:text-[#DFB386] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {book ? `返回《${book.name}》` : '返回專題列表'}
        </button>

        {!isSample && activePlayer && (
          <a
            href={activePlayer.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-xs text-[#746B62] hover:text-[#8E5E36] dark:text-[#A3988C]"
          >
            在 YouTube 開啟目前{activePlayer.type === 'playlist' ? '播放清單' : '影片'}
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {/* Main Content Grid (2-column when series/related videos exist) */}
      <div className={hasSidebar ? 'grid grid-cols-1 gap-6 lg:grid-cols-12' : 'space-y-6'}>
        {/* Left: Player + Now Playing Info + Scripture + Extra Resources */}
        <div className={hasSidebar ? 'space-y-5 lg:col-span-8' : 'space-y-5'}>
          {/* Video Player */}
          <div className="overflow-hidden rounded-3xl border border-[#EAE2D6] bg-black shadow-sm dark:border-[#342F2A]">
            <div className="relative aspect-video w-full">
              {isSample ? (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#2B241E] via-[#211C18] to-[#171412] p-6 text-center text-[#F2ECE4]">
                  <span className="rounded-full bg-[#B07D52]/25 px-3 py-1 text-xs text-[#DFB386]">
                    範例預覽模式
                  </span>
                  <h2 className="font-serif-tc mt-3 text-xl font-bold sm:text-2xl">
                    {video.title}
                  </h2>
                  <p className="mt-2 max-w-md text-xs leading-relaxed text-[#B5AAA0] sm:text-sm">
                    設定 YouTube Data API Key 並執行同步後，這裡將直接嵌入真實的 YouTube 播放器與系列清單。
                  </p>
                </div>
              ) : (
                <iframe
                  key={embedSrc}
                  className="h-full w-full"
                  src={embedSrc}
                  title={activePlayer?.title || video.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              )}
            </div>
          </div>

          {/* Series Quick Switcher Bar (when watching inside a multi-video page) */}
          {youtubeQueue.length > 1 && activePlayer?.type === 'video' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5DACB] bg-[#F7F1E8] px-4 py-2.5 text-xs dark:border-[#3A322B] dark:bg-[#25211D]">
              <div className="flex items-center gap-2 text-[#6E543B] dark:text-[#DFB386]">
                <Layers className="h-4 w-4 shrink-0" />
                <span className="font-medium">
                  本頁共 {youtubeQueue.length} 部系列／相關影音
                  {activeQueueIndex >= 0 && ` · 目前第 ${activeQueueIndex + 1} 部`}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  disabled={activeQueueIndex <= 0}
                  onClick={() =>
                    activeQueueIndex > 0 && selectQueueVideo(youtubeQueue[activeQueueIndex - 1])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DDD0BF] bg-white px-2.5 py-1 font-medium text-[#4A433C] transition-colors hover:border-[#B07D52] disabled:opacity-40 dark:border-[#3D352E] dark:bg-[#2D2824] dark:text-[#E5DDD4] cursor-pointer disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  上一集
                </button>
                <button
                  disabled={activeQueueIndex === -1 || activeQueueIndex >= youtubeQueue.length - 1}
                  onClick={() =>
                    activeQueueIndex >= 0 &&
                    activeQueueIndex < youtubeQueue.length - 1 &&
                    selectQueueVideo(youtubeQueue[activeQueueIndex + 1])
                  }
                  className="inline-flex items-center gap-1 rounded-lg border border-[#DDD0BF] bg-white px-2.5 py-1 font-medium text-[#4A433C] transition-colors hover:border-[#B07D52] disabled:opacity-40 dark:border-[#3D352E] dark:bg-[#2D2824] dark:text-[#E5DDD4] cursor-pointer disabled:cursor-not-allowed"
                >
                  下一集
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Title & Metadata Card */}
          <div className="rounded-2xl border border-[#EAE2D6] bg-white p-5 sm:p-6 dark:border-[#342F2A] dark:bg-[#24211E]">
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-md bg-[#F4E9DD] px-2.5 py-0.5 text-xs font-medium text-[#8E5E36] dark:bg-[#352B23] dark:text-[#DFB386]">
                    {formatChapterLabel(book, video)}
                  </span>
                  {activePlayer?.type === 'playlist' && (
                    <span className="inline-flex items-center gap-1 rounded-md bg-[#EBF2ED] px-2 py-0.5 text-xs font-medium text-[#4B6B55] dark:bg-[#243429] dark:text-[#92C2A2]">
                      <ListVideo className="h-3 w-3" />
                      系列播放清單模式
                    </span>
                  )}
                  {channel && (
                    <span className="inline-flex items-center gap-1 text-xs text-[#746B62] dark:text-[#A3988C]">
                      <Radio className="h-3.5 w-3.5" />
                      {channel.name}
                    </span>
                  )}
                  {video.publishedAt && (
                    <span className="text-xs text-[#9A9086]">· {formatDate(video.publishedAt)}</span>
                  )}
                </div>

                <h1 className="font-serif-tc mt-2.5 text-xl font-bold text-[#2D2926] sm:text-2xl dark:text-[#F2ECE4]">
                  {activePlayer?.title || video.title}
                </h1>

                {activePlayer && (activePlayer.speaker || activePlayer.meta || ('note' in activePlayer && activePlayer.note)) && (
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-[#746B62] dark:text-[#A3988C]">
                    {activePlayer.speaker && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#F5F0E9] px-2.5 py-0.5 text-[#5C534A] dark:bg-[#2E2925] dark:text-[#D1C7BC]">
                        <User className="h-3 w-3" />
                        {activePlayer.speaker}
                      </span>
                    )}
                    {activePlayer.meta && (
                      <span className="rounded-full bg-[#F5F0E9] px-2.5 py-0.5 text-[#5C534A] dark:bg-[#2E2925] dark:text-[#D1C7BC]">
                        {activePlayer.meta}
                      </span>
                    )}
                    {'note' in activePlayer && activePlayer.note && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#FDF3E7] px-2.5 py-0.5 text-[#9C6635] dark:bg-[#382C21] dark:text-[#E5B887]">
                        <Clock className="h-3 w-3" />
                        {activePlayer.note}
                      </span>
                    )}
                  </div>
                )}

                {activePlayer &&
                  activePlayer.type === 'video' &&
                  activePlayer.youtubeId !== video.videoId && (
                    <p className="mt-2 text-xs text-[#8E847A]">
                      來源單元：{video.title}
                    </p>
                  )}
              </div>

              {activePlayer?.type !== 'playlist' && (
                <button
                  onClick={() => toggleWatched(currentYtId)}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium transition-colors cursor-pointer ${
                    watched
                      ? 'bg-[#5A7A64] text-white hover:bg-[#496552]'
                      : 'border border-[#DDD3C5] bg-[#FAF7F2] text-[#5B524A] hover:border-[#5A7A64] hover:text-[#5A7A64] dark:border-[#3A342E] dark:bg-[#2D2824] dark:text-[#D1C7BC]'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  {watched ? '已標記為已靈修' : '標記為已靈修'}
                </button>
              )}
            </div>
          </div>

          {/* Scripture Excerpt (if present in description) */}
          {detail?.scripture && (
            <section className="rounded-2xl border border-[#E5DACB] bg-[#FBF7F0] p-5 dark:border-[#38312A] dark:bg-[#221F1C]">
              <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold tracking-wider text-[#8E5E36] dark:text-[#DFB386]">
                <BookOpen className="h-3.5 w-3.5" />
                相關經文
              </div>
              <p className="font-serif-tc whitespace-pre-line text-sm leading-loose text-[#3B342E] dark:text-[#E8E0D6]">
                {detail.scripture}
              </p>
            </section>
          )}

          {/* Extra Structured Resources: Audio Sermons / Articles / Hymns */}
          {hasExtraResources && (
            <section className="space-y-4 rounded-2xl border border-[#EAE2D6] bg-white p-5 sm:p-6 dark:border-[#342F2A] dark:bg-[#24211E]">
              <h2 className="font-serif-tc text-base font-bold text-[#2D2926] dark:text-[#F2ECE4]">
                本單元延伸閱讀與音檔資源
              </h2>

              {/* Audio / eLibrary Sermons */}
              {audioItems.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#8E5E36] dark:text-[#DFB386]">
                    <Headphones className="h-3.5 w-3.5" />
                    其他講道音檔與圖書館錄音（{audioItems.length}）
                  </div>
                  <div className="divide-y divide-[#F3ECE2] rounded-xl border border-[#F0E7DB] bg-[#FCF9F4] dark:divide-[#302B26] dark:border-[#332E29] dark:bg-[#1F1C19]">
                    {audioItems.map((item, idx) => (
                      <div key={`${item.url}-${idx}`} className="p-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-[#2D2926] dark:text-[#F2ECE4]">
                              {item.title}
                            </div>
                            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[11px] text-[#7E746B] dark:text-[#9A9086]">
                              {item.speaker && <span>{item.speaker}</span>}
                              {item.meta && <span>· {item.meta}</span>}
                              {item.note && (
                                <span className="text-[#9C6635] dark:text-[#DFB386]">
                                  · {item.note}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.kind === 'mp3' && (
                              <button
                                onClick={() =>
                                  setActiveMp3Url((cur) => (cur === item.url ? null : item.url))
                                }
                                className="inline-flex items-center gap-1 rounded-lg bg-[#B07D52] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#96663F] cursor-pointer"
                              >
                                <Play className="h-3 w-3 fill-current" />
                                {activeMp3Url === item.url ? '收合播放' : '直接試聽'}
                              </button>
                            )}
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 rounded-lg border border-[#E0D5C5] bg-white px-2.5 py-1 text-[11px] font-medium text-[#5C534A] hover:border-[#B07D52] hover:text-[#8E5E36] dark:border-[#3C352E] dark:bg-[#282420] dark:text-[#D1C7BC]"
                            >
                              開啟
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          </div>
                        </div>

                        {item.kind === 'mp3' && activeMp3Url === item.url && (
                          <audio
                            controls
                            autoPlay
                            src={item.url}
                            className="mt-2.5 h-9 w-full"
                          />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Articles & Books */}
              {articleItems.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#5A7A64] dark:text-[#8EC09F]">
                    <FileText className="h-3.5 w-3.5" />
                    相關文章與書籍（{articleItems.length}）
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {articleItems.map((item, idx) => (
                      <a
                        key={`${item.url}-${idx}`}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="group flex items-center justify-between gap-2 rounded-xl border border-[#EFE7DC] bg-[#FCF9F4] px-3.5 py-2.5 transition-colors hover:border-[#B07D52] dark:border-[#332E29] dark:bg-[#1F1C19] dark:hover:border-[#7B5B3E]"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[#2D2926] group-hover:text-[#8E5E36] dark:text-[#F2ECE4] dark:group-hover:text-[#DFB386]">
                            {item.title}
                          </div>
                          {(item.speaker || item.meta) && (
                            <div className="truncate text-[11px] text-[#8E847A]">
                              {[item.speaker, item.meta].filter(Boolean).join(' · ')}
                            </div>
                          )}
                        </div>
                        <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[#9A9086] group-hover:text-[#8E5E36]" />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              {/* Hymns */}
              {hymnItems.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-[#7A6388] dark:text-[#C5AFD4]">
                    <Music className="h-3.5 w-3.5" />
                    相關贊美詩（{hymnItems.length}）
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {hymnItems.map((item, idx) => (
                      <a
                        key={`${item.url}-${idx}`}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-xl border border-[#EAE2D6] bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#4A433C] hover:border-[#B07D52] dark:border-[#3A342E] dark:bg-[#292521] dark:text-[#E5DDD4]"
                      >
                        <Music className="h-3 w-3 text-[#B07D52]" />
                        {item.title}
                        <ExternalLink className="h-3 w-3 opacity-60" />
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Collapsible Original Description */}
          {(detail?.description || video.description) && (
            <div className="rounded-2xl border border-[#EAE2D6] bg-white/70 dark:border-[#342F2A] dark:bg-[#24211E]/70">
              <button
                onClick={() => setShowRawDesc((v) => !v)}
                className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-medium text-[#746B62] hover:text-[#2D2926] dark:text-[#A3988C] dark:hover:text-[#F2ECE4] cursor-pointer"
              >
                <span>查看原始 YouTube 影片簡介文字</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${showRawDesc ? 'rotate-180' : ''}`}
                />
              </button>
              {showRawDesc && (
                <div className="whitespace-pre-wrap break-all border-t border-[#F1EAE0] px-5 py-4 text-xs leading-relaxed text-[#6E655C] dark:border-[#302B26] dark:text-[#A3988C]">
                  {detail?.description || video.description}
                </div>
              )}
            </div>
          )}

          {/* Prev / Next Chapter Navigation */}
          {(prevBookVideo || nextBookVideo) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {prevBookVideo ? (
                <button
                  onClick={() => navigate({ view: 'watch', videoId: prevBookVideo!.videoId })}
                  className="flex items-center gap-3 rounded-2xl border border-[#EAE2D6] bg-white p-4 text-left transition-colors hover:border-[#B07D52] dark:border-[#342F2A] dark:bg-[#24211E] cursor-pointer"
                >
                  <ChevronLeft className="h-5 w-5 shrink-0 text-[#8E5E36] dark:text-[#DFB386]" />
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#8E847A]">上一章節</div>
                    <div className="truncate text-sm font-medium text-[#2D2926] dark:text-[#F2ECE4]">
                      {prevBookVideo.title}
                    </div>
                  </div>
                </button>
              ) : (
                <div />
              )}

              {nextBookVideo && (
                <button
                  onClick={() => navigate({ view: 'watch', videoId: nextBookVideo!.videoId })}
                  className="flex items-center justify-end gap-3 rounded-2xl border border-[#EAE2D6] bg-white p-4 text-right transition-colors hover:border-[#B07D52] dark:border-[#342F2A] dark:bg-[#24211E] cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] text-[#8E847A]">下一章節</div>
                    <div className="truncate text-sm font-medium text-[#2D2926] dark:text-[#F2ECE4]">
                      {nextBookVideo.title}
                    </div>
                  </div>
                  <ChevronRight className="h-5 w-5 shrink-0 text-[#8E5E36] dark:text-[#DFB386]" />
                </button>
              )}
            </div>
          )}

          {/* Cross-channel Comparison */}
          {sameChapterOtherChannels.length > 0 && (
            <section className="rounded-2xl border border-[#EAE2D6] bg-white p-5 dark:border-[#342F2A] dark:bg-[#24211E]">
              <div className="mb-3 flex items-center gap-2">
                <BookOpen className="h-4 w-4 text-[#B07D52]" />
                <h2 className="font-serif-tc text-base font-bold text-[#2D2926] dark:text-[#F2ECE4]">
                  同章節其他收錄影片
                </h2>
              </div>
              <div className="space-y-2">
                {sameChapterOtherChannels.map((other) => (
                  <button
                    key={other.videoId}
                    onClick={() => navigate({ view: 'watch', videoId: other.videoId })}
                    className="flex w-full items-center justify-between rounded-xl bg-[#FAF7F2] px-4 py-3 text-left text-sm transition-colors hover:bg-[#F2E7D9] dark:bg-[#2C2723] dark:hover:bg-[#38302A] cursor-pointer"
                  >
                    <span className="font-medium text-[#2D2926] dark:text-[#F2ECE4]">
                      {other.title}
                    </span>
                    <span className="text-xs text-[#8E5E36] dark:text-[#DFB386]">
                      {channelMap.get(other.channelId)?.name}
                    </span>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right Sidebar: Series & Related YouTube Videos Queue */}
        {hasSidebar && (
          <aside className="lg:col-span-4">
            <div className="sticky top-20 space-y-4">
              <div className="overflow-hidden rounded-2xl border border-[#EAE2D6] bg-white shadow-xs dark:border-[#342F2A] dark:bg-[#24211E]">
                {/* Queue Header */}
                <div className="border-b border-[#EFE7DC] bg-[#FBF7F0] px-4 py-3.5 dark:border-[#332E29] dark:bg-[#292420]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers className="h-4 w-4 text-[#B07D52]" />
                      <h2 className="font-serif-tc text-sm font-bold text-[#2D2926] dark:text-[#F2ECE4]">
                        本頁系列與相關講道
                      </h2>
                    </div>
                    <span className="rounded-full bg-[#EFE4D5] px-2 py-0.5 text-[11px] font-medium text-[#8E5E36] dark:bg-[#3A2F26] dark:text-[#DFB386]">
                      已靈修 {watchedInQueueCount}/{youtubeQueue.length}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[#7E746B] dark:text-[#9A9086]">
                    點選下方任何一集，直接於同頁切換播放
                  </p>
                </div>

                {/* Video Queue List */}
                <div className="max-h-[65vh] divide-y divide-[#F3ECE2] overflow-y-auto dark:divide-[#302B26]">
                  {detailLoading && (
                    <div className="p-4 text-center text-xs text-[#8E847A]">
                      正在載入完整系列清單…
                    </div>
                  )}

                  {youtubeQueue.map((item, idx) => {
                    const isActive =
                      activePlayer?.type === 'video' &&
                      activePlayer.youtubeId === item.youtubeId;
                    const itemWatched = Boolean(item.youtubeId && isWatched(item.youtubeId));

                    return (
                      <button
                        key={`${item.youtubeId}-${idx}`}
                        onClick={() => selectQueueVideo(item)}
                        className={`group flex w-full items-start gap-3 p-3 text-left transition-colors cursor-pointer ${
                          isActive
                            ? 'bg-[#F5EADF] dark:bg-[#342B23]'
                            : 'hover:bg-[#FAF6F0] dark:hover:bg-[#2B2622]'
                        }`}
                      >
                        {/* Thumbnail */}
                        <div className="relative h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-[#EAE2D6] dark:bg-[#332E29]">
                          {item.youtubeId && (
                            <img
                              src={`https://i.ytimg.com/vi/${item.youtubeId}/mqdefault.jpg`}
                              alt={item.title}
                              loading="lazy"
                              className="h-full w-full object-cover"
                            />
                          )}
                          <span
                            className={`absolute left-1 top-1 flex h-4 min-w-4 items-center justify-center rounded px-1 text-[10px] font-bold ${
                              isActive
                                ? 'bg-[#B07D52] text-white'
                                : 'bg-black/65 text-white'
                            }`}
                          >
                            {isActive ? '▶' : idx + 1}
                          </span>
                          {itemWatched && (
                            <span className="absolute bottom-1 right-1 rounded-full bg-[#5A7A64] p-0.5 text-white">
                              <CheckCircle2 className="h-2.5 w-2.5" />
                            </span>
                          )}
                        </div>

                        {/* Text */}
                        <div className="min-w-0 flex-1">
                          <div
                            className={`line-clamp-2 text-xs font-semibold leading-snug ${
                              isActive
                                ? 'text-[#8E5E36] dark:text-[#E5B887]'
                                : 'text-[#2D2926] group-hover:text-[#8E5E36] dark:text-[#F2ECE4] dark:group-hover:text-[#DFB386]'
                            }`}
                          >
                            {item.title}
                          </div>

                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[11px] text-[#7E746B] dark:text-[#9A9086]">
                            {item.speaker && (
                              <span className="rounded bg-[#EFE8DE] px-1.5 py-0.2 dark:bg-[#352F29]">
                                {item.speaker}
                              </span>
                            )}
                            {item.meta && <span className="truncate">{item.meta}</span>}
                          </div>

                          {item.note && (
                            <div className="mt-1 flex items-center gap-1 text-[10px] text-[#9C6635] dark:text-[#DFB386]">
                              <Clock className="h-2.5 w-2.5 shrink-0" />
                              <span className="truncate">{item.note}</span>
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* YouTube Series Playlists (if any in description) */}
                {playlistItems.length > 0 && (
                  <div className="border-t border-[#EAE2D6] bg-[#FCF9F4] p-3.5 dark:border-[#342F2A] dark:bg-[#201D1A]">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-[#8E5E36] dark:text-[#DFB386]">
                      <ListVideo className="h-3.5 w-3.5" />
                      完整系列播放清單（{playlistItems.length}）
                    </div>
                    <div className="space-y-2">
                      {playlistItems.map((pl, idx) => {
                        const isPlActive =
                          activePlayer?.type === 'playlist' &&
                          activePlayer.playlistId === pl.playlistId;
                        return (
                          <div
                            key={`${pl.playlistId}-${idx}`}
                            className={`flex items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors ${
                              isPlActive
                                ? 'border-[#B07D52] bg-[#F5EADF] dark:bg-[#342B23]'
                                : 'border-[#EAE2D6] bg-white hover:border-[#C9A785] dark:border-[#342F2A] dark:bg-[#26221F]'
                            }`}
                          >
                            <button
                              onClick={() => selectPlaylist(pl)}
                              className="min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <div className="line-clamp-2 text-xs font-semibold text-[#2D2926] dark:text-[#F2ECE4]">
                                {pl.title}
                              </div>
                              {(pl.speaker || pl.meta) && (
                                <div className="mt-0.5 text-[11px] text-[#7E746B] dark:text-[#9A9086]">
                                  {[pl.speaker, pl.meta].filter(Boolean).join(' · ')}
                                </div>
                              )}
                            </button>
                            <div className="flex shrink-0 items-center gap-1">
                              <button
                                onClick={() => selectPlaylist(pl)}
                                title="於本頁播放清單"
                                className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#B07D52] text-white hover:bg-[#96663F] cursor-pointer"
                              >
                                <Play className="ml-0.5 h-3.5 w-3.5 fill-current" />
                              </button>
                              <a
                                href={pl.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                title="在 YouTube 開啟播放清單"
                                className="flex h-7 w-7 items-center justify-center rounded-lg border border-[#E0D5C5] text-[#6E655C] hover:border-[#B07D52] dark:border-[#3C352E] dark:text-[#B5AAA0]"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                              </a>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>
    </div>
  );
}
