/* =====================================================================
   review-share.js — 分享選取、即時預覽、文案與下載回饋
   ===================================================================== */
let reviewSelection = null, reviewPaint = null, reviewCopyTimer;
$("reviewFollow").href = reviewThreads;

async function renderReviewShare() {
  const snapshot = reviewSnapshot;
  await reviewLoading;
  if (snapshot !== reviewSnapshot || $("reviewShare").hidden || reviewSelection) return;
  $("reviewLoadingText").hidden = true;
  $("reviewSettings").hidden = false;
  const { entries, total, tags } = snapshot;
  const year = reviewNumber(entries.length), library = reviewNumber(total);
  const stats = [
    { label: "年度項目", value: year, text: `我的 2026 年度回顧有 ${year} 筆項目。` },
    { label: "目前總館藏", value: library, text: `目前總館藏為 ${library} 筆。` }
  ];
  if (tags.length) {
    const { display, count } = tags[0];
    const times = `共使用 ${reviewNumber(count)} 次`;
    stats.push({ label: "最常用標籤", value: display, times, text: `2026 年最常用標籤是「${display}」，${times}。` });
  }
  $("reviewStats").replaceChildren();
  for (const stat of stats) {
    const label = document.createElement("label"), check = document.createElement("input");
    check.type = "checkbox";
    check.checked = true;
    check.stat = stat;
    label.append(check, stat.label + " · " + stat.value + (stat.times ? "（" + stat.times + "）" : ""));
    $("reviewStats").appendChild(label);
  }
  $("reviewSortRow").hidden = !tags.length;
  $("reviewSort").checked = false;
  $("reviewChoices").hidden = true;
  $("reviewPick").setAttribute("aria-expanded", "false");
  $("reviewCaption").open = false;
  const missing = reviewThumbs.filter(it => !it.image).length;
  $("reviewChoices").innerHTML = reviewThumbs.map(it => it.image ?
    `<label><img src="${it.image.src}" alt="" loading="lazy"><input type="checkbox" value="${it.id}" aria-label="分享縮圖 ${it.id + 1}" checked></label>` :
    '<span class="yr-missing">◇ 缺圖</span>').join("");
  const notices = [];
  if (missing && missing < entries.length) notices.push(`有 ${missing} 張縮圖無法加入輸出，已用佔位圖標示。`);
  if (!setupReviewVideo()) notices.push("此瀏覽器無法產生影片，仍可下載封面 PNG。");
  if (notices.length) toast(notices.join("<br>"), true);
  updateReviewSelection(false);
}

function updateReviewSelection(square) {
  const stats = [...$("reviewStats").querySelectorAll("input:checked")].map(el => el.stat);
  const choices = $("reviewChoices").querySelectorAll("input");
  const items = [...choices].filter(el => el.checked).map(el => reviewThumbs[+el.value]);
  const hasTags = items.some(it => it.tags.length);
  const grouped = $("reviewSort").checked && hasTags;
  $("reviewSort").disabled = !hasTags;
  $("reviewWarning").hidden = !grouped;
  $("reviewAll").disabled = !choices.length;
  $("reviewAll").checked = !!choices.length && items.length === choices.length;
  $("reviewAll").indeterminate = items.length > 0 && items.length < choices.length;
  $("reviewPick").textContent = `個別縮圖 · ${items.length} 張已選`;
  $("reviewPortrait").setAttribute("aria-pressed", !square);
  $("reviewSquare").setAttribute("aria-pressed", square);
  reviewPoster.classList.toggle("square", square);
  const text = [stats.map(s => s.text).join(""), "Yarn Patterns Library，收藏與整理你的編織靈感。\n" +
    reviewWebsite + "\n追蹤創作者：" + reviewThreads].filter(Boolean).join("\n\n");
  $("reviewText").value = text;
  resetReviewCopy();
  reviewSelection = { stats, items, grouped, square, text };
  $("reviewVideo").disabled = $("reviewPNG").disabled = !stats.length && !items.length;
  reviewPaint = paintReviewPoster(reviewSelection).catch(() => null);
}
$("reviewPortrait").onclick = () => updateReviewSelection(false);
$("reviewSquare").onclick = () => updateReviewSelection(true);
$("reviewPick").onclick = e => {
  const choices = $("reviewChoices");
  choices.hidden = !choices.hidden;
  e.currentTarget.setAttribute("aria-expanded", !choices.hidden);
};
$("reviewShare").onchange = e => {
  if (e.target === $("reviewAll")) {
    for (const input of $("reviewChoices").querySelectorAll("input")) input.checked = e.target.checked;
  }
  updateReviewSelection(reviewSelection.square);
};

function resetReviewCopy() {
  clearTimeout(reviewCopyTimer);
  $("reviewCopy").textContent = "複製個人化分享文案";
}
async function copyReviewText() {
  const selection = reviewSelection;
  if (reviewDialog.open) closeReviewDialog();
  try {
    if (location.protocol !== "https:" || !navigator.clipboard?.writeText) throw new Error();
    await navigator.clipboard.writeText(selection.text);
    if (selection !== reviewSelection || $("reviewShare").hidden) return;
    toast("已複製分享文案");
    $("reviewCopy").textContent = "已複製";
    clearTimeout(reviewCopyTimer);
    reviewCopyTimer = setTimeout(resetReviewCopy, 2200);
  } catch (_) {
    if (selection !== reviewSelection || $("reviewShare").hidden) return;
    showReviewDialog("請手動複製分享文案", "瀏覽器沒有允許自動複製，請選取下方文字後複製。", [["關閉", closeReviewDialog]]);
    const field = document.createElement("textarea");
    field.readOnly = true;
    field.rows = 7;
    field.setAttribute("aria-label", "手動複製文案");
    field.value = selection.text;
    $("reviewMessage").appendChild(field);
    field.select();
  }
}
$("reviewCopy").onclick = copyReviewText;

function clearReviewShare() {
  resetReviewCopy();
  reviewSelection = reviewPaint = null;
  $("reviewSettings").hidden = true;
  $("reviewLoadingText").hidden = false;
  $("reviewChoices").replaceChildren();
  $("reviewStats").replaceChildren();
  $("reviewText").value = "";
  $("reviewMessage").replaceChildren();
  $("reviewActions").replaceChildren();
  reviewPoster.width = 1080;
}
