# Spec：年度回饋（Year in Yarn）

> 狀態：產品方向與 MVP 草案。以現有純前端、本機優先架構為前提；主要短連結方向為限期 Blob 分享物件＋私有 Blob JSON 計數器（不需要關聯式資料庫，但需要 serverless 上傳授權端點）。KV／Redis 與自包含連結列為文末保留方案；網站流量統計部署確認後評估。

---

## 1. 目標

1. 讓使用者看見自己如何整理編織圖收藏，並自然認識既有的資料夾與手動標籤功能。
2. 提供容易分享到社群的成果物，成果物本身附上 Yarn Patterns Library 的名稱、網站入口與簡短使用引導。
3. 回顧與下載素材在使用者瀏覽器內讀取目前收藏及已存縮圖；不建立公開個人收藏頁，也不預設上傳內容。使用者明確選擇限期分享時，只上傳預覽確認過的縮小縮圖及必要 manifest。
4. 讓回顧畫面有可探索的互動，並提供不依賴滑鼠的可控分享動畫。

### 不在 MVP 範圍

- 登入、按使用者保存收藏或建立公開個人頁。分享歷史總數由 §5.3 的私有 Blob JSON 計數器保存；不記錄帳號或個人資料，只保留隨機瀏覽器 token 的雜湊以執行一次性分享限制。
- 推算作品完成日期、每月創作量、今年新增數等目前沒有紀錄支援的統計。
- 讀取 PDF／圖片原檔來製作高解析分享素材。
- 直接分享到特定社群帳號；只產生可下載的本機檔案，使用者自行上傳。

---

## 2. 現有架構與限制

- 本機 PDF／圖片由使用者透過 File System Access API 選取資料夾；檔案內容不會上傳。
- 已載入項目在 `items`，網址收藏在 `urls`，合併來源為 `allItems()`。
- 本機封面已由 `js/thumbs.js` 產生並存入 IndexedDB `thumbs` store；封面寬度目前為 `THUMB_W = 520`。URL 縮圖也可能有 IndexedDB 快取，但部分網址縮圖可能只有外部圖片 URL。
- `tagsOf(it)` 已整合資料夾路徑產生的自動 tag 與 `files.md`／`links.md` 的手動 tag。資料夾名是相對路徑各層，不是另外維護的分類資料庫。
- `lastModified` 是本機檔案最近修改時間；URL 的 `added` 是加入收藏日期。兩者不能證明作品完成日或首次收藏日。
- IndexedDB 快取可讓回顧在載入後重用已存縮圖；沒有資料夾讀取權限時，仍不得為分享輸出重新讀原始檔案。
- 現站只支援 Chrome／Edge，使用傳統 script，沒有 build step 或外部依賴需求。
- 視覺需沿用 `design/design-style.md`：深色學院風、襯線字、綠色互動色、4px 圓角、尊重 `prefers-reduced-motion`；大量卡片不使用 `backdrop-filter` 或 CSS `filter`。

### 年度語意

MVP 以使用者選擇的年份判斷年度項目：本機 PDF／圖片用目前已有的 `lastModified`，網址收藏用目前已有的 `added`。日期落在該年的項目列入年度統計；沒有日期的項目不計入年度子集，但仍列在目前館藏總量中。快照另顯示生成日期。

年度數字以現有欄位直接判斷；本機項目文案標成「檔案今年更新」或「檔案修改日期在此年」，網址收藏標成「今年加入收藏」。`lastModified` 不能證明作品完成日或首次收藏日，因此不使用「今年完成」文案。

---

## 3. 產品概念與資訊順序

建議名稱：**「你的織圖圖書館：年度回顧」**（英文輔助名 `Year in Yarn`）。故事從個人館藏開始，經過標籤與分類，再回到整體縮圖牆，最後邀請分享。

