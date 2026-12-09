import { Info } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Navbar } from './components/Navbar';
import { useCatalog } from './hooks/useCatalog';
import { useHashRoute } from './hooks/useHashRoute';
import { useProgress } from './hooks/useProgress';
import { useTheme } from './hooks/useTheme';
import { formatDate } from './lib/bible';
import { BibleMapView } from './views/BibleMapView';
import { BookDetailView } from './views/BookDetailView';
import { ChannelsView } from './views/ChannelsView';
import { HomeView } from './views/HomeView';
import { SearchView } from './views/SearchView';
import { TopicsView } from './views/TopicsView';
import { WatchView } from './views/WatchView';

export default function App() {
  const { catalog, loading, error } = useCatalog();
  const { route, navigate } = useHashRoute();
  const { watchedIds, lastWatchedId, markWatched, toggleWatched, isWatched } = useProgress();
  const { dark, toggleTheme } = useTheme();
  const [selectedChannelId, setSelectedChannelId] = useState<string>('all');

  const channels = catalog?.channels || [];

  const filteredVideos = useMemo(() => {
    const all = catalog?.videos || [];
    if (selectedChannelId === 'all') return all;
    return all.filter((v) => v.channelId === selectedChannelId);
  }, [catalog, selectedChannelId]);

  return (
    <div className="min-h-screen bg-[#FAF7F2] text-[#2D2926] transition-colors duration-200 dark:bg-[#1B1917] dark:text-[#F2ECE4]">
      <Navbar
        route={route}
        navigate={navigate}
        dark={dark}
        toggleTheme={toggleTheme}
        channels={channels}
        selectedChannelId={selectedChannelId}
        onSelectChannel={setSelectedChannelId}
      />

      {/* Sample Data Banner */}
      {catalog?.isSampleData && (
        <div className="border-b border-[#E8DAC7] bg-[#F5EBDC] px-4 py-2 text-center text-xs text-[#7D532F] dark:border-[#3C3228] dark:bg-[#2A231C] dark:text-[#DFB386]">
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0" />
            目前顯示範例結構資料。請依 README 步驟設定 YouTube Data API Key 並執行同步，即可載入「清晨恩言」全部真實影片。
          </span>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 text-sm text-[#8E847A]">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#E2D6C5] border-t-[#B07D52]" />
            <p className="mt-4">正在載入聖經影音目錄…</p>
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        ) : (
          <>
            {route.view === 'home' && (
              <HomeView
                videos={filteredVideos}
                channels={channels}
                watchedIds={watchedIds}
                lastWatchedId={lastWatchedId}
                navigate={navigate}
              />
            )}
            {route.view === 'bible' && (
              <BibleMapView
                videos={filteredVideos}
                watchedIds={watchedIds}
                navigate={navigate}
              />
            )}
            {route.view === 'book' && (
              <BookDetailView
                bookId={route.bookId}
                highlightChapter={route.highlightChapter}
                videos={filteredVideos}
                channels={channels}
                watchedIds={watchedIds}
                navigate={navigate}
              />
            )}
            {route.view === 'watch' && (
              <WatchView
                videoId={route.videoId}
                videos={catalog?.videos || []}
                channels={channels}
                hasDetailShards={catalog?.hasDetailShards}
                isWatched={isWatched}
                markWatched={markWatched}
                toggleWatched={toggleWatched}
                navigate={navigate}
              />
            )}
            {route.view === 'topics' && (
              <TopicsView
                initialTopicId={route.topicId}
                videos={filteredVideos}
                channels={channels}
                watchedIds={watchedIds}
                navigate={navigate}
              />
            )}
            {route.view === 'channels' && (
              <ChannelsView
                channels={channels}
                selectedChannelId={selectedChannelId}
                onSelectChannel={setSelectedChannelId}
                navigate={navigate}
              />
            )}
            {route.view === 'search' && (
              <SearchView
                initialQuery={route.query}
                videos={filteredVideos}
                channels={channels}
                watchedIds={watchedIds}
                navigate={navigate}
              />
            )}
          </>
        )}
      </main>

      <footer className="mt-16 border-t border-[#EAE2D6] py-8 text-center text-xs text-[#8E847A] dark:border-[#342F2A] dark:text-[#7E756C]">
        <div className="mx-auto max-w-6xl px-4">
          <p className="font-serif-tc text-sm text-[#6E655C] dark:text-[#A3988C]">
            清晨恩言 · 聖經經卷影音導覽
          </p>
          <p className="mt-1.5">
            所有影音版權皆歸原 YouTube 頻道所有，本站僅作經卷結構整理與內嵌播放導覽。
            {catalog?.generatedAt && ` · 資料更新：${formatDate(catalog.generatedAt)}`}
          </p>
        </div>
      </footer>
    </div>
  );
}
