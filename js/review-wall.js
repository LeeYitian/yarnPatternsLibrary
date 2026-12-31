/* =====================================================================
   review-wall.js — 已存縮圖、收藏牆與分享共用的等比排版
   ===================================================================== */
const reviewMosaic = $("reviewMosaic");
let reviewThumbs = [], reviewLoading = null, reviewByTag = false;
let reviewExpanded = null;
const reviewWalls = new Map();   // 混排、分區各建一次；切換時搬動節點
// 收藏牆與影片共用週期、標籤延遲；漸亮／淡出對應 CSS yrShine 的 10%／25%。
const reviewLightTiming = { cycle: 7, stagger: 3, peak: .1, end: .25 };

function reviewLightPhase(it, group, order) {
  const key = group ? group.key : (it.tags.length ? tagKey(it.tags[0].name) : undefined);
  return (order.get(key) ?? order.size) / Math.max(1, order.size);
}

function loadReviewThumbs(snapshot) {
  // 不走畫廊的 makeThumb／paintUrlThumb：快取沒命中時也不讀磁碟或外部 URL。
  const list = snapshot.entries.map(it => ({ ...it, image: null, aspect: 1 }));
  reviewThumbs = list;
  $("reviewToShare").disabled = true;
  let next = 0;
  async function worker() {
    while (snapshot === reviewSnapshot && next < list.length) {
      const it = list[next++];
      try {
        const blob = it.key && await DB.get("thumbs", it.key);
        if (!(blob instanceof Blob)) throw new Error("沒有縮圖快取");
        if (snapshot !== reviewSnapshot) continue;
        const img = new Image();
        img.src = URL.createObjectURL(blob);
        try {
          await img.decode();
          if (snapshot !== reviewSnapshot || !img.naturalHeight) continue;
          it.image = img;
          it.aspect = img.naturalWidth / img.naturalHeight;
        } finally {
          if (!it.image) URL.revokeObjectURL(img.src);
        }
      } catch (_) {    // URL 和畫廊一樣退回網站 icon，本機檔案保留佔位
        if (it.type === "url" && snapshot === reviewSnapshot) {
          try {
            const img = await reviewImage("favicon.png");
            if (snapshot === reviewSnapshot) {
              it.image = img;
              it.aspect = img.naturalWidth / img.naturalHeight;
            }
          } catch (_) {}
        }
      }
    }
  }
  reviewLoading = Promise.all(Array.from({ length: 4 }, worker)).then(() => {
    if (snapshot === reviewSnapshot) $("reviewToShare").disabled = false;
  });
}

function clearReviewWall() {
  collapseReviewTile();
  reviewMosaic.replaceChildren();
  reviewWalls.clear();
  for (const it of reviewThumbs) if (it.image?.src.startsWith("blob:")) URL.revokeObjectURL(it.image.src);
  reviewThumbs = [];
  reviewLoading = null;
  reviewByTag = false;
}

// 分區只改顯示。同一張縮圖可在多區出現，勾選與統計仍以原項目為單位。
function reviewGroups(list, grouped) {
  if (!list.length) return [];
  if (!grouped) return [{ items: list }];
  const tags = new Map(reviewSnapshot.tags.map(t => [t.key, { ...t, items: [] }]));
  const other = { display: "未分類", items: [] };
  for (const it of list) {
    if (!it.tags.length) other.items.push(it);
    for (const t of it.tags) tags.get(tagKey(t.name)).items.push(it);
  }
  const groups = [...tags.values()].filter(g => g.items.length);
  if (other.items.length) groups.push(other);
  return groups;
}

// 依各區張數沿長邊二分，讓所有分區同時留在畫面裡。
function reviewLayout(groups, width, height, labelHeight) {
  const boxes = [];
  function divide(list, x, y, w, h) {
    if (list.length === 1) {
      const group = list[0];
      const head = group.display ? Math.min(labelHeight, h * .32) : 0;
      const tiles = packReviewTiles(group.items, w, h - head, labelHeight / 6);
      boxes.push({ group, x, y, w, h, head, tiles });
      return;
    }
    const total = list.reduce((sum, g) => sum + g.items.length + .6, 0);
    let part = list[0].items.length + .6, cut = 1;
    while (cut < list.length - 1 && part + (list[cut].items.length + .6) / 2 < total / 2)
      part += list[cut++].items.length + .6;
    const f = part / total;
    if (w > h) {
      divide(list.slice(0, cut), x, y, w * f, h);
      divide(list.slice(cut), x + w * f, y, w * (1 - f), h);
    } else {
      divide(list.slice(0, cut), x, y, w, h * f);
      divide(list.slice(cut), x, y + h * f, w, h * (1 - f));
    }
  }
  if (groups.length && width && height) divide(groups, 0, 0, width, height);
  return boxes;
}

