import { ExternalLink, Layers, PlusCircle, Radio } from 'lucide-react';
import type { ChannelInfo, RouteState } from '../types';

interface ChannelsViewProps {
  channels: ChannelInfo[];
  selectedChannelId: string;
  onSelectChannel: (id: string) => void;
  navigate: (r: RouteState) => void;
}

export function ChannelsView({
  channels,
  selectedChannelId,
  onSelectChannel,
  navigate,
}: ChannelsViewProps) {
  return (
    <div className="space-y-8">
      <div className="border-b border-[#EAE2D6] pb-6 dark:border-[#342F2A]">
        <h1 className="font-serif-tc text-2xl font-bold text-[#2D2926] dark:text-[#F2ECE4]">
          收錄頻道專區
        </h1>
        <p className="mt-1 text-sm text-[#746B62] dark:text-[#9F958A]">
          本平台採用多頻道擴充架構，所有收錄頻道的影片皆會自動對應至同一套聖經 66 卷索引
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6">
        {channels.map((ch) => (
          <div
            key={ch.id}
            className="rounded-3xl border border-[#EAE2D6] bg-white p-6 sm:p-8 dark:border-[#342F2A] dark:bg-[#24211E]"
          >
            <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
              <div className="flex items-start gap-4">
                {ch.avatar ? (
                  <img
                    src={ch.avatar}
                    alt={ch.name}
                    className="h-14 w-14 rounded-2xl object-cover shadow-xs"
                  />
                ) : (
                  <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[#F4E9DD] text-[#8E5E36] dark:bg-[#352B23] dark:text-[#DFB386]">
                    <Radio className="h-7 w-7" />
                  </div>
                )}

                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="font-serif-tc text-xl font-bold text-[#2D2926] dark:text-[#F2ECE4]">
                      {ch.name}
                    </h2>
                    <span className="rounded-full bg-[#F4E9DD] px-2.5 py-0.5 text-xs text-[#8E5E36] dark:bg-[#352B23] dark:text-[#DFB386]">
                      {ch.handle}
                    </span>
                  </div>
                  {ch.verse && (
                    <p className="font-serif-tc mt-2 text-sm italic text-[#8E5E36] dark:text-[#DFB386]">
                      「{ch.verse}」
                    </p>
                  )}
                  <p className="mt-2 text-sm leading-relaxed text-[#6E655C] dark:text-[#B5AAA0]">
                    {ch.description}
                  </p>
                </div>
              </div>

              <div className="flex shrink-0 flex-wrap gap-2">
                {channels.length > 1 && (
                  <button
                    onClick={() => {
                      onSelectChannel(selectedChannelId === ch.id ? 'all' : ch.id);
                      navigate({ view: 'bible' });
                    }}
                    className="rounded-xl border border-[#DDD3C5] px-4 py-2 text-xs font-medium text-[#4A433C] hover:border-[#B07D52] dark:border-[#3E3832] dark:text-[#E5DDD4] cursor-pointer"
                  >
                    只看此頻道經卷
                  </button>
                )}
                {ch.youtubeUrl && (
                  <a
                    href={ch.youtubeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#B07D52] px-4 py-2 text-xs font-medium text-white hover:bg-[#96663F]"
                  >
                    前往 YouTube
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>

            {ch.playlists && ch.playlists.length > 0 && (
              <div className="mt-6 border-t border-[#F1EAE0] pt-5 dark:border-[#302B26]">
                <div className="mb-3 flex items-center gap-1.5 text-xs font-medium text-[#746B62] dark:text-[#A3988C]">
                  <Layers className="h-3.5 w-3.5" />
                  頻道播放清單（共 {ch.playlists.length} 個）
                </div>
                <div className="flex flex-wrap gap-2">
                  {ch.playlists.slice(0, 16).map((pl) => (
                    <span
                      key={pl.id}
                      className="rounded-lg bg-[#FAF7F2] px-3 py-1 text-xs text-[#5B524A] dark:bg-[#2C2723] dark:text-[#C5BBB0]"
                    >
                      {pl.title}
                      {pl.itemCount > 0 && (
                        <span className="ml-1 text-[#9A9086]">({pl.itemCount})</span>
                      )}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Multi-channel Expansion Note */}
      <div className="rounded-2xl border border-dashed border-[#D9CBB8] bg-[#FAF5ED]/70 p-6 dark:border-[#3E362E] dark:bg-[#221E1B]">
        <div className="flex items-start gap-3">
          <PlusCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#B07D52]" />
          <div>
            <h3 className="font-serif-tc text-base font-bold text-[#2D2926] dark:text-[#F2ECE4]">
              未來擴充更多教會頻道
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-[#6E655C] dark:text-[#A3988C]">
              只需在專案中的 <code className="rounded bg-[#EFE5D8] px-1.5 py-0.5 dark:bg-[#332C26]">config/channels.json</code> 新增一筆頻道設定（填入 YouTube Handle 與專題關鍵字），GitHub Actions 下次同步時就會自動抓取該頻道影片，並與「清晨恩言」整併在聖經 66 卷的同章節對照介面中。
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
