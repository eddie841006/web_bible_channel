import { CheckCircle2, Clock, Layers, Play } from 'lucide-react';
import { formatChapterLabel, formatDate, getBookById } from '../lib/bible';
import type { ChannelInfo, VideoItem } from '../types';

interface VideoCardProps {
  video: VideoItem;
  channel?: ChannelInfo;
  watched: boolean;
  onOpen: () => void;
  showChannelBadge?: boolean;
}

export function VideoCard({
  video,
  channel,
  watched,
  onOpen,
  showChannelBadge = false,
}: VideoCardProps) {
  const book = getBookById(video.bookId);
  const badgeText = formatChapterLabel(book, video);
  const hasMultipleVideos = (video.ytCount || 0) > 1;
  const hasPlaylists = (video.playlistCount || 0) > 0;

  // 若是舊版 catalog.json 的原始簡介含網址，卡片上過濾掉網址只留乾淨文字
  const cleanSnippet = (video.description || '')
    .replace(/https?:\/\/\S+/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return (
    <article
      onClick={onOpen}
      className="group flex flex-col overflow-hidden rounded-2xl border border-[#EAE2D6] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#D4B89B] hover:shadow-md dark:border-[#342F2A] dark:bg-[#24211E] dark:hover:border-[#634C38] cursor-pointer"
    >
      {/* Thumbnail or Warm Devotional Cover */}
      <div className="relative aspect-video w-full overflow-hidden bg-[#EFE7DC] dark:bg-[#2E2925]">
        {video.thumbnail ? (
          <img
            src={video.thumbnail}
            alt={video.title}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-103"
          />
        ) : (
          <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F4E9DD] via-[#EFE3D4] to-[#E6D4BE] p-5 text-center dark:from-[#2F2822] dark:via-[#29231E] dark:to-[#221D19]">
            <span className="font-serif-tc text-xs tracking-widest text-[#8E5E36] dark:text-[#D4A373]">
              {channel?.name || '清晨恩言'}
            </span>
            <span className="font-serif-tc mt-1.5 line-clamp-2 text-lg font-semibold text-[#3A322C] dark:text-[#F2ECE4]">
              {video.title}
            </span>
          </div>
        )}

        {/* Play overlay */}
        <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors group-hover:bg-black/15">
          <div className="flex h-11 w-11 scale-90 items-center justify-center rounded-full bg-white/90 text-[#8E5E36] opacity-0 shadow-md transition-all group-hover:scale-100 group-hover:opacity-100">
            <Play className="ml-0.5 h-5 w-5 fill-current" />
          </div>
        </div>

        {/* Duration pill */}
        {video.duration && (
          <span className="absolute bottom-2 right-2 flex items-center gap-1 rounded-md bg-black/65 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-xs">
            <Clock className="h-3 w-3" />
            {video.duration}
          </span>
        )}

        {/* Series count pill */}
        {(hasMultipleVideos || hasPlaylists) && (
          <span className="absolute bottom-2 left-2 flex items-center gap-1 rounded-md bg-[#2D2926]/80 px-2 py-0.5 text-[11px] font-medium text-[#F5E6D3] backdrop-blur-xs">
            <Layers className="h-3 w-3" />
            {hasMultipleVideos
              ? `含 ${video.ytCount} 部影音`
              : `含 ${video.playlistCount} 個系列`}
          </span>
        )}

        {/* Watched pill */}
        {watched && (
          <span className="absolute left-2 top-2 flex items-center gap-1 rounded-full bg-[#5A7A64] px-2.5 py-0.5 text-[11px] font-medium text-white shadow-xs">
            <CheckCircle2 className="h-3 w-3" />
            已靈修
          </span>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-1 flex-col p-4">
        <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
          <span className="rounded-md bg-[#F4E9DD] px-2 py-0.5 text-[11px] font-medium text-[#8E5E36] dark:bg-[#352B23] dark:text-[#DFB386]">
            {badgeText}
          </span>
          {showChannelBadge && channel && (
            <span className="rounded-md bg-[#EFECE8] px-2 py-0.5 text-[11px] text-[#665E56] dark:bg-[#312D29] dark:text-[#B8AEA4]">
              {channel.name}
            </span>
          )}
        </div>

        <h3 className="font-serif-tc line-clamp-2 text-[15px] font-semibold leading-snug text-[#2D2926] transition-colors group-hover:text-[#96663F] dark:text-[#F2ECE4] dark:group-hover:text-[#DFB386]">
          {video.title}
        </h3>

        {cleanSnippet && (
          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#746B62] dark:text-[#9F958A]">
            {cleanSnippet}
          </p>
        )}

        <div className="mt-auto pt-3 text-[11px] text-[#9A9086] dark:text-[#7E756C]">
          {formatDate(video.publishedAt)}
        </div>
      </div>
    </article>
  );
}
