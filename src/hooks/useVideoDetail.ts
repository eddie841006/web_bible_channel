import { useEffect, useState } from 'react';
import { parseDescriptionFallback } from '../lib/descriptionParser';
import type { VideoDetail, VideoItem } from '../types';

const bucketCache = new Map<string, Record<string, VideoDetail>>();

export function useVideoDetail(video: VideoItem | undefined, hasDetailShards?: boolean) {
  const [detail, setDetail] = useState<VideoDetail | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!video) {
      setDetail(null);
      return;
    }

    // 若尚未產生分片檔（舊版 catalog.json 或範例資料），直接即時解析 description 作為降級相容
    if (!hasDetailShards) {
      setDetail(parseDescriptionFallback(video.description || '', video.videoId));
      setLoading(false);
      return;
    }

    const bucketKey = video.bookId || '_TOPICS';
    const cached = bucketCache.get(bucketKey);
    if (cached && cached[video.videoId]) {
      setDetail(cached[video.videoId]);
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);

    fetch(`./data/details/${bucketKey}.json`)
      .then((res) => {
        if (!res.ok) throw new Error('Detail shard not found');
        return res.json();
      })
      .then((bucketData: Record<string, VideoDetail>) => {
        bucketCache.set(bucketKey, bucketData);
        if (!active) return;
        const found = bucketData[video.videoId];
        setDetail(found || parseDescriptionFallback(video.description || '', video.videoId));
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setDetail(parseDescriptionFallback(video.description || '', video.videoId));
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [video, hasDetailShards]);

  return { detail, loading };
}
