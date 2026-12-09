/**
 * 聖經經卷與章節自動解析器
 * 支援：
 *  - 「箴言第21章」、「詩篇第60篇」、「耶利米書第1章 Jeremiah Chapter 1」
 *  - 中文數字章節（如「創世記第一章」、「詩篇第二十三篇」）
 *  - 區間章節（如「創世記第1-3章」、「馬太福音 5:1-12」）
 *  - 書卷導論（如「哈巴谷書導論」、「創世記導讀」）
 *  - 專題與播放清單歸類 + 手動 overrides 覆寫
 */

const CN_NUM_MAP = {
  零: 0, 〇: 0, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4,
  五: 5, 六: 6, 七: 7, 八: 8, 九: 9,
};

export function parseChineseNumeral(str) {
  if (!str) return null;
  if (/^\d+$/.test(str)) return parseInt(str, 10);

  let total = 0;
  let current = 0;

  for (const ch of str) {
    if (ch in CN_NUM_MAP) {
      current = CN_NUM_MAP[ch];
    } else if (ch === '百') {
      total += (current || 1) * 100;
      current = 0;
    } else if (ch === '十') {
      total += (current || 1) * 10;
      current = 0;
    } else {
      return null;
    }
  }
  total += current;
  return total > 0 ? total : null;
}

