/* =====================================================================
   year-review.js — 年度入口、唯讀快照、全版路由與回顧封面
   與畫廊共用資料來源，不套用搜尋、排序或篩選，也不改寫原本的項目。
   ===================================================================== */
const REVIEW_HASH = "#year-review";
const reviewPage = $("reviewPage"), reviewDialog = $("reviewDialog");
const siteFooter = document.querySelector(".site-footer");
const reviewMotion = matchMedia("(prefers-reduced-motion: reduce)");
const reviewNumber = n => n.toLocaleString("zh-Hant");
const inReviewYear = it => new Date(itemTs(it)).getFullYear() === 2026;
let reviewScanning = false, reviewDeferredThumbs = null, reviewLoaded = false;
let reviewSeen = false, reviewSnapshot = null, reviewTrigger = null;
let reviewPrep = null;
let reviewThumbRefresh = null;
const reviewRefreshAttempts = new WeakSet();

function makeReviewSnapshot() {
  const all = allItems(), year = all.filter(inReviewYear);
  const manual = new Map();
  for (const it of all) {
    for (const name of manualTags(it)) {
      if (!manual.has(tagKey(name))) manual.set(tagKey(name), name);
    }
  }
  // 只複製顯示資料與讀取快取用的 key，不帶入檔案把手、卡片、網址等。
  const entries = year.map((it, id) => {
    const url = it.kind === "url";
    const key = url ? (it.thumb.startsWith("thumbs/") ? urlThumbCacheKey(it.thumb) : null) : thumbKey(it);
    return { id, key, type: url ? "url" : it.type, tags: tagsOfDetailed(it) };
  });
  return { entries, total: all.length, manual: [...manual.values()], tags: tagStats(year), date: new Date() };
}

// 首頁與分享共用原生 dialog，瀏覽器負責鎖住背景與還原焦點。
function showReviewDialog(title, message, actions) {
  $("reviewTitle").textContent = title;
  $("reviewMessage").textContent = message;
  const buttons = $("reviewActions");
  buttons.replaceChildren();
  for (const [label, fn, primary] of actions) {
    const btn = document.createElement("button");
    btn.className = primary ? "btn primary" : "btn";
    btn.textContent = label;
    btn.onclick = fn;
    buttons.appendChild(btn);
  }
  if (!reviewDialog.open) reviewDialog.showModal();
  $("reviewTitle").focus();
}
function closeReviewDialog() {
  if (!reviewSnapshot) reviewSeen = true;    // 預告期間按稍後或 Esc，完成時不再提示
  cancelReviewExport();
  reviewDialog.close();
}
$("reviewClose").onclick = closeReviewDialog;
reviewDialog.oncancel = e => { e.preventDefault(); closeReviewDialog(); };
reviewDialog.onkeydown = e => {
  if (e.key !== "Tab") return;
  const controls = reviewDialog.querySelectorAll("button, textarea, a[href]");
  const first = controls[0], last = controls[controls.length - 1];
  if (e.shiftKey && e.target === first) { e.preventDefault(); last.focus(); }
  if (!e.shiftKey && e.target === last) { e.preventDefault(); first.focus(); }
};

// 清單已知才預告。進度跟著畫廊原本的封面工作，不另外讀取檔案或快取。
const reviewExpired = () => new Date() >= new Date(2027, 0, 11);
async function prepareReviewCovers(load, label) {
  const total = items.length;
  if (!total || reviewSeen || reviewExpired() || location.hash === REVIEW_HASH || !allItems().some(inReviewYear))
    return load();

  const bar = document.createElement("progress"), counter = document.createElement("small");
  bar.max = total;
  bar.setAttribute("aria-label", label);
  function update(done) {
    bar.value = done;
    counter.textContent = `${label}… ${done}/${total}`;
  }
  update(0);
  const prep = reviewPrep = { bar, counter };
  reviewReady();
  try { await load(update); }
  finally {
    if (reviewPrep === prep) { reviewPrep = null; reviewReady(); }
  }
}

// 只在入口被其他操作擋住時觀察，關閉教學／燈箱後重查資料與當地日期。
const reviewWait = new MutationObserver(reviewReady);

function showReviewRefresh() {
  showReviewDialog("2026 年度回顧準備中", "正在重新整理收藏並更新 YouTube 縮圖，完成後就能開始回顧。",
    [["稍後", closeReviewDialog]]);
}

