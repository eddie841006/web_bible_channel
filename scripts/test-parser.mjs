import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildBookMatchers, parseVideoMetadata } from './lib/bible-parser.mjs';
import { parseVideoDescription } from './lib/description-parser.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const bibleMeta = JSON.parse(await fs.readFile(path.join(ROOT, 'data/bible-meta.json'), 'utf8'));
const channelsCfg = JSON.parse(await fs.readFile(path.join(ROOT, 'config/channels.json'), 'utf8'));
const bookMatchers = buildBookMatchers(bibleMeta.books);
const ch = channelsCfg.channels[0];

const cases = [
  { title: '箴言第21章', expect: { bookId: 'PRO', chapter: 21, isIntro: false } },
  { title: '耶利米書第1章 Jeremiah Chapter 1', expect: { bookId: 'JER', chapter: 1, isIntro: false } },
  { title: '提摩太前書第2章', expect: { bookId: '1TI', chapter: 2, isIntro: false } },
  { title: '提摩太后書第4章', expect: { bookId: '2TI', chapter: 4, isIntro: false } },
  { title: '提摩太后書概述', expect: { bookId: '2TI', chapter: null, isIntro: true } },
  { title: '啓示錄第22章', expect: { bookId: 'REV', chapter: 22, isIntro: false } },
  { title: '啓示錄緒言', expect: { bookId: 'REV', chapter: null, isIntro: true } },
  { title: '哈巴谷書導論', expect: { bookId: 'HAB', chapter: null, isIntro: true } },
  { title: '哈巴谷書第1章', expect: { bookId: 'HAB', chapter: 1, isIntro: false } },
  { title: '詩篇第60篇', expect: { bookId: 'PSA', chapter: 60, isIntro: false } },
  { title: '列王紀下第1章', expect: { bookId: '2KI', chapter: 1, isIntro: false } },
  { title: '以斯帖記第9章', expect: { bookId: 'EST', chapter: 9, isIntro: false } },
  { title: '創世記第一章', expect: { bookId: 'GEN', chapter: 1, isIntro: false } },
  { title: '傳道書第1-3章', expect: { bookId: 'ECC', chapter: 1, chapterEnd: 3 } },
  { title: '耶利米哀歌第3章', expect: { bookId: 'LAM', chapter: 3, isIntro: false } },
  { title: '認識聖經：如何建立每日讀經習慣', expect: { bookId: null, topicId: 'know-bible' } },
  { title: '舊約概論（一）律法書與歷史書脈絡', expect: { bookId: null, topicId: 'ot-survey' } },
];

for (const c of cases) {
  const res = parseVideoMetadata({
    video: { title: c.title },
    channelConfig: ch,
    bookMatchers,
  });
  for (const [k, v] of Object.entries(c.expect)) {
    assert.equal(res[k], v, `Failed on "${c.title}" field "${k}": expected ${v}, got ${res[k]}`);
  }
  console.log(`✔ ${c.title} -> book=${res.bookId || '-'} ch=${res.chapter || '-'} intro=${res.isIntro} topic=${res.topicId || '-'}`);
}

console.log('\n=== 測試簡介系列連結與資源解析 ===');

const sampleDesc1 = `1️⃣講道

使徒行傳簡介1/3(王明昌/第1講)
https://youtu.be/GSifDZzstNI
使徒行傳簡介2/3(王明昌/第2講)
https://youtu.be/nPegtbLUfRc
使徒行傳簡介3/3(王明昌/第3講)
https://youtu.be/I9Fy2szXNhQ

五祭要義導論&燔祭(上)
從第14:30分鐘到結束
https://youtu.be/E9EybpQT-ho?si=abc

傳道書的教訓1-敬畏神(謝宏駿/講道)https://youtu.be/q5CMksdsvcQ
圖書館https://ia.tjc.org/elibrary/ContentDetail.aspx?ItemID=29402&langid=2

沒有異象，民就放肆 (簡明瑞/講道)
taipeirec.tjchurch.org.tw/download/service/2013/12/20131207-2.mp3

2️⃣文章

日光之下（映輝/文章）
https://joy.org.tw/holyspirit_detail_old.php?num=3987

3️⃣以賽亞書逐章或系列講道

1、以賽亞書1-44講/倫敦教會
https://youtube.com/playlist?list=PL6LsodngJTPoPRt55obGzga2J7wcVR360&si=RBlkFCIjCgGamz1b

3️⃣經文

(約伯記 9:1-2)
1. 約伯回答說：
2. 我真知道是這樣。`;

const parsedDesc = parseVideoDescription(sampleDesc1, 'GSifDZzstNI');
assert.equal(parsedDesc.ytCount, 5, `Expected 5 YouTube videos, got ${parsedDesc.ytCount}`);
assert.equal(parsedDesc.playlistCount, 1, `Expected 1 YouTube playlist, got ${parsedDesc.playlistCount}`);
assert.equal(parsedDesc.resources[0].isCurrent, true, 'First item should be marked isCurrent');
assert.equal(parsedDesc.resources[1].youtubeId, 'nPegtbLUfRc');
assert.equal(parsedDesc.resources[1].speaker, '王明昌');
assert.equal(parsedDesc.resources[1].meta, '第2講');
assert.equal(parsedDesc.resources[3].startSeconds, 14 * 60 + 30, 'Should parse 14:30 to 870s');
assert.equal(parsedDesc.resources[4].youtubeId, 'q5CMksdsvcQ', 'Should parse inline glued URL');
assert.equal(parsedDesc.resources[5].kind, 'elibrary', 'Should parse mirror 圖書館 link');
assert.equal(parsedDesc.resources[6].kind, 'mp3', 'Should parse schemeless mp3 URL');
assert.equal(parsedDesc.resources[7].section, 'article');
assert.equal(parsedDesc.resources[8].playlistId, 'PL6LsodngJTPoPRt55obGzga2J7wcVR360');
assert.ok(parsedDesc.scripture.includes('約伯回答說'), 'Should extract scripture section');

console.log(`✔ 簡介解析通過：YT影片=${parsedDesc.ytCount}，播放清單=${parsedDesc.playlistCount}，總資源=${parsedDesc.resourceCount}`);
console.log(`✔ 摘要：${parsedDesc.summary}`);
console.log(`\n✅ 全部 ${cases.length} 項書卷測試 + 簡介系列連結解析測試通過！`);
