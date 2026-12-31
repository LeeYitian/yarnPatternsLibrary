# Design Style — Yarn Patterns Library

> 全站視覺與設計規範的單一真相來源。整合自原本 `About.md` §7、§11 視覺條目，與已併入的舊 `FLOURISH.md` 花飾系統。
> **改視覺前先讀這份**。給接手的開發者 ／ AI agent。

---

## 0. 一句話總結

Academia ／ 古典學院風（圖書館 ／ 古籍手稿氛圍），支援系統預設的亮色與暗色主題。三套襯線字體、4px 圓角、`ease-out` 沉穩動效，裝飾花邊使用主題暖金色 SVG 遮罩與柔焦陰影。**禁用** `backdrop-filter` 與 CSS `filter`。

---

## 1. 硬限制（先讀，違反這幾條會破壞既有設計）

- **只支援 Chrome ／ Edge**（File System Access API 限定）。
- **主題預設跟隨系統**：沒有手動偏好時用 `prefers-color-scheme`，使用者手動切換後保存於 `localStorage`；語意色由 `:root` 與 `:root[data-theme="dark"]` 定義。
- **不要在任何元素上用 `backdrop-filter` 或 CSS `filter`**（卡片、對話框、燈箱、toast、spotlight 一律禁）。陰影走 `box-shadow` 或 SVG 內建柔焦陰影。原因：弱 GPU 大量卡片捲動會閃動（`About.md` §4、§9）。
- **不要把襯線字體換成 sans-serif**。
- **不要加回**：封面拱頂圓弧 `--arch`、sepia 濾鏡、毛玻璃 `.label`。
- **裝飾花邊使用主題暖色**：亮色採偏金橘、暗色採香檳金，搭配柔焦陰影，不畫硬黑描邊。
- 大量卡片場景**不重建 DOM**：卡片只在 `ensureCards()` 建一次，視覺切換走節點搬移。

---

## 2. 配色

色階定義在 `:root`（亮色預設）與 `:root[data-theme="dark"]`：

| 變數 | 亮色｜日光橘與鼠尾草 | 暗色｜苔墨與香檳金 | 角色 |
|---|---:|---:|---|
| `--bg1` | `#F4F3E3` | `#171A16` | 頁面底色 |
| `--bg2` | `#EBEBD3` | `#1D201B` | 漸層次底色 |
| `--card-solid` | `#FFFDF3` | `#252820` | 卡片、對話框、選單底色 |
| `--ink` | `#3B342B` | `#F0EADB` | 主文字 |
| `--muted` | `#766C5E` | `#B4AD9C` | 次要文字 |
| `--line` | `#D4D3B7` | `#45483E` | 邊框 ／ 分隔線 |
| `--accent` | `#FF9505` | `#D4B06E` | 互動色、focus、hover 邊框 |
| `--accent2` | `#496655` | `#9AB9A6` | URL 來源徽章與直條 |
| `--tag-bg` | `#E6D6C1` | `#90A6BB` | tag 實心底色 |
| `--tag-bg-ink` | `#594332` | `#28251D` | tag 實心底上的文字 |
| `--tag-ink` | `#594332` | `#B8C8D7` | 一般 tag 文字 |
| `--accent-ink` | `#3B342B` | `#28251D` | 互動色底上的文字與圖示 |
| `--accent-text` | `#3B342B` | `#D4B06E` | 中性底上的互動文字 |
| `--file-badge-bg` | `#89622F` | `#D4B06E` | PDF ／ 圖片類型徽章與直條 |
| `--file-badge-ink` | `#FFFDF3` | `#28251D` | 檔案類型徽章文字 |

**底圖**：`body` 用多層 `radial-gradient`（館內燈光光暈）+ `linear-gradient(165deg, --bg1 → --bg2 → --bg3)`，`background-attachment: fixed`（捲動時背景固定）。

**互動色與來源色**：`--accent` 是全站互動色；`--accent2` 標記 URL 來源；`--tag-bg` 和 `--tag-ink` 專用於 tag。亮色採燕麥紙標籤，暗色維持藍灰標籤。

---

## 3. 字體

三套襯線，全走 CSS 變數，中文一律 `Noto Serif TC` 接手。**不要換 sans-serif**。

