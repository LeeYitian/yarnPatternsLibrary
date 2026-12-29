# 織圖圖書館｜主題色系提案

## 原始設計系統

專案採 Academia／古典圖書館風格：Cormorant Garamond、Crimson Pro、Cinzel 與 Noto Serif TC 襯線字體；圓角固定 4px；以紙紋、館內光暈和稀疏花飾建立安靜、典藏感的畫廊氛圍。

原始版本只有深色模式。頁面底色是夜色墨綠（`#0a1614`、`#08120f`、`#0c1a15`），內文是柔白（`#e7f0ec`），互動色是柔綠（`#6dbd9f`），網址來源以柔藍（`#84b6d6`）區分。綠色用在按鈕、focus、hover 和本機來源標記；藍色只標示 URL 來源。

## 配色方向

明亮版改為「日光橘與鼠尾草」：以柔和亞麻黃白作底，將 `#FF9505` 集中用在主要操作與互動標記，並以深棕文字壓住亮橘的活潑感；網址來源維持鼠尾草綠。暗色版保留「苔墨與香檳金」，用暖金互動色承接現有圖書館夜色。

這個方向與纖維作品常見的自然白、奶油、燕麥、沙色、棕色相接；社群和品牌配色也常把這些中性色搭配綠色、藍色或柔和粉色。這裡取自然纖維底色和沉靜綠作為介面主色，讓縮圖中的織物本身繼續承擔豐富色彩。參考：[TOFT 羊駝毛線色票](https://www.toftuk.com/article_pages_colourchart3125.aspx)、[Lion Brand 毛線配色指南](https://www.lionbrand.com/community/blog/choose-yarn-color-combinations/)、[Woolyknit 社群作品回顧](https://www.woolyknit.com/blogs/news/our-favourite-woolyknits-of-2025-knitting-inspiration-for-2026)、[r/crochet 配色討論](https://www.reddit.com/r/crochet/comments/1f53769/how_do_we_feel_about_the_colors/)。這些是品牌色票、教學與社群討論的方向訊號，不是代表性民調。

## 主題色票

| 角色 | 明亮｜日光橘與鼠尾草 | 暗色｜苔墨與香檳金 | 用途 |
|---|---:|---:|---|
| `--bg1` 頁面 | `#F4F3E3` | `#171A16` | 頁面底色；柔和亞麻黃白／深苔墨 |
| `--bg2` 次底色 | `#EBEBD3` | `#1D201B` | 頁面漸層或區域底色 |
| `--card-solid` 卡片 | `#FFFDF3` | `#252820` | 卡片、對話框、選單實底 |
| `--ink` 主文字 | `#3B342B` | `#F0EADB` | 標題與主要內容 |
| `--muted` 次要文字 | `#766C5E` | `#B4AD9C` | 說明、次要標籤 |
| `--line` 邊框 | `#D4D3B7` | `#45483E` | 卡片、輸入框與分隔線 |
| `--accent` 互動色 | `#FF9505` | `#D4B06E` | 主按鈕、focus、hover、本機來源 |
| `--accent2` 網址來源 | `#496655` | `#9AB9A6` | URL badge、URL 卡片直條 |
| `--tag-bg` tag 底色 | `#E6D6C1` | `#90A6BB` | tag chip 底色，亮色採燕麥紙 |
| `--tag-bg-ink` tag 底上文字 | `#594332` | `#28251D` | tag chip 文字 |
| `--tag-ink` 一般 tag 文字 | `#594332` | `#B8C8D7` | 一般 tag 文字 |
| `--file-badge-bg` 檔案來源 | `#89622F` | `#D4B06E` | 檔案 badge、檔案卡片直條 |
| `--file-badge-ink` 檔案徽章文字 | `#FFFDF3` | `#28251D` | 檔案 badge 文字 |
| `--accent-ink` 互動色上的文字 | `#3B342B` | `#28251D` | 主按鈕文字與圖示 |

**明亮版的主體**由亞麻黃白、深棕和日光橘構成。橘色本身亮度高，不適合放在淺底上當小字；按鈕與橘色標記改用深棕字。暗色版的金色提高亮度，讓焦點、按鈕和標記在墨色底上清楚浮現。兩套主題沿用同一組語意變數，切換時不改元件角色。

## 可直接試用的 token 草案

```css
:root {
  color-scheme: light;
  --bg1: #F4F3E3;
  --bg2: #EBEBD3;
  --card-solid: #FFFDF3;
  --ink: #3B342B;
  --muted: #766C5E;
  --line: #D4D3B7;
  --accent: #FF9505;
  --accent2: #496655;
  --accent-ink: #3B342B;
}

[data-theme="dark"] {
  color-scheme: dark;
  --bg1: #171A16;
  --bg2: #1D201B;
  --card-solid: #252820;
  --ink: #F0EADB;
  --muted: #B4AD9C;
  --line: #45483E;
  --accent: #D4B06E;
  --accent2: #9AB9A6;
  --accent-ink: #28251D;
}
```

## 使用規則

- 主按鈕、鍵盤 focus 和一般 hover 沿用 `--accent`。本機檔案 badge 與卡片直條共用 `--file-badge-bg`，URL badge 與卡片直條共用 `--accent2`。亮色 tag 使用燕麥紙色，暗色 tag 維持藍灰色。
- 主按鈕文字改用 `--accent-ink`，讓亮橘底配深棕字、香檳金底配深墨字，都保有足夠對比。
- 縮圖保持原色。卡片框角與裝飾花邊採主題暖色加柔和模糊陰影，避免硬黑描邊壓過織圖內容；主要按鈕捲花在兩套主題都用高對比的 `--accent-ink`。
- 頁面背景保留原有柔和光暈，但改用各主題的 `--accent` 混色。亮色版減弱邊緣暈影，保持紙色明亮；暗色版保留館內光感。
- 新增網址按鈕的掃光和內側高光也隨主題換色：亮色用暖橘調，暗色用香檳金調。
- 字體、4px 圓角、卡片留白和動效沿用目前規範。
- 已套用至正式頁面：舊 tag 色、網址 badge、dialog 遮罩與主按鈕文字改接語意 token；頂欄主題鈕預設跟隨系統，使用者手動切換後保存偏好。

## 對比檢查

亮色標籤文字與底色對比約 6.49:1，檔案徽章約 5.35:1，連結徽章約 6.21:1。亮色網址色 `#496655`／區域底色 `#EBEBD3` 約 5.24:1。暗色檔案徽章使用 `#28251D`／`#D4B06E`，對比約 7.46:1。橘色與亞麻黃白直接相鄰時對比偏低，所以橘色不作淺底小字。
