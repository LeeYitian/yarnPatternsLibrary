/* =====================================================================
   review-export.js — 使用者點擊後才產生檔案。進度、失敗與下載狀態沿用同一個彈窗。
   ===================================================================== */
let reviewJob = null;
let reviewFormats = {};
$("reviewPNG").onclick = () => exportReview("png");

function setupReviewVideo() {
  reviewFormats = {};
  if (window.MediaRecorder?.isTypeSupported && HTMLCanvasElement.prototype.captureStream) {
    const supported = mime => MediaRecorder.isTypeSupported(mime);
    reviewFormats.mp4 = ["video/mp4;codecs=avc1.42002a", "video/mp4"].find(supported);
    reviewFormats.webm = ["video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"].find(supported);
  }
  const btn = $("reviewVideo");
  const ext = reviewFormats.mp4 ? "mp4" : "webm";
  btn.hidden = !reviewFormats[ext];
  btn.textContent = "下載影片 · " + (ext === "mp4" ? "MP4" : "WebM");
  btn.onclick = () => exportReview(ext);
  return !btn.hidden;
}

function cancelReviewExport() {
  const job = reviewJob;
  reviewJob = null;
  job?.cancel?.();
}

function downloadReview(blob, ext) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = `year-in-yarn-2026-${reviewSelection.square ? "1x1" : "9x16"}.${ext}`;
  try { link.click(); }
  finally { setTimeout(() => URL.revokeObjectURL(link.href), 30000); }
}

function reviewExportError(ext) {
  const png = ext === "png", actions = [[png ? "重試圖片" : "重試影片", () => exportReview(ext), true]];
  if (ext === "mp4" && reviewFormats.webm) actions.push(["改用 WebM", () => exportReview("webm")]);
  if (!png) actions.push(["下載封面 PNG", () => exportReview("png")]);
  else if (!$("reviewVideo").hidden) actions.push(["下載影片", () => $("reviewVideo").click()]);
  actions.push(["複製文案", copyReviewText], ["返回預覽", closeReviewDialog],
    ["回首頁", () => { closeReviewDialog(); $("reviewHome").click(); }]);
  showReviewDialog(png ? "圖片沒有成功產生" : "影片沒有成功產生",
    "已保留你的選取內容。請重試或返回預覽調整選取。", actions);
  const report = document.createElement("a");
  report.href = reviewThreads;
  report.target = "_blank";
  report.rel = "noopener noreferrer";
  report.textContent = "回報錯誤";
  $("reviewActions").appendChild(report);
}

async function exportReview(ext) {
  if (reviewJob || !reviewSelection || (!reviewSelection.items.length && !reviewSelection.stats.length)) return;
  const job = reviewJob = {};
  hideToast();
  const png = ext === "png";
  showReviewDialog(png ? "正在產生 PNG" : "正在產生影片",
    png ? "圖片準備好後會自動下載。" : "影片準備好後會自動下載。", [["取消產生", closeReviewDialog]]);
  const progress = document.createElement("progress");
  progress.setAttribute("aria-label", "產生進度");
  $("reviewMessage").appendChild(progress);
  try {
    let tiles = await reviewPaint;
    if (job !== reviewJob) return;
    if (!tiles) tiles = await paintReviewPoster(reviewSelection);   // 載入失敗時重試本機素材
    if (job !== reviewJob) return;
    const canvas = await reviewOutputCanvas();
    if (job !== reviewJob) return;
    const blob = png ? await new Promise(resolve => canvas.toBlob(resolve, "image/png"))
      : await recordReview(job, canvas, tiles, reviewFormats[ext], progress);
    if (job !== reviewJob) return;
    if (!blob?.size) throw new Error("空白素材");
    downloadReview(blob, ext);
    reviewJob = null;
    if (png) {
      closeReviewDialog();
      toast("下載已開始");
    } else showReviewDialog("下載已開始", "", [["關閉", closeReviewDialog]]);
  } catch (e) {
    if (job !== reviewJob) return;
    cancelReviewExport();
    reviewExportError(ext);
  }
}

// CSS ease-out = cubic-bezier(0, 0, .58, 1)，以時間反解曲線，讓影片與收藏牆同速漸亮／淡出。
function reviewLightEase(time) {
  if (time <= 0) return 0;
  if (time >= 1) return 1;
  let low = 0, high = 1;
  for (let i = 0; i < 16; i++) {
    const t = (low + high) / 2;
    const x = 3 * (1 - t) * t * t * .58 + t * t * t;
    if (x < time) low = t;
    else high = t;
  }
  const t = (low + high) / 2;
  return 3 * (1 - t) * t * t + t * t * t;
}

function reviewLightLevel(time, phase) {
  const { cycle, stagger, peak, end } = reviewLightTiming;
  const elapsed = time - phase * stagger;
  if (elapsed <= 0) return 0;
  const age = (elapsed % cycle) / cycle;
  if (age >= end) return 0;
  return .85 * (age < peak ? reviewLightEase(age / peak) : 1 - reviewLightEase((age - peak) / (end - peak)));
}

