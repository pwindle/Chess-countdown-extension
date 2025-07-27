console.log("Background service worker loaded");

let cachedVolume = 1;

chrome.storage.local.get(['volume'], ({ volume }) => {
  cachedVolume = volume !== undefined ? volume : 1;
});

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  console.log("Background received message:", msg);
  if (msg.type === 'updateIcon') {
    const base = msg.enabled ? 'enabled' : 'disabled';
    console.log("Using icon base:", base);

    chrome.action.setIcon({
      path: {
        16: `icons/${base}-16.png`,
        32: `icons/${base}-32.png`,
        48: `icons/${base}-48.png`,
        128: `icons/${base}-128.png`
      }
    });

    chrome.action.setBadgeBackgroundColor({ color: msg.enabled ? '#4CAF50' : '#F44336' });
  }
  if (msg.type === 'updateVolume') {
    cachedVolume = msg.volume;
  }
});