1. **封面／年份**：`2026 · 我的織圖圖書館`、年度項目數、目前館藏總數、生成日期。主文案強調「把靈感，整理成自己的圖書館」。
2. **館藏概況**：依年度欄位統計本機 PDF、圖片與網址收藏；另顯示目前館藏總量與 tag 覆蓋數。數字來自目前載入的全庫，不受使用者剛才的搜尋／篩選狀態影響。
3. **標籤分區（可選）**：使用者可切換「全部混排／按標籤分區」。當收藏有 tag 時，提供依 `tagStats()` 熱門標籤排列的分區牆；使用者可選主分組 tag。自動 tag 保持綠框、手動 tag 保持藍實心，同名沿用 NFC + 小寫比對。使用標籤分區時，每項縮圖只出現在一個區塊，其他 tag 可作輔助資訊顯示。
4. **收藏牆**：以 IndexedDB 縮圖組成一面單視窗總覽牆。每張縮圖按其已存縮圖 Blob 的原始寬高比等比例縮放，不裁切、不拉伸；版面依手機／桌面視窗尺寸與縮圖數量計算整體縮放，讓所有項目都能同時排入畫面。桌面 hover 對單張卡片做輕微傾斜與表面高光；可選的標籤分區讓同類項目集中成清楚區塊。
5. **分享收尾**：先顯示輸出預覽及會帶出的資料清單，再提供短連結、直式短片、正方形封面圖等可用方式。固定品牌區文字：「Yarn Patterns Library · 選擇自己的資料夾，建立私人的織圖圖書館」。影片與封面圖必須清楚標示網站名稱，並附可讀網址或可掃描、指向網站首頁的 QR code。

互動要有探索感，但仍需有明確進度、返回、暫停與結束入口；不做強迫停留、無限自動播放或隱藏出口。

---

## 4. 互動細節

### 4.1 縮圖牆

- 對所有已載入項目做單視窗 responsive 密集拼貼；讀取已存縮圖的自然寬高比，按視窗與項目總數計算 tile 尺寸，全部縮放到同一畫面、不裁切或拉伸。大量項目可縮得很小，點選可進入該縮圖的局部放大檢視，仍不開原始檔。
- 提供「全部混排／按標籤分區」切換；只有存在 tag 時顯示分區選項。分區模式按熱門 tag 建立區塊，使用者可選主要分組 tag；同一項只顯示一次，無 tag 項目集中在「未分類」。
- 初次進場分批亮起，避免一次啟動太多大型動畫。
- 只對目前 pointer 下的卡片更新傾斜值；移開後平順歸位。高光用 pseudo-element 漸層與 opacity 表現，不用 CSS `filter`、`backdrop-filter`。
- 點卡片可翻看其 tag 摘要；回顧內不呼叫 `openFile()`，避免誤開原始檔。
- 手機沒有 hover：輕觸切換卡片高光／tag 摘要，第二次輕觸或專用按鈕收合；長按不做唯一入口。
- 互動牆提供「播放／暫停」與燈光模式選擇；亮燈按固定順序／規則產生，不依賴滑鼠軌跡。

### 4.2 分享動畫

