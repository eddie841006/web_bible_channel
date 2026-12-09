/**
 * YouTube Data API v3 多頻道同步與聖經分類建置腳本
 *
 * 使用方式：
 *   YOUTUBE_API_KEY=你的API金鑰 node scripts/sync-youtube.mjs
 *
 * 功能：
 *   1. 讀取 config/channels.json 中所有啟用的教會頻道
 *   2. 自動由 handle（如 @清晨恩言）解析 Channel ID 與 Uploads Playlist ID
 *   3. 抓取頻道全部公開影片與播放清單關聯
 *   4. 透過 bible-parser.mjs 自動辨識書卷、章節、導論、專題，並套用 data/overrides.json
 *   5. 輸出靜態索引至 public/data/catalog.json（供 GitHub Pages 純靜態前端使用）
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBookMatchers, parseVideoMetadata } from './lib/bible-parser.mjs';
import { parseVideoDescription } from './lib/description-parser.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// 若本機根目錄有 .env 檔，自動讀取（不需額外套件）
try {
  const envText = await fs.readFile(path.join(ROOT, '.env'), 'utf8');
  for (const line of envText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIdx = trimmed.indexOf('=');
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    const val = trimmed.slice(eqIdx + 1).trim().replace(/^["']|["']$/g, '');
    if (key && !(key in process.env)) {
      process.env[key] = val;
    }
  }
} catch {
  // .env 不存在時略過（例如在 GitHub Actions 環境中由 Secrets 注入）
}

const API_KEY = process.env.YOUTUBE_API_KEY;
const YT_API = 'https://www.googleapis.com/youtube/v3';

if (!API_KEY) {
  console.error('❌ 缺少環境變數 YOUTUBE_API_KEY。');
  console.error('請在專案根目錄建立 .env 檔案並填入：YOUTUBE_API_KEY=你的金鑰');
  console.error('或於指令中設定：');
  console.error('  PowerShell: $env:YOUTUBE_API_KEY="你的金鑰"; npm run sync');
  process.exit(1);
}

async function ytFetch(endpoint, params) {
  const url = new URL(`${YT_API}/${endpoint}`);
  url.searchParams.set('key', API_KEY);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null && v !== '') {
      url.searchParams.set(k, String(v));
    }
  }
  const res = await fetch(url);
  if (!res.ok) {
    const errBody = await res.text();
    throw new Error(`YouTube API 錯誤 (${res.status}) [${endpoint}]: ${errBody}`);
  }
  return res.json();
}

function parseIsoDuration(iso) {
  if (!iso) return '';
  const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!m) return '';
  const h = parseInt(m[1] || '0', 10);
  const min = parseInt(m[2] || '0', 10);
  const s = parseInt(m[3] || '0', 10);
  const pad = (n) => String(n).padStart(2, '0');
  return h > 0 ? `${h}:${pad(min)}:${pad(s)}` : `${min}:${pad(s)}`;
}

async function resolveChannel(chConfig) {
  let data;
  if (chConfig.youtubeChannelId) {
    data = await ytFetch('channels', {
      part: 'snippet,contentDetails,statistics',
      id: chConfig.youtubeChannelId,
    });
  } else if (chConfig.handle) {
    const handle = chConfig.handle.startsWith('@') ? chConfig.handle : `@${chConfig.handle}`;
    data = await ytFetch('channels', {
      part: 'snippet,contentDetails,statistics',
      forHandle: handle,
    });
  } else {
    throw new Error(`頻道 ${chConfig.id} 必須提供 youtubeChannelId 或 handle`);
  }

  const item = data.items?.[0];
  if (!item) {
    throw new Error(`找不到 YouTube 頻道：${chConfig.handle || chConfig.youtubeChannelId}`);
  }

  return {
    youtubeChannelId: item.id,
    title: item.snippet.title,
    description: item.snippet.description,
    avatar: item.snippet.thumbnails?.medium?.url || item.snippet.thumbnails?.default?.url || '',
    uploadsPlaylistId: item.contentDetails.relatedPlaylists.uploads,
    videoCount: Number(item.statistics?.videoCount || 0),
    subscriberCount: Number(item.statistics?.subscriberCount || 0),
  };
}

async function fetchChannelPlaylists(youtubeChannelId) {
  const playlists = [];
  let pageToken = '';

  do {
    const data = await ytFetch('playlists', {
      part: 'snippet,contentDetails',
      channelId: youtubeChannelId,
      maxResults: 50,
      pageToken,
    });
    for (const item of data.items || []) {
      playlists.push({
        id: item.id,
        title: item.snippet.title,
        description: item.snippet.description || '',
        itemCount: item.contentDetails?.itemCount || 0,
      });
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);

  return playlists;
}

async function fetchPlaylistVideoIds(playlistId) {
  const items = [];
  let pageToken = '';

  do {
    const data = await ytFetch('playlistItems', {
      part: 'snippet,contentDetails',
      playlistId,
      maxResults: 50,
      pageToken,
    });
    for (const item of data.items || []) {
      const vid = item.contentDetails?.videoId || item.snippet?.resourceId?.videoId;
      if (vid && item.snippet?.title !== 'Private video' && item.snippet?.title !== 'Deleted video') {
        items.push({
          videoId: vid,
          title: item.snippet.title,
          description: item.snippet.description || '',
          publishedAt: item.contentDetails?.videoPublishedAt || item.snippet.publishedAt,
          thumbnail:
            item.snippet.thumbnails?.high?.url ||
            item.snippet.thumbnails?.medium?.url ||
            `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        });
      }
    }
    pageToken = data.nextPageToken || '';
  } while (pageToken);

  return items;
}

async function fetchVideoDurations(videoIds) {
  const map = new Map();
  for (let i = 0; i < videoIds.length; i += 50) {
    const chunk = videoIds.slice(i, i + 50);
    const data = await ytFetch('videos', {
      part: 'contentDetails',
      id: chunk.join(','),
    });
    for (const item of data.items || []) {
      map.set(item.id, parseIsoDuration(item.contentDetails?.duration));
    }
  }
  return map;
}

async function main() {
  console.log('📖 讀取設定檔與聖經 66 卷資料...');
  const bibleMeta = JSON.parse(await fs.readFile(path.join(ROOT, 'data/bible-meta.json'), 'utf8'));
  const channelsConfig = JSON.parse(await fs.readFile(path.join(ROOT, 'config/channels.json'), 'utf8'));
  const overridesData = JSON.parse(await fs.readFile(path.join(ROOT, 'data/overrides.json'), 'utf8'));

  const bookMatchers = buildBookMatchers(bibleMeta.books);
  const enabledChannels = channelsConfig.channels.filter((c) => c.enabled !== false);

  const syncedChannels = [];
  const allVideos = [];
  const detailBuckets = new Map(); // bookId (or '_TOPICS') -> { [videoId]: { description, scripture, resources } }

  for (const chCfg of enabledChannels) {
    console.log(`\n🔄 正在同步頻道：${chCfg.name} (${chCfg.handle})...`);
    const resolved = await resolveChannel(chCfg);
    console.log(`   ✔ Channel ID: ${resolved.youtubeChannelId} (公開影片約 ${resolved.videoCount} 部)`);

    // 1. 抓取所有播放清單並建立 videoId -> playlistNames 對照
    const playlists = await fetchChannelPlaylists(resolved.youtubeChannelId);
    console.log(`   ✔ 取得 ${playlists.length} 個播放清單`);

    const videoToPlaylists = new Map();
    for (const pl of playlists) {
      const plVideos = await fetchPlaylistVideoIds(pl.id);
      for (const pv of plVideos) {
        if (!videoToPlaylists.has(pv.videoId)) {
          videoToPlaylists.set(pv.videoId, []);
        }
        videoToPlaylists.get(pv.videoId).push(pl.title);
      }
    }

    // 2. 抓取頻道全部上傳影片
    const rawVideos = await fetchPlaylistVideoIds(resolved.uploadsPlaylistId);
    console.log(`   ✔ 抓取到 ${rawVideos.length} 部影片`);

    // 3. 補齊片長資訊
    const durationMap = await fetchVideoDurations(rawVideos.map((v) => v.videoId));

    // 4. 逐筆解析聖經經卷、章節與完整簡介內的系列影片連結
    let bookMatchedCount = 0;
    let totalLinkedVideos = 0;
    for (const rv of rawVideos) {
      const plNames = videoToPlaylists.get(rv.videoId) || [];
      const override = overridesData.videos?.[rv.videoId] || null;
      const parsed = parseVideoMetadata({
        video: rv,
        channelConfig: chCfg,
        bookMatchers,
        playlistNames: plNames,
        override,
      });

      const descParsed = parseVideoDescription(rv.description || '', rv.videoId);
      if (parsed.bookId) bookMatchedCount++;
      totalLinkedVideos += descParsed.ytCount;

      const bucketKey = parsed.bookId || '_TOPICS';
      if (!detailBuckets.has(bucketKey)) {
        detailBuckets.set(bucketKey, {});
      }
      detailBuckets.get(bucketKey)[rv.videoId] = {
        description: rv.description || '',
        scripture: descParsed.scripture,
        resources: descParsed.resources,
      };

      allVideos.push({
        videoId: rv.videoId,
        channelId: chCfg.id,
        title: rv.title,
        description: descParsed.summary,
        publishedAt: rv.publishedAt,
        duration: durationMap.get(rv.videoId) || '',
        thumbnail: rv.thumbnail,
        playlists: plNames,
        ytCount: descParsed.ytCount,
        playlistCount: descParsed.playlistCount,
        resourceCount: descParsed.resourceCount,
        ...parsed,
      });
    }

    console.log(`   ✔ 自動對應聖經經卷：${bookMatchedCount} / ${rawVideos.length} 部`);
    console.log(`   ✔ 從完整簡介萃取相關／系列 YouTube 影片連結：${totalLinkedVideos} 筆`);

    syncedChannels.push({
      id: chCfg.id,
      name: chCfg.name || resolved.title,
      handle: chCfg.handle,
      youtubeUrl: chCfg.youtubeUrl,
      youtubeChannelId: resolved.youtubeChannelId,
      avatar: resolved.avatar,
      verse: chCfg.verse || '',
      description: chCfg.description || resolved.description,
      accentColor: chCfg.accentColor || '#B07D52',
      videoCount: rawVideos.length,
      playlists: playlists.map((p) => ({ id: p.id, title: p.title, itemCount: p.itemCount })),
    });
  }

  // 依發佈時間降冪排序
  allVideos.sort((a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime());

  const output = {
    generatedAt: new Date().toISOString(),
    isSampleData: false,
    hasDetailShards: true,
    channels: syncedChannels,
    videos: allVideos,
  };

  const outDir = path.join(ROOT, 'public/data');
  const detailsDir = path.join(outDir, 'details');
  await fs.rm(detailsDir, { recursive: true, force: true });
  await fs.mkdir(detailsDir, { recursive: true });

  // 寫出輕量主目錄（壓縮 JSON，加快網站首次載入）
  const outPath = path.join(outDir, 'catalog.json');
  await fs.writeFile(outPath, JSON.stringify(output), 'utf8');

  // 寫出各書卷詳情分片（完整簡介 + 系列連結資源）
  for (const [bucketKey, mapObj] of detailBuckets.entries()) {
    await fs.writeFile(
      path.join(detailsDir, `${bucketKey}.json`),
      JSON.stringify(mapObj),
      'utf8'
    );
  }

  console.log(`\n✅ 同步完成！共輸出 ${allVideos.length} 部影片至 public/data/catalog.json，以及 ${detailBuckets.size} 個書卷詳情分片至 public/data/details/`);
}

main().catch((err) => {
  console.error('❌ 同步失敗：', err);
  process.exit(1);
});