| 變數 | 字體 fallback | 用途 |
|---|---|---|
| `--font-head` | Cormorant Garamond → Noto Serif TC → Microsoft JhengHei | 標題 `h1` ／ `h2` ／ 燈箱標題 ／ 對話框標題 |
| `--font-body` | Crimson Pro → Noto Serif TC → Microsoft JhengHei | 內文、搜尋框 |
| `--font-disp` | Cinzel → Noto Serif TC → Microsoft JhengHei | 標籤 ／ 顯示用，大寫 + 寬字距：`#status`、`.btn` 小標、類型 badge、dock 標籤、模式徽章 |

---

## 4. 排版

- **頁面左右留白用 `--gutter`**：桌面 `clamp(20px, 7vw, 112px)`、手機 `16px`。`header` 與 `main` 左右內距共用，內容往內縮、兩側空出來放 `.dock`。
- **圓角一律 `4px`**，不用膠囊 ／ 大圓角。
- 主要按鈕使用 `--accent` 底色與 `--accent-ink` 文字，捲花使用相同高對比色。

---

## 5. 氛圍覆蓋層

兩層全域裝飾，皆 `position: fixed`、`pointer-events: none`、`z-index: 40`：

- `body::before`：紙張紋理（SVG noise、`opacity .035`、`mix-blend-mode: overlay`）
- `body::after`：暈影（中央透明、邊緣壓暗）

**z-index 排序**：覆蓋層 z 40 → 燈箱 z 50（不受紋理 ／ 暈影影響） → onboarding 遮罩 z 60、鏤空 + 氣泡 z 61。

---

## 6. 動效

統一 `ease-out`、沉穩、不彈跳。時長分四級：

| 變數 | 值 | 用途 |
|---|---|---|
| `--t-fast` | `150ms` | hover、退場 |
| `--t-base` | `300ms` | 進場、步驟切換 |
| `--t-slow` | `500ms` | 較戲劇性的進場（如升版 toast） |
| `--t-drama` | `700ms` | 燈箱、整頁切換 |

- **`prefers-reduced-motion`** 全尊重，動畫關掉時直接切換、不過渡。
- **鍵盤 focus**：主題互動色雙層 `box-shadow` 環（`0 0 0 2px var(--bg1), 0 0 0 4px var(--accent)`）。

---

## 7. 元件規範

### 7.1 按鈕

- `.btn`：邊框 `1px solid var(--line)`、背景 `var(--card)`、Cinzel 大寫小標、4px 圓角。hover 用主題互動色邊框與可讀文字色。
- `.btn.primary`：`--accent` 底色與 `--accent-ink` 文字。**搭配 `--swash` 捲花**（左右對稱鏡像，§8）。只用在文字主按鈕（如「選擇資料夾」「開啟檔案」「我知道了」）。`icon`-only 鈕、dock 鈕、設定選單項目**不加** `--swash`。
- `.btn.icon`：icon-only，無 `--swash`。
- **`#addUrlBtn`（新增網址）**：頂欄唯一視覺主張——primary 互動色 + icon + 文字 + 呼吸光暈（`@keyframes addGlow`，hover 停）。**刻意移除主按鈕捲花** `--swash`，避免與 icon 打架。
- 掃光色與按鈕內側高光使用主題變數：亮色採暖橘反光，暗色採香檳金反光。
- **`#themeBtn`**：緊接幻燈片按鈕；首次載入依系統偏好，手動切換會保存偏好。

### 7.2 卡片（畫廊）

- `.card` 是「襯紙裱框」：4px 圓角、`padding: 7px` 把封面框住。
- 封面 `.thumb`：**方形（2px 圓角）、全彩**。hover 只做輕微放大。
- 對角花飾：`.card::before / ::after` 用 `--sprig`，只長**左上 + 右下**兩角（§8 稀疏原則）。
- 封面內襯線：`.thumb::after` `inset 0 0 0 1px rgba(255,255,255,.16)`（裱框襯紙的內緣）。
- 底部 `.label`：**多段柔和線性漸層**（不再毛玻璃）+ 來源色直條；本機檔案用 `--file-badge-bg`，URL 用 `--accent2`，不隨 tag 改色。
- 類型 badge（PDF ／ JPG ／ 連結）：右上角 Cinzel 鐫刻小標；PDF ／ 圖片使用中性石色，URL 用 `--accent2`。

