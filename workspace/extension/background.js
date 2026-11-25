// Music Tuner service worker: the toolbar button (or Alt+Shift+M) toggles the on-page panel.

const YT_URL = /^https:\/\/(www|music)\.youtube\.com\//;

async function togglePanel(tab) {
  if (!tab || !tab.id || !YT_URL.test(tab.url || '')) return;
  const msg = { type: 'mt-toggle-panel' };
  try {
    await chrome.tabs.sendMessage(tab.id, msg);
  } catch {
    // The tab was open before the extension was installed or reloaded, so the
    // content scripts are not there yet. Inject them, then toggle.
    const files = chrome.runtime.getManifest().content_scripts[0].js;
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files });
    await chrome.tabs.sendMessage(tab.id, msg);
  }
}

chrome.action.onClicked.addListener((tab) => {
  togglePanel(tab).catch((e) => console.warn('[Music Tuner] toggle failed', e));
});