// 每張放到目前最短的欄，最後將整組等比縮到區域內。
// 由縮圖原始比例估算欄數，只試附近的幾種排列，避免大量收藏時窮舉所有欄數。
function packReviewTiles(list, width, height, gap) {
  const estimate = Math.sqrt(list.reduce((sum, it) => sum + 1 / it.aspect, 0) * width / height);
  const cols = Math.min(list.length, Math.max(1, Math.round(estimate)));
  let best = 0, plan = [];
  for (let n = Math.max(1, cols - 2); n <= Math.min(list.length, cols + 2); n++) {
    const heights = Array(n).fill(0), widths = [], left = [];
    let span = 0, area = 0;
    for (let i = 0; i < n; i++) {
      left.push(span);
      widths.push([1, .84, 1.12, .93, 1.06][i % 5]);
      span += widths[i];
    }
    const slots = list.map(it => {
      let col = 0;
      for (let i = 1; i < n; i++) if (heights[i] < heights[col]) col = i;
      const w = widths[col], h = w / it.aspect, y = heights[col];
      heights[col] += h;
      area += w * h;
      return { it, col, y, w, h };
    });
    const scale = Math.min(width / span, height / Math.max(...heights));
    if (area * scale * scale <= best) continue;
    best = area * scale * scale;
    plan = slots.map(({ it, col, y, w, h }) => {
      const size = scale * (1 - Math.min(.14, 2 * gap / (scale * Math.min(w, h))));
      return {
        it, w: w * size, h: h * size,
        x: (width - span * scale) / 2 + left[col] * scale + w * (scale - size) / 2,
        y: (height - heights[col] * scale) * [.4, .65, .28, .55][col % 4] + y * scale + h * (scale - size) / 2
      };
    });
  }
  return plan;
}

function reviewTile(it, phase) {
  const tile = document.createElement("div");
  tile.className = "yr-tile";
  const labels = it.tags.map(t => t.name).join("、") || "尚無標籤";
  const chips = it.tags.map(t => `<span class="ctag${t.manual ? " manual" : ""}">#${escapeHtml(t.name)}</span>`).join("");
  tile.innerHTML = `<button class="yr-face" aria-expanded="false"><span></span></button>
    <div class="yr-summary"><div class="yr-tags">${chips || "尚無標籤"}</div><button class="btn">收合</button></div>`;
  const btn = tile.firstElementChild;
  btn.setAttribute("aria-label", `縮圖 ${it.id + 1}，${it.image ? "" : "缺圖，"}${labels}`);
  const face = btn.firstElementChild;
  if (it.image) {
    const img = it.image.cloneNode();
    img.alt = "";
    face.appendChild(img);
  } else face.textContent = "◇";
  face.style.setProperty("--yr-light-cycle", `${reviewLightTiming.cycle}s`);
  face.style.animationDelay = `${phase * reviewLightTiming.stagger}s`;
  btn.onclick = () => {
    const open = tile !== reviewExpanded;
    collapseReviewTile();
    if (!open) return;
    reviewExpanded = tile;
    tile.classList.add("expanded");
    btn.setAttribute("aria-expanded", "true");
    positionReviewZoom();
  };
  tile.querySelector(".yr-summary button").onclick = () => collapseReviewTile(true);
  return tile;
}

function buildReviewWall() {
  const groups = reviewGroups(reviewThumbs, reviewByTag);
  const nodes = [];
  const order = new Map(reviewSnapshot.tags.map((t, i) => [t.key, i]));
  groups.forEach(group => {
    if (group.display) {
      const title = document.createElement("div");
      title.className = "yr-group";
      title.innerHTML = `<span class="ctag${group.manual ? " manual" : ""}">${escapeHtml(group.display)} · ${group.items.length}</span>`;
      nodes.push(title);
    }
    for (const it of group.items) {
      nodes.push(reviewTile(it, reviewLightPhase(it, reviewByTag ? group : null, order)));
    }
  });
  return { groups, nodes };
}