async function refreshReviewYouTube(job, requestPermission = false) {
  try {
    const allowed = requestPermission ? await ensureWrite(job.handle)
      : await job.handle.queryPermission({ mode: "readwrite" }) === "granted";
    if (reviewThumbRefresh !== job || dirHandle !== job.handle) return;
    if (!allowed) {
      reviewThumbRefresh = null;
      if (reviewSeen || !reviewDialog.open) return;
      // 自動流程不能要求新的資料夾權限；讓按鈕提供瀏覽器要求的使用者手勢。
      reviewSeen = true;
      showReviewDialog("2026 · 你的織圖圖書館", "有舊版 YouTube 縮圖需要更新，請允許存取收藏資料夾。也可以先使用目前的封面開始回顧。",
        [["允許更新縮圖", () => {
          reviewSeen = false;
          reviewThumbRefresh = job;
          showReviewRefresh();
          refreshReviewYouTube(job, true);
        }, true], ["先開始年度回顧", openReview], ["稍後", closeReviewDialog]]);
      return;
    }
    await start(false);
  } catch (e) {
    console.warn("[lib] 年度回顧前更新縮圖未完成：", e);
    toast("縮圖更新未完成，仍可使用目前的封面回顧；稍後可從設定重新整理。", true);
  } finally {
    if (reviewThumbRefresh === job) {
      reviewThumbRefresh = null;
      reviewReady();
    }
  }
}

function reviewReady() {
  reviewLoaded = true;
  reviewWait.disconnect();
  const direct = location.hash === REVIEW_HASH;
  if (reviewSnapshot || reviewThumbRefresh || (reviewScanning && (!reviewPrep || direct))) return;
  const count = allItems().filter(inReviewYear).length;
  const late = reviewExpired();
  $("yearReviewBtn").hidden = !late || !count;
  if (reviewDialog.open && (!count || late)) closeReviewDialog();
  if (!count) {
    if (direct) history.replaceState(null, "", location.pathname + location.search);
    return;
  }
  if (!direct && (reviewSeen || late)) return;
  if (obOn || document.querySelector(".overlay.show, #viewer.show, #filterbar.open, #touchToolbar.show")) {
    for (const el of [document.body, ...document.querySelectorAll(".overlay, #viewer, #filterbar, #touchToolbar")])
      reviewWait.observe(el, { attributes: true, attributeFilter: ["class"] });
    return;
  }
  if (direct) { openReview(); return; }
  if (reviewPrep) {
    if (!reviewDialog.open) {
      showReviewDialog("2026 年度回顧準備中", "封面準備好後，就能一起回顧這一年的收藏。",
        [["稍後", closeReviewDialog]]);
      $("reviewMessage").append(reviewPrep.bar, reviewPrep.counter);
    }
    return;
  }
  if (dirHandle && !reviewRefreshAttempts.has(dirHandle) && urls.some(needsYouTubeThumbMigration)) {
    reviewRefreshAttempts.add(dirHandle);
    const job = reviewThumbRefresh = { handle: dirHandle };
    showReviewRefresh();
    refreshReviewYouTube(job);
    return;
  }
  reviewSeen = true;
  showReviewDialog("2026 · 你的織圖圖書館",
    `2026 年，有 ${reviewNumber(count)} 筆收藏納入回顧。\n一起看看你的織圖圖書館留下哪些靈感。`,
    [["開始年度回顧", openReview, true], ["稍後", closeReviewDialog]]);
}

// depth 是本次進入回顧後新增的歷史筆數。直接載入網址時封面深度為 0，保留原生返回行為。
function openReview() {
  reviewWait.disconnect();
  if (reviewDialog.open) closeReviewDialog();
  reviewSeen = true;
  reviewTrigger = document.activeElement;
  closeSettings();
  hideToast();
  if (location.hash !== REVIEW_HASH) history.pushState({ review: 0, depth: 1 }, "", REVIEW_HASH);
  else if (history.state?.review == null) history.replaceState({ review: 0, depth: 0 }, "", REVIEW_HASH);
  reviewSnapshot = makeReviewSnapshot();
  renderReviewCover(reviewSnapshot);
  loadReviewThumbs(reviewSnapshot);
  // 共用原有頁尾，保留社群連結、版號與更新紀錄的鍵盤操作。
  reviewPage.appendChild(siteFooter);
  document.body.classList.add("yr-open");
  reviewPage.hidden = false;
  showReviewStep(history.state.review);
}

