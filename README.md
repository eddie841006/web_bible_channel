# 清晨恩言｜聖經經卷影音導覽

一個**無伺服器（Serverless）、純靜態託管於 GitHub Pages** 的教會 YouTube 頻道影音整理網站。
以「聖經 66 卷書」作為核心骨架，自動將 YouTube 頻道的靈修與查經影片依**書卷、章節、導論、專題**結構化呈現，並支援未來輕鬆擴充至多個教會頻道。

## 特色功能

- **聖經 66 卷全景總覽**：依摩西五經、歷史書、詩歌智慧書、先知書、福音書、書信等分類排列，清楚顯示各卷收錄進度。
- **書卷章節方格導覽**：進入任一書卷即可看到導論置頂、章節矩陣與逐章清單，並支援「上一篇 / 下一篇」連續靈修。
- **個人靈修進度紀錄**：透過瀏覽器 `localStorage` 自動記住已看過的章節與上次靈修位置，無需註冊登入或後端資料庫。
- **溫暖沉靜清晨靈修風**：支援柔和日間模式與護眼深色模式。
- **全自動定時同步**：透過 GitHub Actions 每日台灣時間清晨 06:00 自動抓取 YouTube 新影片並重新部署。
- **多頻道擴充就緒**：支援同時收錄多個教會頻道，並在同章節自動並列對照講解。

---

## 本機開發與預覽

```bash
npm install
npm run dev
```

執行標題解析器單元測試：

```bash
npm run test:parser
```

---

## 上線與自動化設定指南（GitHub Pages + YouTube API）

### 步驟 1：申請免費的 YouTube Data API v3 金鑰
1. 前往 [Google Cloud Console](https://console.cloud.google.com/) 建立一個新專案（免費）。
2. 在「API 和服務 → 程式庫」搜尋並啟用 **YouTube Data API v3**。
3. 在「憑證 → 建立憑證」選擇 **API 金鑰**，複製產生的金鑰。
   > 免費額度每日 10,000 units，同步單一頻道每日僅需數十 units，完全免費。

### 步驟 2：在本機測試同步真實影片（選用）
在 PowerShell 中執行：
```powershell
$env:YOUTUBE_API_KEY="貼上你的API金鑰"
npm run sync
```
完成後會自動更新 `public/data/catalog.json`，重新整理網頁即可看到「清晨恩言」全部真實影片與 YouTube 播放器。

### 步驟 3：推送至 GitHub 並啟用 GitHub Pages

1. 在 GitHub 網頁右上角點 **+** → **New repository**：
   - Repository name：`web-bible-channel`（或您喜歡的名稱）
   - 選擇 **Public**（GitHub Pages 免費版需公開 Repo）
   - **不要**勾選 README / `.gitignore`（建立空的 Repo 即可）
2. 將本機程式碼推上 GitHub（若在公司內網，先設定 Git Proxy）：
   ```powershell
   # 若在公司內網需走代理，先執行這行（家裡一般網路可略過）
   # git config --global http.proxy http://10.160.3.88:8080

   git remote add origin https://github.com/你的GitHub帳號/web-bible-channel.git
   git push -u origin main
   ```
3. 進入 GitHub Repository 的 **Settings → Secrets and variables → Actions**，新增 Repository secret：
   - Name：`YOUTUBE_API_KEY`
   - Secret：貼上步驟 1 的 API 金鑰
4. 進入 **Settings → Actions → General**，在最下方 **Workflow permissions** 確認勾選 **Read and write permissions** → 按 **Save**（讓每日自動同步可以寫回最新的影音索引）。
5. 進入 **Settings → Pages**，將 **Build and deployment → Source** 選為 **GitHub Actions**。
6. 進入 **Actions** 分頁，點選 **Sync YouTube & Deploy to GitHub Pages → Run workflow**（保持勾選「是否同步最新 YouTube 影片資料」），等待約 1 分鐘亮綠燈後，即可透過公開網址分享給弟兄姊妹：
   - `https://你的GitHub帳號.github.io/web-bible-channel/`

> 提示：日後修改前端介面推上 `main` 時，Workflow 會自動略過耗時的 YouTube 同步、在約 15 秒內快速重新部署；每日台灣時間清晨 06:00 則會自動同步最新影片並更新網站。

---

## 如何擴充第二個（或多個）教會頻道

只需編輯 `config/channels.json`，在 `channels` 陣列中新增一筆設定即可：

```json
{
  "id": "second-church",
  "name": "第二個教會頻道名稱",
  "handle": "@頻道Handle",
  "youtubeUrl": "https://www.youtube.com/@頻道Handle",
  "youtubeChannelId": "",
  "verse": "頻道異象經文（選填）",
  "description": "頻道簡介",
  "accentColor": "#5A7A64",
  "parserProfile": "standard-chinese-bible",
  "topicKeywords": [
    { "topicId": "sunday-sermon", "name": "主日講道", "keywords": ["主日", "證道"] }
  ],
  "enabled": true
}
```

## 手動修正例外影片分類

若有極少數標題較特殊的影片沒有被自動辨識到正確章節，可編輯 `data/overrides.json`：

```json
{
  "videos": {
    "你的YouTube影片ID": {
      "bookId": "PRO",
      "chapter": 21,
      "isIntro": false
    }
  }
}
```
下次自動同步時會優先套用手動覆寫設定，不會被覆蓋。