export function buildBookMatchers(books) {
  const entries = [];
  for (const book of books) {
    const names = [book.name, ...(book.aliases || []), book.en].filter(Boolean);
    for (const name of names) {
      entries.push({
        book,
        term: name,
        isEnglish: /^[A-Za-z0-9\s]+$/.test(name),
      });
    }
  }
  // 長字串優先，避免「耶利米書」早於「耶利米哀歌」或「約翰」誤匹配
  entries.sort((a, b) => b.term.length - a.term.length);
  return entries;
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const INTRO_REGEX = /(導論|導讀|概論|總論|簡介|引言|緒言|概述|概覽|介紹|背景介紹|Introduction|Intro\b)/i;

export function parseVideoMetadata({
  video,
  channelConfig,
  bookMatchers,
  playlistNames = [],
  override = null,
}) {
  const title = (video.title || '').trim();
  const result = {
    bookId: null,
    chapter: null,
    chapterEnd: null,
    isIntro: false,
    topicId: null,
    topicName: null,
    parseSource: 'auto',
  };

  // 1. 檢查人工覆寫（最高優先級）
  if (override) {
    return {
      ...result,
      ...override,
      parseSource: 'override',
    };
  }

  // 2. 先檢查是否屬於明確的「全聖經/舊約/新約概論或專題」（避免「舊約概論」誤判成單卷）
  const combinedPlaylistText = playlistNames.join(' ');
  const topicRules = channelConfig.topicKeywords || [];

  // 嘗試從標題匹配書卷
  let matchedBook = null;
  let matchedIndex = -1;
  let matchedLen = 0;

  for (const entry of bookMatchers) {
    if (entry.isEnglish) {
      const re = new RegExp(`\\b${escapeRegExp(entry.term)}\\b`, 'i');
      const m = title.match(re);
      if (m) {
        matchedBook = entry.book;
        matchedIndex = m.index;
        matchedLen = m[0].length;
        break;
      }
    } else {
      const idx = title.indexOf(entry.term);
      if (idx !== -1) {
        matchedBook = entry.book;
        matchedIndex = idx;
        matchedLen = entry.term.length;
        break;
      }
    }
  }

  // 若標題未含書卷，嘗試從播放清單名稱找書卷（但排除概論類播放清單）
  if (!matchedBook && playlistNames.length > 0) {
    for (const plName of playlistNames) {
      if (/(概論|見證|認識聖經)/.test(plName)) continue;
      for (const entry of bookMatchers) {
        if (!entry.isEnglish && plName.includes(entry.term)) {
          matchedBook = entry.book;
          matchedIndex = 0;
          matchedLen = 0;
          break;
        }
      }
      if (matchedBook) break;
    }
  }

  if (matchedBook) {
    result.bookId = matchedBook.id;
    const afterBook = matchedLen > 0 ? title.slice(matchedIndex + matchedLen) : title;

    // 2a. 檢查是否為該書卷導論
    if (INTRO_REGEX.test(afterBook) || INTRO_REGEX.test(title)) {
      // 只有在不帶章節數字時標為導論
      const hasExplicitChapter = /第\s*[\d一二兩三四五六七八九十百]+\s*[章篇]|Chapter\s*\d+/i.test(title);
      if (!hasExplicitChapter) {
        result.isIntro = true;
        return result;
      }
    }

    // 2b. 匹配中文/阿拉伯數字章節區間：第1-3章、第1至3章、第21章、第60篇
    const cnChapterRe = /第\s*([\d一二兩三四五六七八九十百]+)\s*(?:[-~～至到]\s*([\d一二兩三四五六七八九十百]+))?\s*[章篇回講]?/;
    const cnMatch = afterBook.match(cnChapterRe) || title.match(/第\s*([\d一二兩三四五六七八九十百]+)\s*(?:[-~～至到]\s*([\d一二兩三四五六七八九十百]+))?\s*[章篇]/);

    if (cnMatch) {
      const ch1 = parseChineseNumeral(cnMatch[1]);
      const ch2 = cnMatch[2] ? parseChineseNumeral(cnMatch[2]) : null;
      if (ch1 && ch1 <= matchedBook.chapters) {
        result.chapter = ch1;
        if (ch2 && ch2 >= ch1 && ch2 <= matchedBook.chapters) {
          result.chapterEnd = ch2;
        }
        return result;
      }
    }

    // 2c. 匹配英文 Chapter / Ch. 格式
    const enChapterRe = /(?:Chapter|Ch\.?)\s*(\d+)(?:\s*[-~]\s*(\d+))?/i;
    const enMatch = title.match(enChapterRe);
    if (enMatch) {
      const ch1 = parseInt(enMatch[1], 10);
      const ch2 = enMatch[2] ? parseInt(enMatch[2], 10) : null;
      if (ch1 >= 1 && ch1 <= matchedBook.chapters) {
        result.chapter = ch1;
        if (ch2 && ch2 >= ch1 && ch2 <= matchedBook.chapters) {
          result.chapterEnd = ch2;
        }
        return result;
      }
    }

    // 2d. 匹配簡寫格式：書卷名後緊接數字（例如「箴言 21」或「羅馬書 8:1-17」或「創世記(03)」）
    const shortNumRe = /^[\s:：(\[（【]*(\d{1,3})(?:\s*[-~～]\s*(\d{1,3}))?(?=\s|$|[:：)\]）】章篇節])/;
    const shortMatch = afterBook.match(shortNumRe);
    if (shortMatch) {
      const ch1 = parseInt(shortMatch[1], 10);
      const ch2 = shortMatch[2] ? parseInt(shortMatch[2], 10) : null;
      if (ch1 >= 1 && ch1 <= matchedBook.chapters) {
        result.chapter = ch1;
        if (ch2 && ch2 >= ch1 && ch2 <= matchedBook.chapters) {
          result.chapterEnd = ch2;
        }
        return result;
      }
    }

    // 有書卷但無章節：若單章書卷（如俄巴底亞書、腓利門書、猶大書），自動對應第 1 章
    if (matchedBook.chapters === 1) {
      result.chapter = 1;
      return result;
    }

    // 否則歸類為該書卷導論/相關分享
    result.isIntro = true;
    return result;
  }

  // 3. 未對應到單一書卷 → 歸類到專題（依頻道設定的 topicKeywords 或播放清單名稱）
  for (const rule of topicRules) {
    const hit = rule.keywords.some(
      (kw) => title.includes(kw) || combinedPlaylistText.includes(kw)
    );
    if (hit) {
      result.topicId = rule.topicId;
      result.topicName = rule.name;
      return result;
    }
  }

  if (playlistNames.length > 0) {
    result.topicId = `pl-${encodeURIComponent(playlistNames[0]).slice(0, 24)}`;
    result.topicName = playlistNames[0];
    return result;
  }

  result.topicId = 'uncategorized';
  result.topicName = '靈修與其他分享';
  return result;
}
