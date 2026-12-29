/* =====================================================================
   controls.js — 頂欄與側邊 dock 控制
   按鈕接線、搜尋、設定選單、捲動收合頂欄、預覽大小／排序／來源切換。
   ===================================================================== */
$("pickBtn").onclick = () => start(true);
$("refresh").onclick = () => { closeSettings(); start(false, true); };
$("rechoose").onclick = () => { closeSettings(); rechooseFolder(); };
$("search").oninput = () => applyFilter();   // 包一層：applyFilter 定義在較晚載入的 gallery.js，直接取值會 ReferenceError
$("sizeBtn").onclick = cycleSize;
$("slideBtn").onclick = () => openViewer(0);
// 主題初始依系統偏好；手動切換後保存選擇，之後不再跟隨系統變動。
const themeQuery = matchMedia("(prefers-color-scheme: dark)");
let savedTheme = null;
try { savedTheme = localStorage.getItem("wlib-theme"); } catch {}
let followSystemTheme = savedTheme !== "light" && savedTheme !== "dark";
function applyTheme(isDark) {
  if (isDark) document.documentElement.dataset.theme = "dark";
  else document.documentElement.removeAttribute("data-theme");
  const themeBtn = $("themeBtn");
  themeBtn.setAttribute("aria-pressed", String(isDark));
  themeBtn.setAttribute("aria-label", isDark ? "切換為亮色模式" : "切換為暗色模式");
  themeBtn.title = isDark ? "切換為亮色模式" : "切換為暗色模式";
  const themeColor = document.querySelector('meta[name="theme-color"]');
  if (themeColor) themeColor.content = isDark ? "#171A16" : "#F4F3E3";
}
applyTheme(document.documentElement.dataset.theme === "dark");
themeQuery.addEventListener("change", (event) => {
  if (followSystemTheme) applyTheme(event.matches);
});
$("themeBtn").onclick = () => {
  followSystemTheme = false;
  const nextTheme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  applyTheme(nextTheme === "dark");
  try { localStorage.setItem("wlib-theme", nextTheme); } catch {}
};
$("addUrlBtn").onclick = () => openDialog("add");
$("sortBtn").onclick = () => {
  sortMode = sortMode === "time" ? "name" : "time";
  localStorage.setItem("wlib-sort", sortMode);
  updateSortBtn();
  render();
};
function updateSortBtn() {
  $("sortLbl").textContent = sortMode === "time" ? "修改時間" : "檔名";
  $("sortBtn").classList.toggle("active", sortMode === "time");
  $("sortBtn").title = sortMode === "time" ? "目前：依修改時間 ／ 點擊改依檔名" : "目前：依檔名 ／ 點擊改依修改時間";
}
updateSortBtn();

// 來源篩選：全部 ／ 本機 ／ 網址（與排序正交；只加 .hidden，不重建 DOM）
$("sourceBtn").onclick = () => {
  const i = (SOURCES.findIndex(s => s[1] === sourceMode) + 1) % SOURCES.length;
  sourceMode = SOURCES[i][1];
  localStorage.setItem("wlib-source", sourceMode);
  updateSourceBtn();
  applyFilter();
};
function updateSourceBtn() {
  const cur = SOURCES.find(s => s[1] === sourceMode) || SOURCES[0];
  $("sourceLbl").textContent = cur[0];
  $("sourceBtn").classList.toggle("active", sourceMode !== "all");
}
updateSourceBtn();

// 篩選區 sticky 補位貼頂（tag-spec T16）：平時貼 header 下緣（量實際高度，桌機／手機列數不同）；
// header 收合（nav-hidden）時由 CSS 兄弟選擇器把 top 切到 0，篩選區滑上貼住視窗頂端。
function syncFilterbarTop() {
  document.documentElement.style.setProperty("--fb-top", bar.offsetHeight + "px");
}
window.addEventListener("resize", syncFilterbarTop);
syncFilterbarTop();

