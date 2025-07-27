document.addEventListener('DOMContentLoaded', () => {
  const enableToggle = document.getElementById('enableToggle');
  const speakThreshold = document.getElementById('speakThreshold');
  const thresholdLabel = document.getElementById('thresholdLabel');
  const volumeSlider = document.getElementById('volume');
  const voiceRadios = document.querySelectorAll('input[name="voiceChoice"]');

  function sendSettingToTabs(payload) {
    chrome.tabs.query({ url: "*://*.chess.com/*" }, tabs => {
      for (const tab of tabs) {
        chrome.tabs.sendMessage(tab.id, { type: 'updateSettings', ...payload });
      }
    });
  }

  // Load all settings
  chrome.storage.sync.get(['enabled', 'threshold', 'volume', 'voiceChoice'], (data) => {
    const isEnabled = data.enabled ?? true;
    const speakFrom = data.threshold ?? 60;
    const volume = data.volume ?? 100;
    const selectedVoice = data.voiceChoice ?? 'female_clean';

    enableToggle.checked = isEnabled;
    speakThreshold.value = speakFrom;
    thresholdLabel.textContent = speakFrom;
    volumeSlider.value = volume;
    volumeValue.textContent = volume;

    const selectedRadio = document.querySelector(`input[name="voiceChoice"][value="${selectedVoice}"]`);
    if (selectedRadio) selectedRadio.checked = true;

    chrome.runtime.sendMessage({ type: 'updateIcon', enabled: isEnabled });
  });

  // Toggle enabled
  enableToggle.addEventListener('change', () => {
    const enabled = enableToggle.checked;
    chrome.storage.sync.set({ enabled });
    chrome.runtime.sendMessage({ type: 'updateIcon', enabled });
    sendSettingToTabs({ enabled });
  });

  // Update threshold
  speakThreshold.addEventListener('input', () => {
    const value = parseInt(speakThreshold.value, 10);
    thresholdLabel.textContent = value;
    
	sendSettingToTabs({ threshold: value });
  });
  speakThreshold.addEventListener('change', () => {
    const value = parseInt(speakThreshold.value, 10);
    
	chrome.storage.sync.set({ threshold: value });
  });

  // Update volume
  const volumeValue = document.getElementById('volumeValue');
  volumeSlider.addEventListener('input', (e) => {
    const volume = parseInt(e.target.value, 10);
    volumeValue.textContent = volume;
    sendSettingToTabs({ volume });
  });
  volumeSlider.addEventListener('change', (e) => {
    const volume = parseInt(e.target.value, 10);
    volumeValue.textContent = volume;
    chrome.storage.sync.set({ volume });
  });

  // Update voice
  voiceRadios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (radio.checked) {
        chrome.storage.sync.set({ voiceChoice: radio.value });
        chrome.runtime.sendMessage({ type: 'updateVoice', voice: radio.value });
      }
    });
  });
});
