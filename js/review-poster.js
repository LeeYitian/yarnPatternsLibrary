/* =====================================================================
   review-poster.js — 分享預覽與輸出共用同一張 1080px 畫布
   右下品牌區只畫在輸出副本。縮圖只取自 review-wall.js 解碼過的快取。
   ===================================================================== */
const reviewPoster = $("reviewPoster");
const reviewWebsite = document.querySelector('link[rel="canonical"]').href;
const reviewThreads = document.querySelector('.site-footer .social-link[href*="threads.com/"]').href;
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
    img.src = window.reviewLocalAssets?.[file] || "assets/" + file;
    reviewArt.set(file, img.decode().then(() => img).catch(e => { reviewArt.delete(file); throw e; }));
  }
  return reviewArt.get(file);
}

function reviewLabel(ctx, text, x, y, size, width, bold = false) {
  const font = s => `${bold ? 600 : 400} ${s}px "Cormorant Garamond", "Noto Serif TC", "Microsoft JhengHei", serif`;
  ctx.font = font(size);
  const measured = ctx.measureText(text).width;
  if (measured > width) {
    ctx.font = font(Math.max(size * .68, size * width / measured));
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
  // 有縮圖時統計排成單行，保留面積給收藏牆。
  const w = 850 / stats.length;
  stats.forEach(({ value, label }, i) => {
    const x = 115 + w * (i + .5);
    reviewLabel(ctx, value + " " + label, x, top + 32, 38, w - 22, true);
    if (i) ctx.fillRect(x - w / 2, top + 12, 1, 40);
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
  const top = titleY + 122, bottom = h - 282;
  drawReviewStats(ctx, selection.stats, top, bottom, !selection.items.length);
  const y = top + (selection.stats.length ? 86 : 0);
  const groups = reviewGroups(selection.items, selection.grouped);
  const boxes = reviewLayout(groups, 836, bottom - y, 44);
  const order = new Map(reviewSnapshot.tags.map((tag, i) => [tag.key, i]));
  const tiles = [];
  boxes.forEach((box, index) => {
    const left = 122 + box.x, start = y + box.y;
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
      const phase = selection.grouped ? index : (t.it.tags.length ? order.get(tagKey(t.it.tags[0].name)) : order.size);
      tiles.push({ x, y, w: t.w, h: t.h, phase: phase / Math.max(1, order.size) });
    }
  });
  return tiles;
}

// 兩個 QR 各 37 模組，整數倍繪製並保留原有的四模組白邊。底部 260px 不放收藏。
async function reviewOutputCanvas() {
  const [home, threads] = await Promise.all([reviewImage("year-review-home-qr.svg"), reviewImage("year-review-threads-qr.svg")]);
  const canvas = document.createElement("canvas");
  canvas.width = reviewPoster.width;
  canvas.height = reviewPoster.height;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(reviewPoster, 0, 0);
  const y = canvas.height - 254;
  ctx.fillStyle = "#45382d";
  ctx.textBaseline = "middle";
  reviewLabel(ctx, "Yarn Patterns Library", 78, y + 25, 47, 600, true);
  reviewLabel(ctx, "選擇自己的資料夾，建立私人的織圖圖書館", 78, y + 74, 32, 605);
  reviewLabel(ctx, reviewWebsite, 78, y + 121, 34, 605);
  reviewLabel(ctx, "追蹤創作者 · Threads " + new URL(reviewThreads).pathname.slice(1), 78, y + 166, 32, 605);
  ctx.textAlign = "center";
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(home, 696, y, 148, 148);
  ctx.drawImage(threads, 864, y, 148, 148);
  reviewLabel(ctx, "網站首頁", 770, y + 172, 30, 148);
  reviewLabel(ctx, "Threads", 938, y + 172, 32, 148, true);
  return canvas;
}
