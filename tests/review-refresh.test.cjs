// Run with: node --test tests/review-refresh.test.cjs
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = file => readFileSync(path.join(__dirname, "..", "js", file), "utf8");
const flush = async () => { for (let i = 0; i < 6; i++) await new Promise(setImmediate); };
const entry = (thumb = "youtube:old", extra = {}) => ({
  kind: "url", url: "https://www.youtube.com/watch?v=old", thumb,
  added: "2026-06-01", tags: [], _extra: {}, ...extra
});

function setup(list, options = {}) {
  const elements = new Map(), dialogs = [], notices = [];
  const calls = { refresh: 0, permission: 0, open: 0 };
  const element = id => {
    if (!elements.has(id)) elements.set(id, { open: false, hidden: false,
      close() { this.open = false; }, focus() {}, addEventListener() {} });
    return elements.get(id);
  };
  let permission = options.permission || "granted";
  const handle = { queryPermission: async () => permission,
    requestPermission: async () => { calls.permission++; return permission = options.grant || "granted"; } };
  class TestDate extends Date {
    constructor(...args) { super(...(args.length ? args : [options.expired ? "2027-02-01T12:00:00" : "2026-12-31T12:00:00"])); }
  }
  const context = vm.createContext({
    URL, Date: TestDate, console: { warn() {} }, $: element, items: [], urls: list, dirHandle: handle,
    allItems: () => context.urls, itemTs: it => Date.parse(it.added),
    hostOf: url => new URL(url).hostname, parseTagField: () => [],
    matchMedia: () => ({ matches: false }), MutationObserver: class { observe() {} disconnect() {} },
    window: { addEventListener() {} }, location: { hash: options.direct ? "#year-review" : "", pathname: "/", search: "" },
    history: { replaceState() {} }, obOn: !!options.onboarding,
    document: { body: {}, querySelector: () => null, querySelectorAll: () => [] },
    cancelReviewExport() {}, toast: message => notices.push(message),
    start: async () => {
      calls.refresh++;
      await options.refresh?.();
      if (options.fail) throw new Error("Refresh failed");
      context.urls = context.urls.map(it => context.isLegacy(it)
        ? { ...it, thumb: "thumbs/saved.webp", _extra: { "thumb-source": "youtube:old" } } : it);
    }
  });
  vm.runInContext(source("urls.js").split("// ---- CRUD")[0], context);
  context.isLegacy = vm.runInContext("needsYouTubeThumbMigration", context);
  vm.runInContext(source("year-review.js"), context);
  context.showReviewDialog = (title, message, actions) => {
    element("reviewDialog").open = true;
    dialogs.push({ title, message, actions });
  };
  context.openReview = () => { calls.open++; };
  return { context, handle, calls, dialogs, notices, element,
    run: code => vm.runInContext(code, context),
    click: label => dialogs.at(-1).actions.find(([text]) => text === label)[1]() };
}

test("old YouTube entries trigger exactly one refresh before the invitation", async () => {
  const s = setup([entry()]);
  s.context.reviewReady(); s.context.reviewReady();
  await flush();
  assert.equal(s.calls.refresh, 1);
  assert.equal(s.calls.permission, 0);
  assert.equal(s.context.urls[0].thumb, "thumbs/saved.webp");
  assert.equal(s.dialogs.at(-1).actions[0][0], "開始年度回顧");
  s.context.reviewReady();
  assert.equal(s.calls.refresh, 1);
});

test("saved, custom and failed thumbnails need no refresh, including a later visit", async () => {
  for (const thumb of ["thumbs/saved.webp", "thumbs/custom.webp", "favicon.png"]) {
    const s = setup([entry(thumb)]);
    s.context.reviewReady();
    await flush();
    assert.equal(s.calls.refresh, 0, thumb);
    assert.equal(s.dialogs.at(-1).actions[0][0], "開始年度回顧");
  }
});

test("a mixed library updates only the legacy subset", async () => {
  const custom = entry("thumbs/custom.webp", { url: "https://youtu.be/custom" });
  const s = setup([entry(""), custom, entry("favicon.png", { url: "https://youtu.be/failed" })]);
  s.context.reviewReady();
  await flush();
  assert.equal(s.calls.refresh, 1);
  assert.equal(s.context.urls[1], custom);
  assert.equal(s.context.urls[2].thumb, "favicon.png");
});

test("no YouTube, no annual entries, expired invite and direct route do not auto-refresh", async () => {
  for (const [list, options] of [
    [[entry("", { url: "https://example.com/" })], {}],
    [[entry("youtube:old", { added: "2025-06-01" })], {}],
    [[entry()], { expired: true }], [[entry()], { direct: true }], [[entry()], { onboarding: true }]
  ]) {
    const s = setup(list, options);
    s.context.reviewReady();
    await flush();
    assert.equal(s.calls.refresh, 0);
  }
});

