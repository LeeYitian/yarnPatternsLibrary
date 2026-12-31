/* =====================================================================
   review-poster.js — 分享預覽與輸出共用同一張 1080px 畫布
   右下品牌區只畫在輸出副本。縮圖只取自 review-wall.js 解碼過的快取。
   ===================================================================== */
const reviewPoster = $("reviewPoster");
const reviewBrandHeight = 188;
const reviewWebsite = document.querySelector('link[rel="canonical"]').href;
const reviewThreads = siteFooter.querySelector('.social-link[href*="threads.com/"]').href;
const reviewArt = new Map();
let reviewLocalScript;

function loadReviewLocalArt() {
  // file:// 的圖片直接畫到 Canvas 會讓 toBlob() 失敗。只在離線版首次預覽載入備援。
  return reviewLocalScript ||= new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "assets/yearly-review/local-assets.js";
    script.onload = resolve;
    script.onerror = () => { reviewLocalScript = null; reject(new Error("年度素材載入失敗")); };
    document.head.appendChild(script);
  });
}
async function reviewImage(file) {
  if (location.protocol === "file:") await loadReviewLocalArt();
  if (!reviewArt.has(file)) {
    const img = new Image();
    img.src = window.reviewLocalAssets?.[file] || (file === "favicon.png" ? file : "assets/" + file);
    reviewArt.set(file, img.decode().then(() => img).catch(e => { reviewArt.delete(file); throw e; }));
  }
  return reviewArt.get(file);
}

const reviewFont = (size, bold) => `${bold ? 600 : 400} ${size}px "Cormorant Garamond", "Noto Serif TC", "Microsoft JhengHei", serif`;
function reviewLabel(ctx, text, x, y, size, width, bold = false) {
  ctx.font = reviewFont(size, bold);
  const measured = ctx.measureText(text).width;
  if (measured > width) {
    ctx.font = reviewFont(Math.max(size * .68, size * width / measured), bold);
    const chars = Array.from(text);
    if (ctx.measureText(text).width > width) {
      let end = Math.min(chars.length, Math.ceil(width / size * 5));
      while (end && ctx.measureText(chars.slice(0, end).join("") + "…").width > width) end--;
      text = chars.slice(0, end).join("") + "…";
    }
  }
  ctx.fillText(text, x, y, width);
}

function drawReviewStats(ctx, stats, top, bottom, numeric) {
  if (!stats.length) return;
  const row = (values, y, size) => {
    const w = 820 / values.length;
    values.forEach(({ value, label }, i) => {
      const x = 130 + w * (i + .5);
      reviewLabel(ctx, value, x, y, size, w - 24, true);
      reviewLabel(ctx, label, x, y + size * .58 + 32, 38, w - 12);
      if (i) {
        ctx.fillStyle = "#ba9877";
        ctx.fillRect(x - w / 2, y - size / 2, 2, size + 52);
        ctx.fillStyle = "#45382d";
      }
    });
  };
  if (numeric) {
    const h = bottom - top;
    row(stats.slice(0, 1), top + h * (stats.length > 1 ? .25 : .42), Math.min(294, h * .31));
    if (stats.length > 1) row(stats.slice(1), top + h * .72, Math.min(132, h * .16));
    return;
  }
  // 依字寬分配單行空間，只在已選的統計之間畫分隔線。
  const gap = 32, available = 850 - gap * (stats.length - 1);
  ctx.font = reviewFont(38, true);
  const widths = stats.map(s => ctx.measureText(s.summary).width);
  const total = widths.reduce((sum, w) => sum + w, 0);
  const scale = Math.max(.72, Math.min(1, available / total));
  let left = 115 + Math.max(0, available - total * scale) / 2;
  stats.forEach((s, i) => {
    if (i) ctx.fillRect(Math.round(left - gap / 2), top + 16, 2, 32);
    const w = Math.min(widths[i] * scale, 965 - left);
    reviewLabel(ctx, s.summary, left + w / 2, top + 32, 38 * scale, w, true);
    left += w + gap;
  });
}

async function paintReviewPoster(selection) {
  const ratio = selection.square ? "square" : "portrait";
  const path = "yearly-review/templates/layers/" + ratio;
  const [yarn, frame] = await Promise.all([reviewImage(path + "-yarn.webp"), reviewImage(path + "-frame.svg")]);
  if (reviewSelection !== selection) return;
  const h = selection.square ? 1080 : 1920;
  reviewPoster.height = h;
  const ctx = reviewPoster.getContext("2d");
  ctx.fillStyle = "#fffdf3";
  ctx.fillRect(0, 0, 1080, h);
  ctx.drawImage(yarn, 0, 0);
  ctx.drawImage(frame, 0, 0);
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#45382d";
  const titleY = selection.square ? 97 : 134;
  reviewLabel(ctx, "2 0 2 6   ·   Y E A R   I N   Y A R N", 540, titleY, 31, 850, true);
  reviewLabel(ctx, "我的織圖圖書館", 540, titleY + 72, 60, 850, true);
  const top = titleY + 122, bottom = h - reviewBrandHeight;
  drawReviewStats(ctx, selection.stats, top, bottom, !selection.items.length);
  const y = top + (selection.stats.length ? 86 : 0);
  const groups = reviewGroups(selection.items, selection.grouped);
  const boxes = reviewLayout(groups, 836, bottom - y, 44);
  const order = new Map(reviewSnapshot.tags.map((tag, i) => [tag.key, i]));
  const tiles = [];
  boxes.forEach(box => {
    const left = 122 + box.x, start = y + box.y;
    const lightBounds = { x: left, y: start + box.head, w: box.w, h: box.h - box.head };
    if (box.head) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(left, start, box.w, box.head);
      ctx.clip();
      reviewLabel(ctx, box.group.display, left + box.w / 2, start + box.head / 2,
        Math.min(32, box.head * .78), box.w * .94, true);
      ctx.restore();
    }
    for (const t of box.tiles) {
      const x = left + t.x, y = start + box.head + t.y;
      ctx.drawImage(t.it.image, x, y, t.w, t.h);
      const phase = reviewLightPhase(t.it, selection.grouped ? box.group : null, order);
      tiles.push({ x, y, w: t.w, h: t.h, phase, lightBounds });
    }
  });
  return tiles;
}

// QR 含白邊共 37 模組，每模組 3px，避免縮放模糊。
async function reviewOutputCanvas() {
  const [home, threads] = await Promise.all([reviewImage("year-review-home-qr.svg"), reviewImage("year-review-threads-qr.svg")]);
  const canvas = document.createElement("canvas");
  canvas.width = reviewPoster.width;
  canvas.height = reviewPoster.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(reviewPoster, 0, 0);
  const y = canvas.height - reviewBrandHeight + 8;
  ctx.fillStyle = "#45382d";
  ctx.textBaseline = "middle";
  reviewLabel(ctx, "Yarn Patterns Library", 78, y + 17, 36, 640, true);
  reviewLabel(ctx, "選擇自己的資料夾，建立私人的織圖圖書館", 78, y + 52, 27, 640);
  reviewLabel(ctx, reviewWebsite, 78, y + 85, 28, 640);
  reviewLabel(ctx, "追蹤創作者 · Threads " + new URL(reviewThreads).pathname.slice(1), 78, y + 115, 26, 640);
  ctx.textAlign = "center";
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(home, 748, y, 111, 111);
  ctx.drawImage(threads, 891, y, 111, 111);
  reviewLabel(ctx, "網站首頁", 803.5, y + 124, 21, 111);
  reviewLabel(ctx, "Threads", 946.5, y + 124, 22, 111, true);
  return canvas;
}