function reviewRect(el, x, y, w, h) {
  Object.assign(el.style, { left: x + "px", top: y + "px", width: w + "px", height: h + "px" });
}
function resizeReviewWall() {
  const wall = reviewWalls.get(reviewByTag);
  if (!wall || !reviewMosaic.clientWidth) return;
  const boxes = reviewLayout(wall.groups, reviewMosaic.clientWidth, reviewMosaic.clientHeight, 26);
  let i = 0;
  for (const box of boxes) {
    if (box.head) reviewRect(wall.nodes[i++], box.x, box.y, box.w, box.head);
    for (const t of box.tiles) reviewRect(wall.nodes[i++], box.x + t.x, box.y + box.head + t.y, t.w, t.h);
  }
  positionReviewZoom();
}
new ResizeObserver(resizeReviewWall).observe(reviewMosaic);

async function renderReviewWall() {
  const snapshot = reviewSnapshot;
  $("reviewGrouping").hidden = !snapshot.tags.length;
  $("reviewMixed").setAttribute("aria-pressed", !reviewByTag);
  $("reviewGrouped").setAttribute("aria-pressed", reviewByTag);
  if (!reviewWalls.size) reviewMosaic.textContent = "正在讀取已存縮圖…";
  await reviewLoading;
  if (snapshot !== reviewSnapshot || $("reviewWall").hidden) return;
  if (!reviewWalls.has(reviewByTag)) reviewWalls.set(reviewByTag, buildReviewWall());
  reviewMosaic.replaceChildren(...reviewWalls.get(reviewByTag).nodes);
  resizeReviewWall();
}
function setReviewGrouping(grouped) {
  if (grouped === reviewByTag) return;
  collapseReviewTile();
  reviewByTag = grouped;
  renderReviewWall();
}
$("reviewMixed").onclick = () => setReviewGrouping(false);
$("reviewGrouped").onclick = () => setReviewGrouping(true);

// 放大卡片與原位置共用按鈕，限制範圍在牆內，不遮住返回與分享。
function positionReviewZoom() {
  const tile = reviewExpanded;
  if (!tile) return;
  const w = reviewMosaic.clientWidth, h = reviewMosaic.clientHeight;
  const width = Math.min(w - 4, Math.max(230, parseFloat(tile.style.width) * 1.8));
  const height = Math.min(h - 4, Math.max(260, parseFloat(tile.style.height) * 1.8 + 54));
  const x = parseFloat(tile.style.left) + parseFloat(tile.style.width) / 2;
  const y = parseFloat(tile.style.top) + parseFloat(tile.style.height) / 2;
  tile.style.setProperty("--zx", Math.max(2, Math.min(w - width - 2, x - width / 2)) + "px");
  tile.style.setProperty("--zy", Math.max(2, Math.min(h - height - 2, y - height / 2)) + "px");
  tile.style.setProperty("--zw", width + "px");
  tile.style.setProperty("--zh", height + "px");
}
function collapseReviewTile(focus) {
  if (!reviewExpanded) return;
  const btn = reviewExpanded.firstElementChild;
  reviewExpanded.classList.remove("expanded");
  reviewExpanded = null;
  btn.setAttribute("aria-expanded", "false");
  if (focus) btn.focus({ preventScroll: true });
}
reviewMosaic.onkeydown = e => { if (e.key === "Escape") collapseReviewTile(true); };
reviewMosaic.onpointermove = e => {
  if (e.pointerType !== "mouse" || reviewMotion.matches) return;
  const btn = e.target.closest(".yr-face[aria-expanded=false]");
  if (!btn) return;
  // 量不跟著傾斜的按鈕，避免邊緣抖動。
  const rect = btn.getBoundingClientRect();
  btn.style.setProperty("--pitch", (.5 - (e.clientY - rect.top) / rect.height) * 60 + "deg");
  btn.style.setProperty("--yaw", ((e.clientX - rect.left) / rect.width - .5) * 72 + "deg");
};
