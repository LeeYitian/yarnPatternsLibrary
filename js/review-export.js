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

// 前後各半秒全景，中間兩輪各三秒。每輪依標籤掃過白銀高光，再回到原構圖。
// 每格從原始構圖重畫，光效只看畫格時間。滑鼠、卡片放大及 CSS 動畫均不參與。
function drawReviewFrame(ctx, base, tiles, time) {
  ctx.drawImage(base, 0, 0);
  if (time <= .5 || time >= 6.5) return;
  const cycle = (time - .5) % 3;
  for (const t of tiles) {
    const age = (cycle - t.phase * 2.1) / .9;
    if (age <= 0 || age >= 1) continue;
    const light = Math.sin(age * Math.PI);
    ctx.save();
    ctx.beginPath();
    ctx.rect(t.x, t.y, t.w, t.h);
    ctx.clip();
    // 銀白底光搭配移動的斜向亮帶，亮帶從左上掃到右下。
    ctx.fillStyle = "#e5ebf1";
    ctx.globalAlpha = light * .32;
    ctx.fillRect(t.x, t.y, t.w, t.h);
    const offset = (age * 2 - .5) * t.w;
    const gradient = ctx.createLinearGradient(t.x + offset - t.w * .55, t.y, t.x + offset + t.w * .3, t.y + t.h * .3);
    gradient.addColorStop(0, "#ffffff00");
    gradient.addColorStop(.45, "#ffffffff");
    gradient.addColorStop(.65, "#e1e8eff0");
    gradient.addColorStop(1, "#ffffff00");
    ctx.fillStyle = gradient;
    ctx.globalAlpha = light * .95;
    ctx.fillRect(t.x, t.y, t.w, t.h);
    ctx.strokeStyle = "#ffffff";
    ctx.globalAlpha = light * .85;
    ctx.lineWidth = Math.min(4, t.w * .06, t.h * .06);
    ctx.strokeRect(t.x, t.y, t.w, t.h);
    ctx.restore();
  }
}

function recordReview(job, base, tiles, mime, progress) {
  return new Promise((resolve, reject) => {
    const canvas = document.createElement("canvas");
    canvas.width = base.width; canvas.height = base.height;
    const ctx = canvas.getContext("2d", { alpha: false });
    const fps = 30, seconds = 7;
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
      recorder.onstop = () => finish(last < fps * seconds ? new Error("錄製中斷") : null);
      progress.max = seconds * fps;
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
            drawReviewFrame(ctx, base, tiles, index / fps);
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