- 畫面主體是完整收藏牆；每張卡片像燈光一樣依選定模式閃亮／亮起，再循環回到起始狀態。模式草案：由左至右波浪、交錯棋盤、按 tag 區塊依序點亮。
- 使用獨立、確定性的畫格時間軸繪製輸出；不錄製頁面 DOM、系統游標或使用者當下操作。影片內每一格的位置與亮燈順序固定。
- 建議 6–8 秒、無聲、可循環；第一幕與最後一幕回到同一組構圖，文字 CTA 固定在安全區。
- MVP 輸出比例：9:16（社群短片）與 1:1（貼文）；封面 PNG 亦提供相同比例。每個影片和封面 PNG 都必須標示「Yarn Patterns Library」及網站網址或指向首頁的 QR code，品牌區需在手機社群預覽尺寸下仍清楚可讀。
- 影片優先嘗試瀏覽器支援的 MP4 MIME；只有瀏覽器回報支援時才使用。若 MP4 不支援或錄製失敗，提供 WebM 與 PNG，明確顯示副檔名與備援選項。
- 實作可用 Canvas 依時間軸重繪，再用 `canvas.captureStream()` + `MediaRecorder` 產生檔案。`MediaRecorder.isTypeSupported()` 只代表格式可能可錄，仍需處理執行時錯誤與取消。參考 [MDN MediaRecorder](https://developer.mozilla.org/en-US/docs/Web/API/MediaRecorder) 與 [MDN canvas.captureStream()](https://developer.mozilla.org/en-US/docs/Web/API/HTMLCanvasElement/captureStream)。
- 使用者點「下載」後才錄製；顯示進度及取消鈕。下載完成後提供本機預覽／重新下載。

---

## 5. 分享與隱私規格

### 5.1 本機處理與素材來源

- 一般回顧頁為同一靜態 app 的本機畫面狀態（可用 `#year-review` 進入 UI）；不攜帶使用者內容。自包含小型分享連結列為保留項目，見 §10.1。
- 互動畫面、PNG 與影片均在瀏覽器本機生成；預設不傳送縮圖、tag、檔名、路徑或統計資料到伺服器。只有使用者明確選擇 §5.3 限期分享時，才上傳其預覽確認過的 sprite、manifest 與必要分享資料。
- 分享輸出只可使用已保存的縮圖 Blob：本機封面讀 `DB.get("thumbs", thumbKey(it))`；不可讀 `FileSystemFileHandle`、不可用 `getFile()`、不可載入 PDF、不可用原始圖片檔。封面 cache miss 時該項跳過並顯示佔位，不得回退讀原檔。
- 匯出 canvas 不直接繪製第三方遠端圖片 URL。URL 收藏只有在已有本機縮圖 Blob、可以安全解碼時才列入選輯；否則排除並提示。
- 分享預覽預設勾選年度回顧畫面中呈現的全部安全縮圖、tag 名稱與統計；使用者可取消任何不想公開的項目。取消全部縮圖時顯示確認提示，讓使用者知道輸出會改成純統計內容。

### 5.2 預設遮蔽個資

- 檔名、資料夾路徑、URL 收藏網址、使用者名稱與真實檔案日期一律不輸出。年度回顧畫面沒有呈現的資料也不會加入分享內容。
- 年度回顧畫面中可見的 tag 名稱與館藏統計預設納入分享；分享預覽逐項列出內容並預設勾選。tag 名稱可能是資料夾名稱，使用者可取消特定 tag 或統計項目，下載或建立連結前可核對最終預覽。
- 使用者可以排除特定縮圖或改用抽象化色塊；不能宣稱縮圖絕對安全，因為 PDF 首頁縮圖本身仍可能看出圖樣內容。
- CTA、品牌名稱與網站入口固定保留，確保分享素材能介紹專案。短片和封面圖必須清楚標示「Yarn Patterns Library」及網站網址或可掃描、指向網站首頁的 QR code。
- 不建立伺服器端使用者資料路由。沒有後端時，接收者無法靠一般 URL 讀到分享者瀏覽器的 IndexedDB；自包含分享連結可把一份小型輸出直接放進 URL，但會讓 URL 本身成為可讀取的分享資料。

### 5.3 限期物件儲存分享（推薦的直覺短連結方向，需原型驗證）

若希望使用者貼一段短網址、接收者直接看到可互動的網頁，將一張 sprite atlas 與精簡 manifest 存成限期公開物件。這需要遠端儲存，但不需要關聯式資料庫：隨機 share ID 對應 object storage 裡的 sprite 與 manifest；靜態檢視頁載入後依 ID 讀取資料並重建收藏牆。

- 網址可為固定靜態頁加短 ID，例如 `https://example.com/#share=<random-id>`。ID 本身不含縮圖與標籤，分享頁從物件儲存取回資料。
- 這個選項會改變「分享內容完全不離開裝置」的現有隱私承諾，必須明確 opt-in，分享前預覽素材與欄位；收到網址的人都可以讀取該分享物件。更新既有分享前要再次預覽並確認，提醒持有舊連結的人會看到更新後的內容。
- 分享包包含 sprite atlas 與小型 `manifest`；manifest 記錄版本、到期時間、允許公開的統計、每張卡片在 sprite 中的裁切座標／原始長寬比，以及使用者選擇公開的 tag。檢視頁將 atlas 的不同區域映射成獨立卡片，可重建 responsive wall、hover、tag 分區與燈光動畫；點卡片只能放大分享縮圖或顯示允許公開的 tag，不能開啟分享者本機原始檔。
- 每份分享只能包含一張 sprite atlas。先把縮圖縮放到互動檢視所需尺寸並壓縮；若一張 atlas 仍超過瀏覽器安全尺寸、檔案大小上限或可辨識度下限，不拆成多張、不建立短連結，改引導下載影片或封面圖。
- 每個相同網站來源的瀏覽器 profile 保留一個分享 ID。首次使用時產生隨機訪客 token，存入該網站來源的 `localStorage`；它與 IndexedDB 縮圖內容無關，不讀縮圖來辨識使用者。serverless function 將 token 的雜湊記入私有計數 JSON，第一次成功分享時分配 share ID；之後再次分享就更新同一份分享，沿用原短連結，不建立第二個 share ID。不上傳 IP、不做裝置指紋。這只能在 token 還留存於同一網站來源及瀏覽器 profile 時辨認；清除網站資料、使用無痕視窗、換 profile 或換裝置後，無法可靠辨識為同一個人。
- 更新沿用 share ID，但 atlas 使用新的版本路徑；新 atlas 上傳成功後才以條件式寫入更新穩定 manifest，讓短連結指向新版本。更新失敗時舊 manifest 和舊 atlas 保持可用；未被新 manifest 引用的舊 atlas 依 TTL 到期。更新成功後分享有效期從更新日重新計算 30 天。
- 偵測到 token 已有 share ID 時，在更新確認中保留原有的素材預覽、舊連結持有人會看到新版、分享期限與額度等提醒；另外加入次要 CTA：「關注創作者，給予鼓勵」。CTA 沿用首頁 footer 的 `.site-footer .social-link` 連結（目前為 Threads 與 Plurk），不另外維護一份社群網址；不點關注也能繼續更新分享。
- Vercel Blob 支援 `allowOverwrite`，但官方提醒 public Blob 的 CDN 與瀏覽器快取預設可能保存一個月，覆寫最長約需 60 秒才反映；因此採用版本化 atlas 路徑並只更新 manifest。穩定 manifest 設最低 60 秒 cache max age，條件式覆寫避免兩次更新互相蓋掉。[Vercel Blob 覆寫與快取](https://vercel.com/docs/vercel-blob) · [Public Blob caching](https://vercel.com/docs/vercel-blob/public-storage)
- 不存原 PDF／圖片、檔名、資料夾路徑、收藏 URL、未選取的 tag 或整份館藏 JSON。manifest 只保留重建分享視覺所需的最少欄位。
- MVP 可評估 30 天自動到期；畫面要顯示到期時間和「任何持有連結的人都能看見」提醒。分享已到期，或 manifest／任一必要 atlas 無法讀取時，顯示「分享內容無法讀取」錯誤畫面，並提供回首頁建立自己的織圖圖書館入口；不回退到使用者本機資料。
- 上傳需 serverless function／edge function 核發短效上傳授權；瀏覽器直接把 atlas 和 manifest 上傳至 public object storage。不可把長期寫入金鑰放在 `index.html` 或前端 JS。Vercel Blob 文件以伺服器端核發 client token／presigned URL 授權瀏覽器上傳。[Vercel Blob 瀏覽器上傳](https://vercel.com/docs/vercel-blob/using-blob-sdk)
- 加上請求大小上限、允許 MIME 類型、簡單速率限制與隨機不可猜 ID；服務端只接受已壓縮的圖片／分享摘要，不接受原始設計檔。
- MVP 不依 share ID 產生個人化 Open Graph 縮圖預覽；接收者點進頁面後由靜態 viewer 讀 manifest 與 sprite atlas、還原互動收藏牆。貼上的 URL 可同時加不含個資的 UTM 參數，統計其導流來源。
- **Vercel Hobby 免費額度（調查時官方列出的目前數字）**：Blob 每月平均儲存 1 GB、每月首 10 GB 傳輸、首 10,000 次 simple operations、首 2,000 次 advanced operations；Hobby 的函式每月含 1,000,000 次 invocation。超過 Hobby 限額可能暫停該功能，且需等使用額度週期恢復；不是可無限使用的免費方案。[Blob 費用與額度](https://vercel.com/docs/vercel-blob/usage-and-pricing) · [Functions 費用與額度](https://vercel.com/docs/functions/usage-and-pricing)
- 首次建立一份分享約需 atlas、manifest 上傳各 1 次，再加兩者 TTL 各 1 次，以及私有 JSON 計數器更新 1 次，共約 5 次 advanced operation；2,000 次額度理論上約 400 份首次建立／月，尚未扣掉其他 Blob 用量。每次更新仍會上傳新版 atlas、更新 manifest 與 TTL，因此也消耗額度；應依當月實際剩餘額度設定建立／更新共用的應用程式上限。
- 主線歷史計數器使用私有 Blob store 中一份不設 TTL 的 JSON，保存 `total`、`byMonth`、匿名訪客 token 雜湊到 share ID 的對應，以及已處理的建立事件 ID。首次成功建立時才增加 `total` 和當月數；更新既有 share ID 不算新分享，不增加建立總數。計數與訪客限制放在同一 JSON，避免重試重複計數或同一 token 建立多個 share ID。計數不設到期 TTL，不保存檔案資料、tag、縮圖、IP 或完整分享內容。
- 使用私有 Blob 並以 `useCache: false` 讀取最新 JSON 和 ETag，再以 `allowOverwrite: true` 加 `ifMatch: etag` 條件式覆寫；若 ETag 已變，重讀、重算並重試。Blob 沒有內建 `INCR`，這是應用程式以 ETag 實作的樂觀併發控制；已處理 ID 持續增加，因此適合此低分享量原型。[Vercel Blob 條件式寫入](https://vercel.com/docs/vercel-blob) · [私有 Blob 一致性讀取](https://vercel.com/docs/vercel-blob/private-storage)
- 達到應用程式設定的本月建立／更新共用上限時，立即停止建立或更新短連結；若 Vercel 免費額度已用完、服務拒絕上傳或額度狀態無法確認，也採相同處理。短片與封面圖下載仍可用。超過單張 atlas 容量時提示：「你的收藏很豐富，能看出你投入了許多心思。單張分享頁容量有限，可以下載短片或封面圖，繼續展示這些作品。」額度用完時提示：「本月免費分享連結額度已用完。你的回顧仍可下載成短片或封面圖，繼續和大家分享。」

此方式最接近「貼上網址就能看」，但需要 serverless／edge function 和遠端 object storage。自包含 hash 連結保留為小型替代方案，見 §10.1；KV／Redis 保留為未來計數方案，見 §10.3；PNG／影片下載不需要線上存放。

### 5.4 使用者流程

1. 每次完整進站並完成本機快取初始化後，顯示一次年度回顧功能提示彈窗；本次關閉後不再重複。如果 `allItems()` 有內容，主按鈕進入年度回顧；如果沒有內容，主按鈕呼叫現有「選擇資料夾」功能。資料夾選取成功後沿用現有 onboarding 狀態：尚未完成教學者照現有流程開始教學，已完成者直接使用網站，不額外強制重播。
2. 回顧自動整理統計與縮圖，不要求額外資料夾權限；若需要新縮圖則不在回顧中生成，交由 app 原本的重新整理流程處理。
3. 使用者瀏覽互動故事後選「製作分享素材」。
4. 分享預覽預設勾選回顧畫面顯示的全部安全縮圖、tag 與統計；使用者取消不想曝光的項目，再核對最終預覽。
5. 選影片或封面圖下載到本機；兩者都帶有網站名稱與網址或首頁 QR code。內容可放進單一 atlas 且當月免費額度仍可用時，提供「建立分享連結」或「更新這份分享」；更新前再次確認預覽，並提醒舊連結持有人會看到新內容。偵測到已有分享時，另顯示「關注創作者，給予鼓勵」次要 CTA，沿用 footer 現有社群連結；不影響更新。超出容量或額度用完時，引導使用者下載影片／封面圖分享。

---

## 6. 視覺參考如何轉譯

- [Noah Miles](https://noahmiles.framer.website/)：取用長頁面作品敘事、重複作品縮圖帶、段落節奏與明確收尾 CTA；避免把個人作品集內容或品牌視覺照搬。
- [Orbit Field](https://amirmushich.com/lab/orbit-field/)：取用「把圖片放進可操作的構圖空間」的方向；在本專案落成 tag 控制的縮圖場與燈光聚焦，不做複雜 3D 物理模擬。

---

## 7. 故事文案草案

- 開場：`這一年，你的圖書館增加了許多收藏，每一筆都是你的品味展現。`
- tag 區：`你還親手替每份收藏都仔細的加上了標籤。`
- 縮圖牆：`每一格，都是下一件作品的起點。` 此收藏牆是短連結頁、短片與封面圖的主要內容，預設呈現年度回顧中可分享的全部縮圖與標籤；使用者可在分享預覽取消不想公開的項目。
- 分享尾卡：`建立你的織圖圖書館`／`選一個本機資料夾，開始整理。`
- 私密性短句：`分享前先預覽你要公開的內容。下載素材留在你的裝置；限期分享連結會暫存你選擇的縮圖，並於一個月後刪除。`

文案避免「今年完成 X 件作品」等目前資料不足以證明的說法。

---

## 8. 驗收條件

- 能用目前載入的本機收藏產生年度快照；統計數量與 `allItems()`、`tagsOf()` 一致，不受一般畫廊篩選狀態影響。
- 有 tag 的收藏可選擇按 tag 分區；分區清楚、每項縮圖只出現一次，自動／手動 tag 樣式沿用現有規範。
- 不讀取原始 PDF／圖片；預設分享素材只使用快取縮圖 Blob 與本機繪製的文字／圖形。若使用限期互動分享，只上傳使用者確認過的縮小 sprite atlas 與最小 manifest，並於期限後一併刪除。
- 限期分享連結開啟後可重建逐張卡片的 tag 分區、hover／觸控檢視與燈光互動；分享已到期或 manifest／必要 atlas 無法讀取時，顯示錯誤畫面與回首頁建立織圖圖書館的入口。
- 每個 token 只對應一個穩定 share ID；再次分享更新該 share，不建立第二個 ID。新 atlas 成功上傳後才更新 manifest；更新失敗時舊分享仍可讀。首次建立才計入歷史分享總數。超過單張 atlas 容量、應用程式建立／更新月上限或 Blob 免費額度時，停止建立／更新並引導下載影片／封面圖。
- 偵測到既有分享時，更新流程保留全部既有預覽、隱私、到期與額度提醒，並額外提供關注創作者 CTA；CTA 沿用 footer Threads／Plurk 連結，不另造新網址，也不阻擋分享更新。
- 影片與封面 PNG 一律清楚標示網站名稱，並帶可讀網址或可掃描、指向首頁的 QR code。
- 影片畫面由固定時間軸產生；mousemove／拖曳只改互動畫面，不改變影片輸出。
- 分享前可逐項預覽並取消預設勾選的全部可分享縮圖、tag 與統計；檔名、路徑、URL 收藏網址、使用者名稱與真實檔案日期一律不輸出。
- 縮圖以各自自然寬高比等比例顯示，手機與桌面都能在單一視窗排入所有項目；不裁切、不拉伸。
- 桌面支援 hover 與鍵盤；手機支援觸控；reduced-motion 可關掉自動光效與卡片傾斜。
- MP4、WebM 與 PNG 的可用性按瀏覽器實測結果顯示，錄製失敗時不阻斷 PNG 匯出。
- 任何空收藏、缺少縮圖、部分 URL 縮圖不可安全繪製、使用者取消下載等狀況皆有明確回饋。

---

## 9. 尚待原型驗證

1. 目前目標 Chrome／Edge 組合實際支援哪些 `MediaRecorder` MP4／WebM MIME，輸出能否被常用社群順利上傳；若 MP4 不穩，第一版以 PNG + WebM，或延後影片匯出。
2. 大型收藏如何以自然寬高比在單視窗內穩定排滿；需用不同數量與長寬比組合調整排版演算法與最小可辨識尺寸。
3. 燈光閃爍模式、節奏、循環接點與輸出影片畫格頻率／畫質／大小上限。
4. 進站提示彈窗的文案、關閉狀態與是否允許「本次不再顯示」；MVP 每次完整進站顯示一次，本次關閉後不重複，並沿用現有資料夾選取與 onboarding 狀態。

---

## 10. 保留項目

以下想法保留作為後續選項，目前主線不依賴它們。

### 10.1 自包含小型分享連結（保留，需原型驗證）

不用資料庫也能分享一個可互動的靜態頁：把使用者選取的少量縮圖縮小後編成一份小型 payload，放到網站 URL 的 fragment，例如 `https://example.com/#share=<payload>`。固定網站仍由靜態主機提供；接收者瀏覽器載入同一份 app 後，JavaScript 從 `location.hash` 讀取 payload，還原分享卡片。

- fragment（`#` 之後的部分）不會隨一般 HTTP 請求送到網站伺服器，而由瀏覽器端頁面讀取；因此伺服器不必保存個人縮圖，也不需要為每位使用者建立路由。[MDN：URI fragment](https://developer.mozilla.org/en-US/docs/Web/URI/Reference/Fragment)
- 這不是把內容「藏」在網址。拿到完整連結的人就拿到 payload；使用者可以轉傳、複製或保存它。只允許已在預覽中勾選的縮圖與選擇輸出的摘要，禁止放入檔名、路徑、原始檔或完整 tag 清單。
- 只適合少量、低解析度的縮圖與簡短文字。base64 會增加資料體積；瀏覽器、聊天軟體與社群 app 對超長連結的處理不一致，因此不能承諾任何大小都能可靠貼上。RFC 9110 建議 HTTP 實作至少支援 8,000 octets 的 URI，但這不是所有瀏覽器或社群 app 的保證，而且 fragment 本身不會傳入 HTTP request。[RFC 9110 §2.3](https://www.rfc-editor.org/rfc/rfc9110.html#section-2.3)
- 分享 UI 必須顯示 payload 大小；超過經原型測試定下的上限時停用「複製分享連結」，引導使用限期物件分享或下載 PNG／影片。
- 網頁分享預覽仍是通用網站預覽：社群爬蟲向伺服器抓取頁面時拿不到 fragment，所以無法依 hash 中的個人縮圖產生 Open Graph 預覽；接收者點開連結後，頁面才顯示個人卡片。[Meta：分享連結與 Open Graph](https://developers.facebook.com/docs/sharing/webmasters/)

### 10.2 網站流量與使用統計（保留，部署確認後評估）

專案可在靜態主機上加入 hosted analytics script，不需自建資料庫。先確認正式網域實際部署在哪裡；`About.md` 記載 Vercel 已驗證可部署，但這不等於正式環境一定在 Vercel。

- 若正式站部署在 Vercel，Hobby 方案目前含每月 50,000 Web Analytics events 與一個月報表保存期；plain HTML 可直接加入 script。它適合估算 page views 與每日匿名訪客，不是跨裝置、跨日的終身獨立人數。[Vercel Analytics 額度](https://vercel.com/docs/analytics/limits-and-pricing) · [純 HTML 安裝方式](https://vercel.com/docs/analytics/quickstart)
- Vercel Hobby Web Analytics 不提供 custom events，因此不能直接用免費 analytics 事件可靠累計 `share_created`。頁面瀏覽仍可統計；主線以 §5.3 的私有 Blob JSON 計數器保留分享建立總數。若未來計數紀錄成長，可評估 §10.3 保留的 KV／Redis；只數尚未到期的 manifest 只能得到有效分享數。這些都是分享建立次數，不等於不重複的人數。
- Pro／Enterprise Vercel Web Analytics 才提供 custom events；若不升級，可評估 Cloudflare Web Analytics 或其他支援自訂事件的服務，但需重新核對方案、隱私與部署相容性。[Vercel custom events](https://vercel.com/docs/analytics/custom-events) · [Cloudflare Web Analytics](https://developers.cloudflare.com/web-analytics/about/)
- 所有自訂事件只能送固定事件名稱與粗略來源（例如 `share_method=blob`／`png`），不得送 tag、檔名、路徑、URL、縮圖、share payload 或 `location.hash`。自包含分享資料尤其不可加入 analytics event。
- 只在正式 HTTPS 網站啟用正式 analytics；排除 preview／本機 `file://`。這能記錄線上網站來訪者，但無法計算直接雙擊 `index.html` 的本機開啟次數，也無法知道使用者是否已把下載素材發到社群。
- 若只查看主機 HTTP request／access logs，能看請求量但不等於人數；資產請求、快取、爬蟲與同一人多次請求都會影響數字。作為流量概況即可，不能稱精確使用者數。

### 10.3 KV／Redis 計數方案與 Blob 分工（保留）

主線以 Blob 存 sprite atlas、manifest 和小型私有 JSON 計數器。若未來私有 JSON 因歷史計數紀錄增長而需要拆分，可用託管 KV／Redis 存小型計數、匿名訪客 token 雜湊與短期索引；圖片仍放 Blob。

| 選項 | 適合存什麼 | 本專案可能用途 | 主要限制 |
| --- | --- | --- | --- |
| Object storage（例如 Vercel Blob） | 圖片、影片與 JSON 檔案 | atlas、manifest、私有歷史計數 JSON；可用 URL 與 CDN 傳送素材並設定 TTL | 沒有內建原子 `INCR`；JSON 計數需用 ETag 條件式寫入、衝突重試與冪等 ID，紀錄會持續增長 |
| KV／Redis | 小型 key-value、計數器、短期索引 | 分享總數、月份計數、匿名訪客限制與速率限制 | 不適合存或傳送 atlas 圖片；加入 Redis 代表另接一個託管 key-value 資料庫 |

Vercel 已不再提供新建的 Vercel KV；新專案需從 Marketplace 選 Redis 整合，例如 Upstash Redis。[Vercel Redis 說明](https://vercel.com/docs/redis) Upstash Free 目前列出 250 MB、每月 10 GB bandwidth、500K commands，且每個免費帳戶一個資料庫；額度屬於 Upstash 方案，不是 Vercel Hobby Blob 額度。[Upstash Redis 方案](https://upstash.com/pricing/redis)

若改用 Redis，保留 `shares:total` 與 `shares:YYYY-MM`，只在 atlas 和 manifest 都成功上傳後以原子操作更新，使用 share ID 防止重試重複計數。這仍只表示分享包建立數，不代表獨立人數。決定改用前需重新核對服務方案、部署相容性與隱私做法。

