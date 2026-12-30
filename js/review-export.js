/* =====================================================================
   review-export.js — 使用者點擊後才產生檔案。進度、失敗與下載狀態沿用同一個彈窗。
   ===================================================================== */
let reviewJob = null;
$("reviewPNG").onclick = () => exportReview("png");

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
  const actions = [["重試圖片", () => exportReview(ext), true]];
  actions.push(["複製文案", copyReviewText], ["返回預覽", closeReviewDialog],
    ["回首頁", () => { closeReviewDialog(); $("reviewHome").click(); }]);
  showReviewDialog("圖片沒有成功產生", "已保留你的選取內容。請重試或返回預覽調整選取。", actions);
  const follow = $("reviewFollow").cloneNode(true);
  follow.removeAttribute("id");
  $("reviewActions").appendChild(follow);
}

async function exportReview(ext) {
  if (reviewJob || !reviewSelection || (!reviewSelection.items.length && !reviewSelection.stats.length)) return;
  const job = reviewJob = {};
  hideToast();
  showReviewDialog("正在產生 PNG", "圖片準備好後會自動下載。", [["取消產生", closeReviewDialog]]);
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
    const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
    if (job !== reviewJob) return;
    if (!blob?.size) throw new Error("空白素材");
    downloadReview(blob, ext);
    reviewJob = null;
    showReviewDialog("下載已開始", "", [["關閉", closeReviewDialog]]);
  } catch (e) {
    if (job !== reviewJob) return;
    cancelReviewExport();
    reviewExportError(ext);
  }
}