test("missing permission waits for a user click before requesting access", async () => {
  const s = setup([entry()], { permission: "prompt" });
  s.context.reviewReady();
  await flush();
  assert.equal(s.calls.refresh, 0);
  assert.equal(s.calls.permission, 0);
  s.click("允許更新縮圖");
  await flush();
  assert.equal(s.calls.permission, 1);
  assert.equal(s.calls.refresh, 1);
  assert.equal(s.dialogs.at(-1).actions[0][0], "開始年度回顧");
});

test("denied access can be skipped without a refresh or repeated requests", async () => {
  const s = setup([entry()], { permission: "prompt", grant: "denied" });
  s.context.reviewReady();
  await flush();
  s.click("允許更新縮圖");
  await flush();
  assert.equal(s.calls.permission, 1);
  assert.equal(s.calls.refresh, 0);
  s.click("先開始年度回顧");
  assert.equal(s.calls.open, 1);
});

test("dismissing a running refresh prevents the invitation from reopening", async () => {
  let finish;
  const work = new Promise(resolve => { finish = resolve; });
  const s = setup([entry()], { refresh: () => work });
  s.context.reviewReady();
  await flush();
  s.context.closeReviewDialog();
  finish();
  await flush();
  assert.equal(s.calls.refresh, 1);
  assert.equal(s.element("reviewDialog").open, false);
  assert.equal(s.dialogs.length, 1);
});

test("refresh failure preserves the old entry and does not loop", async () => {
  const s = setup([entry()], { fail: true });
  s.context.reviewReady();
  await flush();
  s.run("reviewSeen = false");
  s.context.reviewReady();
  await flush();
  assert.equal(s.calls.refresh, 1);
  assert.equal(s.context.urls[0].thumb, "youtube:old");
  assert.equal(s.notices.length, 1);
  assert.equal(s.dialogs.at(-1).actions[0][0], "開始年度回顧");
});

test("changing folders during the permission check does not refresh the new folder", async () => {
  let finish;
  const s = setup([entry()]);
  s.handle.queryPermission = () => new Promise(resolve => { finish = resolve; });
  s.context.reviewReady();
  s.context.dirHandle = {};
  s.context.urls = [entry("thumbs/new-folder.webp")];
  finish("granted");
  await flush();
  assert.equal(s.calls.refresh, 0);
  assert.equal(s.context.urls[0].thumb, "thumbs/new-folder.webp");
  assert.equal(s.dialogs.at(-1).actions[0][0], "開始年度回顧");
});

test("the migration itself leaves saved/custom images untouched and saves failure fallback", async () => {
  const custom = entry("thumbs/custom.webp", { url: "https://youtu.be/custom" });
  const s = setup([entry(), entry("", { url: "https://youtu.be/fail" }), custom]);
  const saved = [], writes = [];
  s.context.saveYouTubeThumb = async url => {
    saved.push(url);
    return url.endsWith("fail") ? { thumb: "favicon.png", failed: true }
      : { thumb: "thumbs/saved.webp", failed: false };
  };
  s.context.reparseForWrite = async () => ({ entries: s.context.urls });
  s.context.writeText = async (handle, file, text) => writes.push({ handle, file, text });
  s.context.persistUrls = async () => {};
  assert.equal(await s.context.migrateYouTubeThumbs(), 1);
  assert.equal(saved.length, 2);
  assert.equal(writes.length, 1);
  assert.equal(s.context.urls[2].thumb, "thumbs/custom.webp");
  assert.equal(s.context.urls[1].thumb, "favicon.png");
  assert.equal(await s.context.migrateYouTubeThumbs(), 0);
  assert.equal(saved.length, 2);
});

test("the full folder refresh finishes migration and covers before offering the review", async () => {
  const s = setup([entry()]);
  const events = [];
  Object.assign(s.context, {
    status: {}, DB: { set: async () => {} },
    showLibrary() {}, render() {}, hasSubfolderFiles: () => true, foldertagPref: () => null,
    playFoldertagStep: () => events.push("tutorial"),
    loadUrls: async () => [entry()], loadFiles: async () => new Map(),
    generateThumbs: async onProgress => { events.push("covers"); onProgress?.(1); },
    saveYouTubeThumb: async () => { events.push("thumbnail"); return { thumb: "thumbs/saved.webp", failed: false }; },
    writeText: async () => events.push("write"), persistUrls: async () => {},
    reparseForWrite: async () => ({ entries: [entry()] })
  });
  s.context.document.createElement = () => ({ setAttribute() {} });
  vm.runInContext(source("folder.js"), s.context);
  s.context.scanDir = async (handle, prefix, found) => {
    events.push("scan");
    found.push({ path: "patterns/example.jpg", type: "image", ext: "jpg", entry: {
      name: "example.jpg", getFile: async () => ({ size: 100, lastModified: Date.parse("2026-06-01") })
    } });
  };
  s.context.reviewReady();
  await flush();
  assert.deepEqual(events, ["scan", "thumbnail", "write", "covers"]);
  assert.equal(s.context.urls[0].thumb, "thumbs/saved.webp");
  assert.equal(s.run("reviewScanning"), false);
  assert.equal(s.run("reviewThumbRefresh"), null);
  assert.equal(s.dialogs.at(-1).actions[0][0], "開始年度回顧");
});
