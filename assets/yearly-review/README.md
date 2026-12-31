# 年度回顧插圖

封面和卡片採透明背景，亮色與暗色共用。插圖保留物件內部的水彩明暗，外側不加投影。年份、統計值、按鈕文字與 QR Code 由頁面或匯出流程繪製。

## 封面與操作元件

| 素材 | 尺寸 | 使用方式 |
| --- | --- | --- |
| `cover-desktop-textured.webp` | 1110 × 900 | 桌面與手機共用同一張厚冊插圖，依 370 ∶ 300 等比顯示。寬度 ≤ 600 px 時靠右，左緣漸淡，讓標題疊在前方。 |
| `card-items.webp` | 768 × 768 | 年度項目用的織圖紙，卡片翻到來源面時隱藏。 |
| `card-manual-tags.webp` | 768 × 768 | 手動標籤用的玫瑰木鋼筆。紙張下緣與右緣貼齊卡片。 |
| `card-top-tag.webp` | 768 × 768 | 最常用標籤用的雙吊牌。標籤名稱換行時可縮小插圖。 |
| `button-flourish.svg` | viewBox 84 × 32 | 全站文字主按鈕共用這張星芒花飾，以背景圖呈現，右側水平鏡射。 |

三張卡片的圖案都靠右下角等比放置，可從卡片短邊的 85% 開始調整。左上方留給標題與統計值。按鈕花飾建議每側寬 28 px，窄版 22 px。

## 分享模板

| 比例 | 尺寸 | 亮色成品 | 暗色成品 |
| --- | --- | --- | --- |
| 直式 9∶16 | 1080 × 1920 | [portrait-light.png](templates/portrait-light.png) | [portrait-dark.png](templates/portrait-dark.png) |
| 方形 1∶1 | 1080 × 1080 | [square-light.png](templates/square-light.png) | [square-dark.png](templates/square-dark.png) |

PNG 已含底色、毛線球、線尾和邊框，可直接當作底圖。兩種比例都保留底部 188 px 給品牌資訊與兩個 111 × 111 px 的 QR Code。更換毛線圖、圖框或 QR Code 後，執行 `node assets/yearly-review/sync-local-assets.cjs` 同步本機開啟時使用的備援素材。

要獨立控制圖層時，在相同尺寸的畫布上依序鋪底色（亮色 `#FFFDF3`、暗色 `#252820`）、`templates/layers/{比例}-yarn.webp` 和 `templates/layers/{比例}-frame.svg`。比例用 `portrait` 或 `square`。兩個透明圖層都從左上角對齊全幅畫布，最後再放內容。