⚠️ **`.label` 已改線性漸層、不再毛玻璃**——為了避免大量卡片捲動時在弱 GPU 上閃動。**不要再把 `backdrop-filter` 加回 `.label`**。

### 7.3 燈箱

- 遮罩：使用較深的 `--viewer-mask`，隨主題調整。**不用毛玻璃**（避免閃動）。
- `.frame` 四角花飾：`--sprig`，56px、`opacity .96`（§8）。
- 頁碼、左右切換、關閉鈕是次要控制：使用主題化深色半透明底與淡邊框；左右切換和關閉鈕維持圓形，hover 只帶輕微主題暖色。讓主圖和「開啟檔案」主按鈕保留視覺焦點。
- `.frame` 內襯線：`box-shadow: ..., inset 0 0 0 1px rgba(255,255,255,.14)`。
- 標題 `.cap .t`：Cormorant 襯線。
- 圖與標題間有 `.ornate-divider`：線條由中央主題色柔和淡出，中央 ❧ 使用 `--sprig-color`，在深色遮罩上保持可見。
- z-index：**`50`**。

### 7.4 對話框 ／ 確認框

涵蓋：onboarding A 模式對話框、URL 新增 ／ 編輯對話框、刪除確認框、更換資料夾確認框。

- 寬度：桌面約 `480px`、手機左右各留邊 `16px`。
- 圓角 `4px`、邊框 `1px solid var(--line)`、背景 `var(--card-solid)`。
- 遮罩沿用燈箱配色 `--overlay-mask`。
- 四角花飾用 `--sprig`，**只長對角兩處**（§8 稀疏原則）。
- 標題 Cormorant、內文 Crimson Pro。
- 主按鈕 `.btn.primary`（`--accent` + `--swash`），次要鈕 `.btn`。
- ⚠️ **對話框、遮罩、卡片、toast 一律不用 `backdrop-filter`**。

### 7.5 Toast

- 非阻斷、底部滑入（升版 toast 例外：頂部中央下滑）。
- 警示用琥珀左框。
- 小字 Cinzel。
- **不用 `backdrop-filter`**。

### 7.6 時間軸版面

- `.grid.mode-timeline` 左側 `::before` 畫垂直線。
- 每個 `.tl-month` 用 `::before` 在線上點一個主題色圓點（外圈帶光暈）。
- 月份標題 `.tl-label` 用 Cormorant 襯線。
- 卡片放 `.tl-grid`（沿用 `--min` ／ `--ar` ／ `--pos` 變數，§9）。

### 7.7 頂欄

- `header position: sticky`，捲動方向控制 `.nav-hidden`（`translateY(-100%)`）收合。
- 標題 `h1` 用 Cormorant。
- 手機版 `flex-wrap` 成兩行（搜尋自己一行、幻燈片 + 設定一行）。

### 7.8 Dock（側邊浮動按鈕）

- `position: fixed` 靠右**垂直置中**（手機版同樣置中、按鈕縮小）。
- 4px 方塊「icon + Cinzel 小標籤」。
- 目前三顆：「檢視大小」「排序」「來源篩選」。

### 7.9 首頁說明（重點裝飾區）

- Cinzel overline「Bibliotheca Textilis」。
- 華麗分隔線（中央 ❧ 字符）。
- `.why` 卡片四角花飾（`::before / ::after` 畫角框）。
- 首段首字下沉（`.why p:first-of-type::first-letter`，主題互動文字色）。

### 7.10 URL 收藏視覺

- URL 用 `--accent2`（badge「連結」與 `.label` 直條）和本機 `--file-badge-bg` 做來源區隔。
- `--accent` 仍是全站互動色。
- 頂欄「新增網址」鈕：見 §7.1。
- `.card-actions`（編輯 ／ 刪除）hover 浮出。

### 7.11 Spotlight 氣泡（onboarding B 模式專用）

詳細互動規範見 `onboarding-spec.md` §3.1，視覺要點：

