/**
 * YouTube 影片簡介結構化解析器
 *
 * 從頻道影片簡介中自動萃取：
 *  1. 系列與相關 YouTube 影片連結（youtu.be / youtube.com/watch / youtube.com/live / youtube.com/shorts）
 *  2. YouTube 系列播放清單連結（youtube.com/playlist?list=...）
 *  3. 講道音檔連結（ia.tjc.org 電子圖書館 / .mp3 音檔）
 *  4. 延伸閱讀文章（joy.org.tw / blogspot / 微信等）與贊美詩連結
 *  5. 講員、講次/經文括號資訊，以及開始時間備註（如「從第14:30分鐘到結束」）
 *  6. 經文節錄（如 3️⃣經文 區塊）
 */

const URL_REGEX = /(?:https?:\/\/|(?<![A-Za-z0-9./-])(?:www\.|youtu\.be\/|taipeirec\.tjchurch\.org\.tw\/))[^\s<>「」『』（）()【】]+/gi;

export function extractYouTubeInfo(rawUrl) {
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
          playlistId: u.searchParams.get('list'),
          url: normalized,
        };
      }
      if (u.pathname === '/watch' && u.searchParams.get('v')) {
        const id = u.searchParams.get('v');
        if (/^[A-Za-z0-9_-]{11}$/.test(id)) {
          return { kind: 'youtube', youtubeId: id, url: normalized };
        }
      }
      const pathMatch = u.pathname.match(/^\/(?:live|shorts|embed)\/([A-Za-z0-9_-]{11})/);
      if (pathMatch) {
        return { kind: 'youtube', youtubeId: pathMatch[1], url: normalized };
      }
      // 某些播放清單連結在 watch?list=...
      if (u.searchParams.get('list') && !u.searchParams.get('v')) {
        return {
          kind: 'youtube-playlist',
          playlistId: u.searchParams.get('list'),
          url: normalized,
        };
      }
    }
  } catch {
    // 非法 URL 略過
  }

  // 分類外部連結
  const lower = normalized.toLowerCase();
  if (/\.mp3(\?|$)/i.test(lower)) {
    return { kind: 'mp3', url: normalized };
  }
  if (lower.includes('sacredmusic.tjc.org')) {
    return { kind: 'hymn', url: normalized };
  }
  if (lower.includes('ia.tjc.org/elibrary')) {
    return { kind: 'elibrary', url: normalized };
  }
  if (
    lower.includes('joy.org.tw') ||
    lower.includes('blogspot.com') ||
    lower.includes('mp.weixin.qq.com')
  ) {
    return { kind: 'article', url: normalized };
  }
  return { kind: 'link', url: normalized };
}

function parseStartSeconds(text) {
  if (!text) return null;
  // 匹配「從第14:30分鐘」、「從第5:40-54:35分鐘」、「1:05:20開始」
  const m = text.match(/(?:從|第)\s*(?:(\d{1,2}):)?(\d{1,2}):(\d{2})/);
  if (!m) return null;
  const h = m[1] ? parseInt(m[1], 10) : 0;
  const min = parseInt(m[2], 10);
  const sec = parseInt(m[3], 10);
  return h * 3600 + min * 60 + sec;
}

function parseTitleAndMeta(rawTitle) {
  let clean = rawTitle
    .replace(/^[0-9０-９]+[、.．]\s*/, '') // 去掉開頭序號「1、」
    .trim();

  let speaker = '';
  let meta = '';

  // 抓取尾端括號，如「傳道書第10章（周惠嘉/2024OATS傳11-13）」或「使徒行傳簡介2/3(王明昌/第2講)」
  const parenMatch = clean.match(/[（(]([^（）()]+)[）)]\s*$/);
  if (parenMatch) {
    const inside = parenMatch[1].trim();
    const parts = inside.split('/').map((s) => s.trim()).filter(Boolean);
    // 排除像「(1)」「(上)」「(中)」「(下)」這類純集數標記被誤當成講員
    const isJustEpisodeTag = parts.length === 1 && /^(\d+|上|中|下|一|二|三|四|五|六|七|八|九|十)$/.test(parts[0]);
    if (!isJustEpisodeTag && parts.length > 0) {
      clean = clean.slice(0, parenMatch.index).trim();
      speaker = parts[0];
      if (parts.length > 1) {
        meta = parts.slice(1).join(' · ');
      }
    }
  }

  return {
    title: clean || rawTitle.trim(),
    speaker,
    meta,
  };
}

