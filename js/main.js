/* =====================================================================
   main.js — 啟動入口
   init()（cache-first 開 app）與首頁 intro 進場。
   必須最後載入：init() 會用到其他檔案定義的函式與狀態。
   ===================================================================== */
async function init() {
  if (!window.indexedDB || !window.showDirectoryPicker) {
    // 不支援 File System API（iOS 全部、較舊 Android Chrome）：
    // 第一屏直接以警語取代「往下捲動」，不顯示說明／選資料夾流程（反正用不了）。
    showIntro();
    $("scrollCue").classList.add("hidden");
    introReveal.classList.add("hidden");
    $("heroWarn").classList.remove("hidden");
    return;
  }
  let meta = null,
    cachedUrls = null,
    cachedFiles = null;
  try {
    meta = await DB.get("kv", "items");
  } catch (e) {
    console.warn("[lib] 讀取快取清單失敗：", e);
  }
  try {
    cachedUrls = await DB.get("kv", "urls");
  } catch (e) {
    console.warn("[lib] 讀取 URL 快取失敗：", e);
  }
  try {
    cachedFiles = await DB.get("kv", "files");
  } catch (e) {
    console.warn("[lib] 讀取 files 快取失敗：", e);
  }
  try {
    dirHandle = await DB.get("kv", "dir");
  } catch (e) {
    console.warn("[lib] 讀取資料夾把手失敗：", e);
  }
  // 遷移：既有使用者的 kv.urls／kv.files 沒有資料夾戳記 → 用當時的 kv.dir 回填。
  // 歷史上這兩份快取必然寫於 kv.dir 那個資料夾，回填必為正確；只加戳記 key，不動快取內容、不碰任何 md 檔，
  // 讓壞檔守門／換資料夾保護對舊使用者立即生效（broken-file-recovery-spec §Phase7、問題3）。
  try {
    if (dirHandle) {
      if (Array.isArray(cachedUrls) && cachedUrls.length && !(await DB.get("kv", "urlsDir"))) await DB.set("kv", "urlsDir", dirHandle);
      if (Array.isArray(cachedFiles) && cachedFiles.length && !(await DB.get("kv", "filesDir"))) await DB.set("kv", "filesDir", dirHandle);
    }
  } catch (e) {
    console.warn("[lib] 快取資料夾戳記回填失敗（忽略）：", e);
  }
  items = meta && meta.length ? meta.map((m) => ({ ...m, kind: "local" })) : [];
  urls = Array.isArray(cachedUrls) ? cachedUrls.map(hydrateUrl) : [];
  // cache-first 顯示本機檔案的手動 tag（免資料夾授權即可立即顯示、重整不閃掉，比照 kv.urls，tag-spec §6.1）
  filesMap = Array.isArray(cachedFiles) ? new Map(cachedFiles.map((e) => [e.path, e.tags || []])) : new Map();
  if (items.length || urls.length) {
    showLibrary();
    render();
    // 直達回顧時延後畫廊上圖，避免背景抓 YouTube 或向資料夾要求讀取權限。
    if (location.hash === REVIEW_HASH && allItems().some(inReviewYear)) reviewDeferredThumbs = fillThumbsFromCache;
    else prepareReviewCovers(fillThumbsFromCache, "載入封面");
    maybeSubfolderToast();
  } else showIntro();
  obMaybeUpgradeToast(); // 後續開 app（cache 直出）：教學大升版才跳可點 toast
}

// 上線告知（subfolder-spec §6）：既有使用者（cache 直出有東西）要按一次「重新整理」
// 才會掃出子資料夾＋啟用 tag。一次性 toast、顯示即寫旗標（不擾民）。
function maybeSubfolderToast() {
  if (localStorage.getItem("wlib-subfolder-toast")) return;
  try {
    localStorage.setItem("wlib-subfolder-toast", "1");
  } catch (_) {}
  toast(
    "網站更新！現在會連同<b>子資料夾</b>裡的檔案一起顯示，資料夾名稱還能變成<b>標籤</b>用來篩選。",
    false,
    [["去看看！", () => start(false, true)]],
    12000,
  );
}

// 首頁進場：第一屏只見 icon+標題，捲到說明區才讓它浮現
const introReveal = $("introReveal");
const introObserver =
  "IntersectionObserver" in window
    ? new IntersectionObserver(
        (entries) => {
          entries.forEach((e) => {
            if (e.isIntersecting) {
              introReveal.classList.add("in");
              introObserver.unobserve(e.target);
            }
          });
        },
        { threshold: 0.16 },
      )
    : null;
// 點擊「往下捲動」提示：平滑捲到說明區
$("scrollCue").onclick = () =>
  introReveal.scrollIntoView({ behavior: "smooth", block: "start" });

function showIntro() {
  intro.classList.remove("hidden");
  bar.classList.add("hidden");
  grid.classList.add("hidden");
  dock.hidden = true;
  $("filterbar").classList.add("hidden");
  if (introObserver) introObserver.observe(introReveal);
  else introReveal.classList.add("in"); // 不支援 IO 時直接顯示，避免說明被永久藏住
}
function showLibrary() {
  intro.classList.add("hidden");
  bar.classList.remove("hidden");
  dock.hidden = false;
  updateFoldertagUI(); // 開關列狀態跟著掃描結果走（平資料夾＝disabled，tag-spec §11.2）
  $("filterbar").classList.remove("hidden");
  renderFilterbar(); // tag badge 跟著掃描結果重繪（次數排序，§11.3）
  syncFilterbarTop(); // header 顯示後才量得到高度
  const total = items.length + urls.length;
  $("count").textContent = `（${total} 件）`;
  empty.classList.toggle("hidden", total > 0);
  if (!total) empty.textContent = "資料夾裡沒有 PDF／圖片，也還沒有收藏網址。";
  grid.classList.toggle("hidden", total === 0);
}

// 啟動：必須放在 introReveal／introObserver／showIntro 等定義「之後」再呼叫。
// 否則不支援 File System API 的瀏覽器（iOS Safari／Chrome、Android Chrome）會在 init()
// 同步走進 showIntro()，此時 introObserver 仍在 TDZ → ReferenceError，導致 .why 不顯示。
init().then(reviewReady);