- 氣泡寬約 `320px`，4px 圓角、邊框 `1px solid var(--line)`、背景同對話框（§7.4）。
- 指向目標元件的 `8px` 三角形小箭頭，顏色同氣泡背景。
- 互動步驟周圍呼吸光暈：`box-shadow: 0 0 0 3px color-mix(in srgb, var(--accent) 28%, transparent)`，配合 `@keyframes` 緩呼吸。
- 鏤空走大遮罩 + 反向 inset `box-shadow`，**不用 `clip-path`**。
- 模式徽章（「👀 看過就好」「🖱 換你試試」）：`var(--font-disp)`、`12px`、`letter-spacing: .15em`，底色 `color-mix(in srgb, var(--accent) 16%, transparent)`，圓角 `4px`。
- z-index：遮罩 60、鏤空 + 氣泡 61。

---

## 8. 花飾系統（Flourish）

> 整段自原 `FLOURISH.md` 收錄。配 `spec/flourish-preview.html`（Chrome 打開，含卡片在「淺底 ／ 深色 ／ 中綠」三種縮圖上的對照）對校視覺。

### 8.1 設計決策（先讀，避免「修壞」）

1. **框角用 SVG 遮罩搭配 `--sprig-color` 和內建柔焦陰影**。SVG 以 `feDropShadow` 軟化輪廓，顏色跟主題變化，不加硬黑描邊。
   - 為什麼不用 CSS `filter: drop-shadow`：柔影已烤進 SVG，**不需要即時 `filter`**，避免效能顧慮（§1）。
2. **顏色：框角花邊使用 `--sprig-color`；按鈕捲花使用 `--accent-ink`**，確保在亮橘和香檳金按鈕上都清楚可讀。卡片來源直條分別使用 `--file-badge-bg` ／ `--accent2`；hover 邊框與 focus 環使用主題互動色。
3. **稀疏原則：角落長幾個就好**。卡片只長**左上 + 右下**兩角，不是四角全長。
4. **形狀語言**：參考古典框角（捲軸掃尾 + 角落小寶石菱形 + 內側四角閃星）。右下 ／ 右側用 `rotate(180deg)` 或 `scaleX(-1)` 鏡像。
5. **效能**：花邊只用 `background-image` ／ `box-shadow`，**絕不用 `backdrop-filter` 或 CSS `filter`**（§1）。

### 8.2 硬限制

- SVG data-URI 內用**單引號**屬性、外層 `url("...")` 用雙引號；顏色只用 `white` ／ `rgba(...)`，**不要出現 `#`**。
- 若搬到別的環境花邊不顯示，先把 SVG 內 `<` → `%3C`、`>` → `%3E` 編碼再試。
- 不改 JS；卡片仍只在 `ensureCards()` 建一次，花邊全靠 CSS 偽元素。
- 框角細節在**極小尺寸**會糊；compact 卡用較小尺寸即可，不必追求每根線都清楚。

### 8.3 套進 `index.html` 的程式碼

#### 8.3.1 `:root` 新增兩個變數

```css
/* 框角圖形用白色 SVG 遮罩，柔影由 SVG filter 烤入；顯示色由主題 token 控制。 */
--sprig: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 60 60' fill='none' stroke-linecap='round' stroke-linejoin='round'><filter id='s' x='-60%' y='-60%' width='220%' height='220%'><feDropShadow dx='0' dy='1' stdDeviation='1.35' flood-color='rgba(36,31,25,.32)'/></filter><g filter='url(%23s)'><g stroke='white' stroke-width='1.8'><path d='M31 10 C 21 9 13 10 11 16 C 10 19 12 21 14.5 20 C 17 19 16.5 16 14 16.5'/><path d='M10 31 C 9 21 10 13 16 11 C 19 10 21 12 20 14.5 C 19 17 16 16.5 16.5 14'/></g><path d='M11 5 C 11.6 9 12 9.4 16 11 C 12 12.6 11.6 13 11 17 C 10.4 13 10 12.6 6 11 C 10 9.4 10.4 9 11 5 Z' fill='white'/><path d='M33 28 C 33.5 31 34 31.5 37 32 C 34 32.5 33.5 33 33 36 C 32.5 33 32 32.5 29 32 C 32 31.5 32.5 31 33 28 Z' fill='white'/></g></svg>");
--sprig-color: color-mix(in srgb, var(--accent) 70%, #F0D56E 30%);
/* 按鈕捲花：白色 mask 幾何，使用 --accent-ink 著色。 */
--swash: url("data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 44 16' fill='none' stroke-linecap='round' stroke-linejoin='round'><path d='M42 8 C 31 7 24 11 16 9 C 9 7.4 6 4 9.5 3 C 13 2 13 7 8 7.6' stroke='white' stroke-width='1.4'/><path d='M5 3.5 C 5.4 6.2 6 6.6 8.6 7.6 C 6 8.6 5.4 9 5 11.6 C 4.6 9 4 8.6 1.4 7.6 C 4 6.6 4.6 6.2 5 3.5 Z' fill='white'/></svg>");
```