// 手機滿版篩選遮罩（tag-spec §11.3）：dock「篩選」鈕開啟；「完成」／✕ 關閉；
// 「清除」只取消所有 tag（保留搜尋字）。即時套用：遮罩開著時背後 grid 已在篩選。
function openFilter() {
  $("filterbar").classList.add("open");
  document.body.classList.add("no-scroll");
}
function closeFilter() {
  $("filterbar").classList.remove("open");
  // 比照 hideOverlay：還有其他 overlay／燈箱開著就別解鎖捲動
  if (!document.querySelector(".overlay.show") && !$("viewer").classList.contains("show"))
    document.body.classList.remove("no-scroll");
}
$("filterBtn").onclick = openFilter;
$("fbClose").onclick = closeFilter;
$("fbDone").onclick = closeFilter;
$("fbClearM").onclick = () => { selectedTags.clear(); renderFilterbar(); applyFilter(); };
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && $("filterbar").classList.contains("open")) closeFilter();
});
// 開著遮罩把視窗拉寬跨過 600px：桌面版沒有關閉鈕，強制收合以免鎖死捲動
matchMedia("(max-width: 600px)").addEventListener("change", (e) => { if (!e.matches) closeFilter(); });

// folder→tag 開關（tag-spec §4a／§11.2）：列狀態依「有無子資料夾檔案」與偏好即時反映
function updateFoldertagUI() {
  const has = hasSubfolderFiles(), on = foldertagOn();
  const sw = $("foldertagSwitch");
  $("foldertagRow").classList.toggle("disabled", !has);
  sw.disabled = !has;
  sw.classList.toggle("on", on);
  sw.setAttribute("aria-checked", String(on));
  $("foldertagSub").textContent = has ? "子資料夾名自動變成可篩選的標籤" : "目前資料夾沒有子資料夾";
}
$("foldertagSwitch").onclick = () => setFoldertag(!foldertagOn());

// 設定下拉選單
let obMenuLock = false;   // onboarding「資料夾標籤」spotlight 期間鎖住選單（onboarding.js 的 obSyncMenu 控制）
function closeSettings() {
  if (obMenuLock) return;
  $("settingsList").hidden = true;
  $("settingsBtn").setAttribute("aria-expanded", "false");
}
$("settingsBtn").onclick = (e) => {
  e.stopPropagation();
  const open = $("settingsList").hidden;
  $("settingsList").hidden = !open;
  $("settingsBtn").setAttribute("aria-expanded", String(open));
};
document.addEventListener("click", (e) => {
  if (!$("settingsList").hidden && !e.target.closest(".menu")) closeSettings();
});
document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeSettings(); });

// 捲動時：往下滑收起 Header，往上滑一點或回到最頂端時再顯示
let lastScrollY = 0;
window.addEventListener("scroll", () => {
  if (document.body.classList.contains("ob-active")) return;   // 教學進行中鎖捲動：頂欄不收合
  const y = window.scrollY;
  if (y <= 4) {
    bar.classList.remove("nav-hidden");          // 最頂端一律顯示
  } else if (y > lastScrollY + 4) {
    bar.classList.add("nav-hidden");             // 往下滑：收起
    closeSettings();
  } else if (y < lastScrollY - 4) {
    bar.classList.remove("nav-hidden");          // 往上滑：顯示
  }
  lastScrollY = y;
}, { passive: true });

// 預覽大小（欄數 + 裁切比例）
// 手機（≤430px）不提供「寬大」：寬版卡片會爆框跑版。其它視窗大小維持完整三選項。
const mqPhone = matchMedia("(max-width: 430px)");
const sizesFor = () => mqPhone.matches ? SIZES.filter(([, cls]) => cls !== "size-wide") : SIZES;
// 以 class 名持久化（比索引穩：手機／桌機可選清單不同，索引會錯位）。沿用舊的數字索引設定做一次性遷移。
let sizeCls = localStorage.getItem("wlib-size-cls")
  || (SIZES[+(localStorage.getItem("wlib-size") ?? 0)] || SIZES[0])[1];
// 把儲存的偏好對應到「此視窗實際可用」的選項：手機上若偏好是寬大，顯示退回第一個可用（但不覆寫偏好，回桌機仍是寬大）。
const resolveSize = () => { const a = sizesFor(); return a.find(([, cls]) => cls === sizeCls) || a[0]; };
function applySize() {
  const [name, cls] = resolveSize();
  grid.classList.remove("size-wide","size-std","size-compact");
  grid.classList.add(cls);
  $("sizeLbl").textContent = name;
}
function cycleSize() {
  const a = sizesFor(), cur = resolveSize()[1];
  sizeCls = a[(a.findIndex(([, cls]) => cls === cur) + 1) % a.length][1];
  localStorage.setItem("wlib-size-cls", sizeCls);
  applySize();
}
mqPhone.addEventListener("change", applySize);   // 跨越手機斷點（轉螢幕／縮視窗）時自動修正顯示
applySize();