function nextReviewStep(step) {
  history.pushState({ review: step, depth: history.state.depth + 1 }, "", REVIEW_HASH);
  showReviewStep(step);
}
$("reviewToWall").onclick = () => nextReviewStep(1);
$("reviewToShare").onclick = () => nextReviewStep(2);
$("reviewBack").onclick = () => history.back();
$("reviewToCover").onclick = () => history.back();

function showReviewStep(step) {
  collapseReviewTile();
  if (reviewDialog.open) closeReviewDialog();
  $("reviewBack").hidden = step !== 2;
  const pages = reviewPage.querySelectorAll(".yr-page");
  pages.forEach((el, i) => { el.hidden = i !== step; });
  $("reviewStep").textContent = `${step + 1} / ${pages.length}`;
  reviewPage.scrollTop = 0;
  pages[step].querySelector("h2").focus({ preventScroll: true });
  if (step === 1) renderReviewWall();
  if (step === 2) renderReviewShare();
  else hideToast();
}

function exitReview() {
  if (reviewDialog.open) closeReviewDialog();
  clearReviewShare();
  clearReviewWall();
  hideToast();
  reviewPage.hidden = true;
  reviewDialog.before(siteFooter);
  document.body.classList.remove("yr-open");
  reviewSnapshot = null;
  reviewDeferredThumbs?.();
  reviewDeferredThumbs = null;
  reviewTrigger?.focus({ preventScroll: true });
  reviewReady();
}

function reviewRoute() {
  if (!reviewLoaded) return;
  if (reviewSnapshot && $("changelogDialog").classList.contains("show")) hideOverlay("changelogDialog");
  if (location.hash !== REVIEW_HASH) {
    if (reviewSnapshot) exitReview();
  } else if (!reviewSnapshot) reviewReady();
  else showReviewStep(history.state.review);
}
window.addEventListener("popstate", reviewRoute);
$("yearReviewBtn").onclick = openReview;
$("reviewHome").onclick = () => {
  const { depth, review } = history.state;
  if (depth) {
    // 由直達網址進入時，先回到那筆封面，再用首頁取代它。
    if (depth === review) window.addEventListener("popstate", replaceReviewHome, { once: true });
    history.go(-depth);
  } else replaceReviewHome();
};
function replaceReviewHome() {
  history.replaceState(null, "", location.pathname + location.search);
  exitReview();
}

// ---------- 封面 ----------
function renderReviewCover({ entries, total, manual, tags, date }) {
  const count = type => reviewNumber(entries.filter(it => it.type === type).length);
  $("reviewCount").textContent = reviewNumber(entries.length);
  $("reviewSource").querySelector(".yr-back").innerHTML =
    `<b>2026 年<span>加入的收藏</span></b>PDF ${count("pdf")} 筆<br>圖片 ${count("image")} 筆<br>網址 ${count("url")} 筆` +
    `<small>目前總館藏 ${reviewNumber(total)} 筆</small>`;
  flipReviewSource(false);
  const btn = $("reviewManual"), list = $("reviewTags");
  btn.disabled = !manual.length;
  btn.querySelector("strong").textContent = manual.length ? reviewNumber(manual.length) : "—";
  btn.querySelector("small").textContent = manual.length ? "展開全部" : "尚未建立";
  btn.setAttribute("aria-expanded", "false");
  list.hidden = true;
  list.classList.toggle("wide", manual.length > 10);
  list.innerHTML = manual.map(t => `<span class="ctag manual">#${escapeHtml(t)}</span>`).join("");
  const top = tags[0];
  $("reviewTop").querySelector("strong").textContent = top ? top.display : "—";
  $("reviewTop").querySelector("small").textContent = top ? `共使用 ${reviewNumber(top.count)} 次` : "年度項目尚無標籤";
  $("reviewDate").textContent = "快照生成於 " + date.toLocaleDateString("zh-Hant", { dateStyle: "long" });
}
function flipReviewSource(back) {
  const card = $("reviewSource");
  card.setAttribute("aria-pressed", back);
  card.querySelector(".yr-front").setAttribute("aria-hidden", back);
  card.querySelector(".yr-back").setAttribute("aria-hidden", !back);
}
$("reviewSource").onclick = e => flipReviewSource(e.currentTarget.getAttribute("aria-pressed") !== "true");
$("reviewManual").onclick = e => {
  const list = $("reviewTags"), btn = e.currentTarget;
  list.hidden = !list.hidden;
  btn.setAttribute("aria-expanded", !list.hidden);
  btn.querySelector("small").textContent = list.hidden ? "展開全部" : "收合全部";
};