#### 8.3.2 卡片：內襯線 + 對角框角（貼在 `.card:hover { ... }` 之後）

```css
/* 封面內襯線：白色極淡（裱框襯紙的內緣，呼應白花邊） */
.thumb::after {
  content: ""; position: absolute; inset: 0; pointer-events: none; z-index: 1; border-radius: 2px;
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.16);
}
/* 對角框角線條：只長左上 + 右下 */
.card::before, .card::after {
  content: ""; position: absolute; width: 32px; height: 32px; z-index: 3; pointer-events: none;
  -webkit-mask: var(--sprig) center / contain no-repeat; mask: var(--sprig) center / contain no-repeat;
  background: var(--sprig-color);
  opacity: .82; transition: opacity var(--t-base) ease-out;
}
.card::before { top: 4px; left: 4px; }
.card::after  { bottom: 4px; right: 4px; transform: rotate(180deg); }
.card:hover::before, .card:hover::after { opacity: 1; }
.grid.size-compact .card::before, .grid.size-compact .card::after { width: 26px; height: 26px; }
```

#### 8.3.3 主按鈕花押（貼在 `.btn.primary:hover { ... }` 之後）

```css
.btn.primary { position: relative; }
.btn.primary::before, .btn.primary::after {
  content: ""; width: 24px; height: 11px; display: inline-block; vertical-align: middle;
  -webkit-mask: var(--swash) center / contain no-repeat; mask: var(--swash) center / contain no-repeat;
  background: var(--accent-ink); opacity: .92;
}
.btn.primary::before { margin-right: 10px; }
.btn.primary::after  { margin-left: 10px; transform: scaleX(-1); }
@media (max-width: 600px) {
  .btn.primary::before, .btn.primary::after { width: 22px; }
}
```

> 只加在文字主按鈕（如「選擇資料夾」「開啟檔案」「我知道了」）。icon 鈕、dock 鈕、設定選單項目、`#addUrlBtn` **不要加**（§7.1 例外）。

#### 8.3.4 燈箱框內襯線（改一行）

`.stage .frame` 的 `box-shadow: var(--shadow-lg);` → 改成：

```css
box-shadow: var(--shadow-lg), inset 0 0 0 1px rgba(255,255,255,.14);
```

#### 8.3.5 燈箱四角（整段替換）

```css
.stage .frame::before, .stage .frame::after {
  content: ""; position: absolute; width: 56px; height: 56px; pointer-events: none; z-index: 3;
  -webkit-mask: var(--sprig) center / contain no-repeat; mask: var(--sprig) center / contain no-repeat;
  background: var(--sprig-color); opacity: .96;
}
.stage .frame::before { top: 6px; left: 6px; }
.stage .frame::after  { bottom: 6px; right: 6px; transform: rotate(180deg); }
```

#### 8.3.6 燈箱華麗分隔線

HTML（`#viewer` 的 `.stage` 內，`.frame` 與 `.cap` 中間）：

```html
<div class="frame"><img id="vImg" alt=""></div>
<div class="ornate-divider" aria-hidden="true"></div>   <!-- ← 新增 -->
<div class="cap"><div class="t" id="vTitle"></div></div>
```

CSS：

```css
.stage .ornate-divider { width: 180px; margin: 4px auto 0; }
.stage .ornate-divider::before { background: transparent; padding: 0 10px; }
```

### 8.4 視覺規格表

