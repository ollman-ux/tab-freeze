
const DEFAULTS = {
  enabled: true,
  delayMinutes: 10,
  allowlist: [],
  theme: "midnight",
  stats: {}
};

async function settings() {
  const data = await chrome.storage.local.get(DEFAULTS);
  return {...DEFAULTS, ...data};
}
function isWebUrl(url="") {
  return url.startsWith("http://") || url.startsWith("https://");
}
async function protectedDownloadTabs() {
  try {
    const items = await chrome.downloads.search({state: "in_progress"});
    return new Set(items.map(x => x.tabId).filter(id => Number.isInteger(id) && id >= 0));
  } catch { return new Set(); }
}
async function scanTabs() {
  const s = await settings();
  const tabs = await chrome.tabs.query({});
  const downloading = await protectedDownloadTabs();
  const cutoff = Date.now() - s.delayMinutes * 60 * 1000;
  let discardedNow = 0;
  if (s.enabled) {
    for (const tab of tabs) {
      if (!tab.id || tab.active || tab.pinned || tab.audible || tab.incognito ||
          tab.discarded || tab.status === "loading" || tab.autoDiscardable === false ||
          downloading.has(tab.id) || s.allowlist.includes(new URL(tab.url || "about:blank").hostname) ||
          !isWebUrl(tab.url)) continue;
      const last = tab.lastAccessed || Date.now();
      if (last < cutoff) {
        try {
          const updated = await chrome.tabs.discard(tab.id);
          if (updated && updated.discarded) discardedNow++;
        } catch {}
      }
    }
  }
  const day = new Date().toISOString().slice(0,10);
  const stats = {...(s.stats || {})};
  if (!stats[day]) stats[day] = 0;
  stats[day] += discardedNow;
  const sorted = Object.keys(stats).sort();
  while (sorted.length > 7) delete stats[sorted.shift()];
  await chrome.storage.local.set({
    stats, lastScan: Date.now(), lastScanSuspended: discardedNow,
    totalSuspended: (s.totalSuspended || 0) + discardedNow
  });
  return {discardedNow, tabs: tabs.length};
}
chrome.runtime.onInstalled.addListener(async () => {
  const current = await chrome.storage.local.get(DEFAULTS);
  await chrome.storage.local.set({...DEFAULTS, ...current});
  chrome.alarms.create("tabfreeze-scan", {periodInMinutes: 1});
});
chrome.runtime.onStartup.addListener(() => {
  chrome.alarms.create("tabfreeze-scan", {periodInMinutes: 1});
});
chrome.alarms.onAlarm.addListener(alarm => {
  if (alarm.name === "tabfreeze-scan") scanTabs();
});
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  (async () => {
    if (msg.type === "SCAN_NOW") sendResponse(await scanTabs());
    else if (msg.type === "GET_OVERVIEW") {
      const s = await settings();
      const tabs = await chrome.tabs.query({});
      sendResponse({settings:s, tabs, lastScan:s.lastScan || null,
        lastScanSuspended:s.lastScanSuspended || 0,
        totalSuspended:s.totalSuspended || 0});
    }
  })();
  return true;
});
