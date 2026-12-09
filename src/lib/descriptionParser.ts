import type { ParsedResource, ResourceKind, VideoDetail } from '../types';

const URL_REGEX =
  /(?:https?:\/\/|(?<![A-Za-z0-9./-])(?:www\.|youtu\.be\/|taipeirec\.tjchurch\.org\.tw\/))[^\s<>「」『』（）()【】]+/gi;

function extractYouTubeInfo(rawUrl: string): {
  kind: ResourceKind;
  url: string;
  youtubeId?: string;
  playlistId?: string;
} {
  let normalized = rawUrl.trim();
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }

  try {
    const u = new URL(normalized);
    const host = u.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = u.pathname.split('/').filter(Boolean)[0];
      if (id && /^[A-Za-z0-9_-]{11}$/.test(id)) {
        return { kind: 'youtube', youtubeId: id, url: normalized };
      }
    }

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      if (u.pathname === '/playlist' && u.searchParams.get('list')) {
        return {
          kind: 'youtube-playlist',
          playlistId: u.searchParams.get('list') || undefined,
          url: normalized,
        };
      }
      if (u.pathname === '/watch' && u.searchParams.get('v')) {
        const id = u.searchParams.get('v') || '';
        if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
          return { kind: 'youtube', youtubeId: id, url: normalized };
        }
      }
      const pathMatch = u.pathname.match(/^\/(?:live|shorts|embed)\/([A-Za-z0-9_-]{11})/);
      if (pathMatch) {
        return { kind: 'youtube', youtubeId: pathMatch[1], url: normalized };
      }
      if (u.searchParams.get('list') && !u.searchParams.get('v')) {
        return {
          kind: 'youtube-playlist',
          playlistId: u.searchParams.get('list') || undefined,
          url: normalized,
        };
      }
    }
  } catch {
    // ignore malformed URL
  }

  const lower = normalized.toLowerCase();
  if (/\.mp3(\?|$)/i.test(lower)) return { kind: 'mp3', url: normalized };
  if (lower.includes('sacredmusic.tjc.org')) return { kind: 'hymn', url: normalized };
  if (lower.includes('ia.tjc.org/elibrary')) return { kind: 'elibrary', url: normalized };
  if (
    lower.includes('joy.org.tw') ||
    lower.includes('blogspot.com') ||
    lower.includes('mp.weixin.qq.com')
  ) {
    return { kind: 'article', url: normalized };
  }
  return { kind: 'link', url: normalized };
}