| 位置 | 選擇器 | 尺寸 | opacity（靜置 ／ hover） | 樣式 |
| --- | --- | --- | --- | --- |
| 卡片對角框角 | `.card::before / ::after` | 32px（compact 26px） | .82 ／ 1 | 主題暖色 + 柔焦陰影（`--sprig`） |
| 卡片封面內襯線 | `.thumb::after` | inset 1px | 固定 | 白 16% |
| 燈箱四角框角 | `.stage .frame::before / ::after` | 56px | .96 ／ — | 主題暖色 + 柔焦陰影（`--sprig`） |
| 燈箱框內襯線 | `.stage .frame` box-shadow | inset 1px | 固定 | 白 14% |
| 按鈕花押 | `.btn.primary::before / ::after` | 28×11px，手機 22×11px | .92 ／ — | 年度回顧花飾（`--swash`） |
| 對話框四角 | `.dialog::before / ::after` | 40 ～ 48px | .9 ／ — | 主題暖色 + 柔焦陰影（`--sprig`） |

擺放：框角朝中心生長；右下 ／ 右側用 `rotate(180deg)` 或 `scaleX(-1)` 鏡像。

### 8.5 可調旋鈕與變體

- **整體濃淡**：改各處 `opacity`。
- **想更輕**：卡片 `opacity` 調低；或靜置設低、hover 才 1。
- **柔影強度**：調整 `feDropShadow` 的 `stdDeviation` 和 `flood-color` alpha，保持陰影柔和、不形成黑框。
- 框角使用 `--sprig-color` 加柔影；按鈕捲花透過 `mask` 取 `--accent-ink`，配合兩套主題維持對比。
- **加細節**：在 `--sprig` 的柔影群組中加入白色 `<path>` 即可。

### 8.6 套用步驟（給 AI agent）

1. 開 `flourish-preview.html` 確認目標視覺（特別看三種縮圖對照）。
2. 依 §8.3.1 ～ §8.3.6 套進 `index.html`（§8.3.4、§8.3.5 是「改既有」，其餘新增）。
3. 不動任何 JS、不動 `ensureCards()` 的 DOM。
4. 自我檢查 §8.7。

### 8.7 驗收條件

- [ ] 卡片左上、右下出現主題暖色框角符號（捲軸 + 角寶石 + 閃星）；hover 變亮；其餘兩角留白。
- [ ] 暖色框角在**淺底織圖**與**深色照片**縮圖上**都清楚可讀**（靠 SVG 柔焦陰影）。
- [ ] 卡片封面有一圈極淡白色內襯線。
- [ ] 「選擇資料夾」「開啟檔案」兩側與年度回顧使用相同花飾，左右對稱鏡像。
- [ ] 燈箱四角是框角線條（非 L 形直角），框內有白襯線，圖與標題間有 ❧ 分隔線。
- [ ] 對話框 ／ 確認框對角兩處有主題暖色框角。
- [ ] 大量卡片捲動不閃動（沒人偷加 `backdrop-filter` ／ `filter`）。
- [ ] 雙擊 `index.html`（`file://`）仍可正常開啟、選資料夾、產生封面。

---

## 9. 封面裁切比例（`--ar`）

- 寬大 = `16/9`（寬版裁切，`object-fit: cover` 不變形只顯示局部）。
- 標準 ／ 緊湊 = `1/1`（正方形裁切）。
- `--pos` 控制裁切焦點（預設 `center 32%`，偏上以對到封面主照片）。

---

## 10. 禁忌一覽（不要做的事）

- 主題預設跟隨系統；手動選擇保存後才固定使用者偏好。
- 不要把襯線字體換成 sans-serif。
- 不要加回封面拱頂圓弧（`--arch`）或 sepia 濾鏡。
- 不要把毛玻璃 `backdrop-filter` 加回 `.label`、卡片本體、對話框、toast、燈箱。
- 不要在任何元素上用 CSS `filter`（陰影走 `box-shadow` 或 SVG 內建柔影）。
- 裝飾框角使用主題暖色；互動色與來源色一律使用語意 token。
- 不要四角全長、不要把花邊 `opacity` 拉到刺眼——稀疏與克制是設計意圖。
- 不要在 `ensureCards()` 之外重建卡片 DOM。
- 不要把點陣 clipart 直接包進專案。
- hover 邊框 ／ focus 環沿用主題互動色；`.label` 直條沿用本機檔案或 URL 來源色，不隨 tag 改變。
