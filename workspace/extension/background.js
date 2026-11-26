// Music Tuner service worker: the toolbar button (or Alt+Shift+M) toggles the on-page panel.

const YT_URL = /^https:\/\/(www|music)\.youtube\.com\//;
const TITLE = 'Music Tuner (Alt+Shift+M)';

async function hint(tabId, text, title) {
  try {
    await chrome.action.setBadgeText({ tabId, text });
    await chrome.action.setTitle({ tabId, title });
  } catch { /* tab closed */ }
}

async function togglePanel(tab) {
  if (!tab || !tab.id || !YT_URL.test(tab.url || '')) return;
  const msg = { type: 'mt-toggle-panel' };
  try {
    await chrome.tabs.sendMessage(tab.id, msg);
  } catch {
    // The tab was open before the extension was installed or reloaded, so the
    // content scripts are not there yet. Inject them, then toggle.
    try {
      const files = chrome.runtime.getManifest().content_scripts[0].js;
      await chrome.scripting.executeScript({ target: { tabId: tab.id }, files });
      // "show", not "toggle": saved settings may already have opened the panel
      await chrome.tabs.sendMessage(tab.id, { type: 'mt-show-panel' });
    } catch (e) {
      // e.g. a copy left over from an older version still owns the page
      await hint(tab.id, '↻', 'Music Tuner: reload this tab to use it');
      throw e;
    }
  }
  await hint(tab.id, '', TITLE);
}

chrome.action.onClicked.addListener((tab) => {
  togglePanel(tab).catch((e) => console.warn('[Music Tuner] toggle failed', e));
});