function parseStartSeconds(text: string): number | null {
  if (!text) return null;
  const m = text.match(/(?:從|第)\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = m[1] ? parseInt(m[1], 10) : 0;
  const min = parseInt(m[2], 10);
  const sec = parseInt(m[3], 10);
  return h * 3600 + min * 60 + sec;
}

function parseTitleAndMeta(rawTitle: string) {
  let clean = rawTitle.replace(/^[0-9０-９]+[、.．]\s*/, '').trim();
  let speaker = '';
  let meta = '';

  const parenMatch = clean.match(/[（(]([^（）()]+)[）)]\s*$/);
  if (parenMatch) {
    const inside = parenMatch[1].trim();
    const parts = inside
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    const isJustEpisodeTag =
      parts.length === 1 && /^(\d+|上|中|下|一|二|三|四|五|六|七|八|九|十)$/.test(parts[0]);
    if (!isJustEpisodeTag && parts.length > 0) {
      clean = clean.slice(0, parenMatch.index).trim();
      speaker = parts[0];
      if (parts.length > 1) meta = parts.slice(1).join(' · ');
    }
  }

  return { title: clean || rawTitle.trim(), speaker, meta };
}

function detectSectionHeader(line: string): { id: string; label: string } | null {
  const t = line.trim();
  if (!t || t.length > 48 || /https?:\/\/|youtu\.be/i.test(t)) return null;

  const emojiNum = t.match(/^([1-9]️⃣|[①②③④⑤⑥⑦⑧⑨])\s*(.+)$/);
  if (emojiNum) {
    const label = emojiNum[2].trim();
    if (/經文(?!朗讀)/.test(label)) return { id: 'scripture', label };
    if (/文章|書籍|书籍/.test(label)) return { id: 'article', label };
    if (/贊美詩|讚美詩|詩歌/.test(label)) return { id: 'hymn', label };
    if (/系列|逐章|更多|講道|集|講/.test(label) && emojiNum[1].startsWith('3')) {
      return { id: 'series', label };
    }
    if (/講道|朗讀/.test(label)) return { id: 'sermon', label };
    return { id: 'other', label };
  }
  return null;
}

function isTimeNoteLine(line: string): boolean {
  return (
    /^(?:從|自|第)?\s*(?:第)?\d{1,2}:\d{2}/.test(line.trim()) ||
    /分鐘(?:開始|到結束|起)/.test(line)
  );
}

export function parseDescriptionFallback(
  description = '',
  currentVideoId = ''
): VideoDetail {
  const lines = description.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  let currentSection = { id: 'sermon', label: '講道' };
  let pendingLabelLines: string[] = [];
  let lastResource: ParsedResource | null = null;
  const resources: ParsedResource[] = [];
  const scriptureLines: string[] = [];
  const seenUrls = new Set<string>();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) {
      if (pendingLabelLines.length > 0 && i > 0 && !lines[i - 1].trim()) {
        pendingLabelLines = [];
      }
      continue;
    }

    const header = detectSectionHeader(line);
    if (header) {
      currentSection = header;
      pendingLabelLines = [];
      lastResource = null;
      continue;
    }

    if (currentSection.id === 'scripture') {
      scriptureLines.push(line);
      continue;
    }

    const urlMatches = [...line.matchAll(URL_REGEX)];
    if (urlMatches.length > 0) {
      for (const m of urlMatches) {
        const rawUrl = m[0].replace(/[.,;，。；]+$/, '');
        const prefixText = line.slice(0, m.index).trim();
        const info = extractYouTubeInfo(rawUrl);

        const dedupeKey = info.youtubeId
          ? `yt:${info.youtubeId}`
          : info.playlistId
            ? `pl:${info.playlistId}`
            : `url:${info.url}`;
        if (seenUrls.has(dedupeKey)) {
          pendingLabelLines = [];
          continue;
        }
        seenUrls.add(dedupeKey);

        let labelText = '';
        let note = '';
        const isMirrorPrefix = /^(圖書館|图书馆|微信|音檔|音頻|備用|影片)[:：\s]*$/.test(
          prefixText
        );

        if (isMirrorPrefix && lastResource) {
          labelText = `${lastResource.title}（${prefixText.replace(/[:：\s]+$/, '')}）`;
        } else {
          const candidates = [...pendingLabelLines];
          if (prefixText) candidates.push(prefixText);
          const titleParts: string[] = [];
          for (const c of candidates) {
            if (isTimeNoteLine(c)) note = note ? `${note} ${c}` : c;
            else titleParts.push(c);
          }
          labelText = titleParts.join(' ').trim();
        }

        const { title, speaker, meta } = parseTitleAndMeta(
          labelText || (info.kind === 'youtube-playlist' ? currentSection.label : '相關資源')
        );

        let finalSection = currentSection.id;
        if (
          currentSection.id === 'sermon' &&
          (meta.includes('文章') || meta.includes('書籍') || info.kind === 'article')
        ) {
          finalSection = 'article';
        } else if (info.kind === 'hymn') {
          finalSection = 'hymn';
        } else if (info.kind === 'youtube-playlist') {
          finalSection = 'series';
        }

        const item: ParsedResource = {
          section: finalSection,
          sectionLabel: currentSection.label,
          kind: info.kind,
          title,
          speaker: speaker || (isMirrorPrefix && lastResource ? lastResource.speaker : ''),
          meta: meta || (isMirrorPrefix && lastResource ? lastResource.meta : ''),
          note,
          startSeconds: parseStartSeconds(note),
          url: info.url,
          youtubeId: info.youtubeId || null,
          playlistId: info.playlistId || null,
          isCurrent: Boolean(info.youtubeId && info.youtubeId === currentVideoId),
        };

        resources.push(item);
        if (!isMirrorPrefix) lastResource = item;
      }
      pendingLabelLines = [];
    } else {
      pendingLabelLines.push(line);
      if (pendingLabelLines.length > 2) pendingLabelLines.shift();
    }
  }

  return {
    description,
    scripture: scriptureLines.join('\n').trim(),
    resources,
  };
}