function detectSectionHeader(line) {
  const t = line.trim();
  if (!t || t.length > 48 || /https?:\/\/|youtu\.be/i.test(t)) return null;

  // 1️⃣講道 / 2️⃣文章 / 3️⃣經文 / 3️⃣贊美詩 / 3️⃣XX書逐章或系列講道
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

function isTimeNoteLine(line) {
  return /^(?:從|自|第)?\s*(?:第)?\d{1,2}:\d{2}/.test(line.trim()) || /分鐘(?:開始|到結束|起)/.test(line);
}

/**
 * 解析完整影片簡介
 * @param {string} description 原始簡介
 * @param {string} currentVideoId 目前這部影片自己的 videoId
 */
export function parseVideoDescription(description = '', currentVideoId = '') {
  const lines = description.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');

  let currentSection = { id: 'sermon', label: '講道' };
  let pendingLabelLines = [];
  let lastResource = null;
  const resources = [];
  const scriptureLines = [];
  const seenUrls = new Set();

  for (let i = 0; i < lines.length; i++) {
    const rawLine = lines[i];
    const line = rawLine.trim();

    if (!line) {
      // 連續空行重置未配對標題（避免相距太遠的無關文字被配到下一個連結）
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

    // 檢查此行是否包含 URL
    const urlMatches = [...line.matchAll(URL_REGEX)];
    if (urlMatches.length > 0) {
      for (const m of urlMatches) {
        const rawUrl = m[0].replace(/[.,;，。；]+$/, '');
        const prefixText = line.slice(0, m.index).trim();
        const info = extractYouTubeInfo(rawUrl);

        // 去重（同一影片或同一連結不重複出現）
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

        // 組合標題與時間備註
        let labelText = '';
        let note = '';

        // 處理同行的前綴（例如「圖書館https://...」、「微信https://...」、「傳道書(謝宏駿)https://...」）
        const isMirrorPrefix = /^(圖書館|图书馆|微信|音檔|音頻|備用|影片)[:：\s]*$/.test(prefixText);

        if (isMirrorPrefix && lastResource) {
          labelText = `${lastResource.title}（${prefixText.replace(/[:：\s]+$/, '')}）`;
        } else {
          const candidates = [...pendingLabelLines];
          if (prefixText) candidates.push(prefixText);

          const titleParts = [];
          for (const c of candidates) {
            if (isTimeNoteLine(c)) {
              note = note ? `${note} ${c}` : c;
            } else {
              titleParts.push(c);
            }
          }
          labelText = titleParts.join(' ').trim();
        }

        const { title, speaker, meta } = parseTitleAndMeta(
          labelText || (info.kind === 'youtube-playlist' ? currentSection.label : '相關資源')
        );

        // 若標題括號內註明「文章」或「書籍」，以文章分類優先
        let finalSection = currentSection.id;
        if (currentSection.id === 'sermon' && (meta.includes('文章') || meta.includes('書籍') || info.kind === 'article')) {
          finalSection = 'article';
        } else if (info.kind === 'hymn') {
          finalSection = 'hymn';
        } else if (info.kind === 'youtube-playlist') {
          finalSection = 'series';
        }

        const item = {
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
        if (!isMirrorPrefix) {
          lastResource = item;
        }
      }
      pendingLabelLines = [];
    } else {
      // 純文字行：保留最近最多 2 行作為下一個連結的標題/時間備註
      pendingLabelLines.push(line);
      if (pendingLabelLines.length > 2) {
        pendingLabelLines.shift();
      }
    }
  }

  const youtubeItems = resources.filter((r) => r.kind === 'youtube');
  const playlistItems = resources.filter((r) => r.kind === 'youtube-playlist');

  // 產生乾淨的一行摘要（不帶雜亂網址）
  let summary = '';
  if (youtubeItems.length > 1) {
    const speakers = [...new Set(youtubeItems.map((x) => x.speaker).filter(Boolean))].slice(0, 3);
    summary = `收錄 ${youtubeItems.length} 部相關／系列影音${speakers.length ? `（${speakers.join('、')}等）` : ''}`;
  } else if (resources.length > 0) {
    summary = resources[0].speaker
      ? `${resources[0].title}（${resources[0].speaker}）`
      : resources[0].title;
  } else {
    summary = description.replace(/\s+/g, ' ').trim().slice(0, 110);
  }

  return {
    resources,
    scripture: scriptureLines.join('\n').trim(),
    ytCount: youtubeItems.length,
    playlistCount: playlistItems.length,
    resourceCount: resources.length,
    summary,
  };
}