// 兩輪相隔完整的收藏牆週期；最後一組淡出後只留半秒，不補滿空白週期。
function reviewVideoTiming(tiles) {
  if (!tiles.length) return { offset: -.5, duration: 7 };
  const firstPhase = tiles.reduce((first, t) => Math.min(first, t.phase), 1);
  const lastPhase = tiles.reduce((last, t) => Math.max(last, t.phase), 0);
  // 取消前面的標籤後，裁掉開頭空等的時間；保留所選標籤之間原有的間隔。
  return {
    offset: firstPhase * reviewLightTiming.stagger - .5,
    duration: 1 + reviewLightTiming.cycle + (lastPhase - firstPhase) * reviewLightTiming.stagger +
      reviewLightTiming.cycle * reviewLightTiming.end
  };
}

// 每格從原始構圖重畫，光效只看畫格時間。滑鼠、卡片放大及 CSS 動畫均不參與。
function drawReviewFrame(ctx, base, tiles, time, timing = reviewVideoTiming(tiles)) {
  ctx.drawImage(base, 0, 0);
  if (time <= .5 || time >= timing.duration - .5) return;
  const levels = new Map();
  const lit = tiles.map(t => {
    if (!levels.has(t.phase)) levels.set(t.phase, reviewLightLevel(time + timing.offset, t.phase));
    return { tile: t, light: levels.get(t.phase) };
  }).filter(t => t.light > 0);
  if (!lit.length) return;

  // 先挖除全部卡片，再畫背光。光暈只落在卡片外側，不會洗白自己或相鄰縮圖。
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, base.width, base.height);
  for (const t of tiles) ctx.rect(t.x, t.y, t.w, t.h);
  ctx.clip("evenodd");
  for (const { tile: t, light } of lit) {
    ctx.save();
    const bounds = t.lightBounds;
    ctx.beginPath();
    ctx.rect(bounds.x, bounds.y, bounds.w, bounds.h);
    ctx.clip();
    const spread = Math.min(28, t.w * .18, t.h * .18);
    ctx.globalAlpha = light;
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "rgba(184, 204, 230, .8)";
    ctx.shadowBlur = spread;
    ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.shadowColor = "#ffffff";
    ctx.shadowBlur = spread * .35;
    ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.restore();
  }
  ctx.restore();

  // 與收藏牆相同的固定 120deg 高光；只改透明度，不沿卡面移動。
  for (const { tile: t, light } of lit) {
    ctx.save();
    ctx.globalAlpha = light;
    const dx = Math.sin(Math.PI * 2 / 3), dy = -Math.cos(Math.PI * 2 / 3);
    const length = t.w * dx + t.h * dy;
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    const shine = ctx.createLinearGradient(cx - dx * length / 2, cy - dy * length / 2,
      cx + dx * length / 2, cy + dy * length / 2);
    shine.addColorStop(.1, "#ffffff00");
    shine.addColorStop(.45, "#ffffffcc");
    shine.addColorStop(.72, "#cbd2da88");
    shine.addColorStop(1, "#cbd2da00");
    ctx.fillStyle = shine;
    ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.strokeStyle = "#ffffff";
    const edge = Math.min(3, t.w * .035, t.h * .035);
    ctx.lineWidth = edge;
    ctx.strokeRect(t.x + edge / 2, t.y + edge / 2, t.w - edge, t.h - edge);
    ctx.restore();
  }
}

function recordReview(job, base, tiles, mime, progress) {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = base.width; canvas.height = base.height;
    const ctx = canvas.getContext("2d", { alpha: false });
    const timing = reviewVideoTiming(tiles);
    const fps = 30, frames = Math.ceil(timing.duration * fps);
    // captureStream 建立當下就可能擷取第一格，先畫好構圖以免影片開頭黑屏。
    ctx.drawImage(base, 0, 0);
    const stream = canvas.captureStream(fps);
    const chunks = [];
    let recorder, raf, last = -1, ended = false;
    function finish(error) {
      if (ended) return;
      ended = true;
      cancelAnimationFrame(raf);
      if (recorder && recorder.state !== "inactive") recorder.stop();
      stream.getTracks().forEach(t => t.stop());
      if (error) reject(error);
      else resolve(new Blob(chunks, { type: mime }));
    }
    job.cancel = () => finish(new DOMException("已取消", "AbortError"));
    try {
      recorder = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 6500000 });
      recorder.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
      recorder.onerror = e => finish(e.error || new Error("影片編碼失敗"));
      recorder.onstop = () => finish(last < frames ? new Error("錄製中斷") : null);
      progress.max = frames;
      progress.value = 0;
      const percent = document.createElement("span");
      $("reviewMessage").appendChild(percent);
      recorder.start();
      const start = performance.now();
      function frame(now) {
        if (ended) return;
        try {
          const index = Math.min(progress.max, Math.floor((now - start) * fps / 1000));
          if (index > last) {
            last = index;
            drawReviewFrame(ctx, base, tiles, index / fps, timing);
            progress.value = index;
            percent.textContent = Math.floor(index * 100 / progress.max) + "%";
          }
          if (last >= progress.max) recorder.stop();
          else raf = requestAnimationFrame(frame);
        } catch (e) { finish(e); }
      }
      frame(start);
    } catch (e) { finish(e); }
  });
}
