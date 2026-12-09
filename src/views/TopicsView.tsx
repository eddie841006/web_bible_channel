import { Compass } from 'lucide-react';
import { useState } from 'react';
import { VideoCard } from '../components/VideoCard';
import type { ChannelInfo, RouteState, VideoItem } from '../types';

interface TopicsViewProps {
  initialTopicId?: string;
  videos: VideoItem[];
  channels: ChannelInfo[];
  watchedIds: string[];
  navigate: (r: RouteState) => void;
}

export function TopicsView({
  initialTopicId,
  videos,
  channels,
  watchedIds,
  navigate,
}: TopicsViewProps) {
  const [activeTopic, setActiveTopic] = useState<string>(initialTopicId || 'all');
  const channelMap = new Map(channels.map((c) => [c.id, c]));

  const topicVideos = videos.filter((v) => !v.bookId);

  const topicGroups = new Map<string, { id: string; name: string; items: VideoItem[] }>();
  for (const v of topicVideos) {
    const id = v.topicId || 'uncategorized';
    const name = v.topicName || '靈修與其他分享';
    if (!topicGroups.has(id)) {
      topicGroups.set(id, { id, name, items: [] });
    }
    topicGroups.get(id)!.items.push(v);
  }

  const groups = Array.from(topicGroups.values());
  const displayedVideos =
    activeTopic === 'all'
      ? topicVideos
      : topicGroups.get(activeTopic)?.items || [];

  return (
    <div className="space-y-8">
      <div className="border-b border-[#EAE2D6] pb-6 dark:border-[#342F2A]">
        <h1 className="font-serif-tc text-2xl font-bold text-[#2D2926] dark:text-[#F2ECE4]">
          專題、概論與見證
        </h1>
        <p className="mt-1 text-sm text-[#746B62] dark:text-[#9F958A]">
          收錄非單一章節的聖經導論、認識聖經系列與信仰見證分享
        </p>

        {/* Topic Filter Pills */}
        {groups.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              onClick={() => setActiveTopic('all')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                activeTopic === 'all'
                  ? 'bg-[#B07D52] text-white'
                  : 'border border-[#E5DDD0] bg-white text-[#625950] hover:border-[#B07D52] dark:border-[#3A342E] dark:bg-[#252220] dark:text-[#B5AAA0]'
              }`}
            >
              全部專題 ({topicVideos.length})
            </button>
            {groups.map((g) => (
              <button
                key={g.id}
                onClick={() => setActiveTopic(g.id)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  activeTopic === g.id
                    ? 'bg-[#B07D52] text-white'
                    : 'border border-[#E5DDD0] bg-white text-[#625950] hover:border-[#B07D52] dark:border-[#3A342E] dark:bg-[#252220] dark:text-[#B5AAA0]'
                }`}
              >
                {g.name} ({g.items.length})
              </button>
            ))}
          </div>
        )}
      </div>

      {displayedVideos.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#DFD5C7] py-16 text-center dark:border-[#3A342E]">
          <Compass className="h-8 w-8 text-[#C7B9A8]" />
          <p className="mt-3 text-sm text-[#746B62] dark:text-[#9F958A]">目前沒有此專題的影音。</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {displayedVideos.map((v) => (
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
    </div>
  );
}
