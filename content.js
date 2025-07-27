'use strict';

const SPEECH_SPEED = 1.25;
const INTERVAL = 100; // ms
const ANTICIPATORY_ADJUSTMENT = INTERVAL / 1000 * 2;

let SPEAK_UNDER_SECONDS = 10;
let speakingEnabled = true;

chrome.storage.sync.get(['enabled', 'threshold'], ({ enabled, threshold }) => {
  speakingEnabled = enabled ?? true;
  SPEAK_UNDER_SECONDS = threshold ?? 10;
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'sync') {
    if (changes.enabled) {
      speakingEnabled = changes.enabled.newValue;
    }
    if (changes.threshold) {
      SPEAK_UNDER_SECONDS = changes.threshold.newValue;
    }
    if (changes.voiceChoice) {
      voiceFolder = changes.voiceChoice.newValue;
      audioMap = buildAudioMap(voiceFolder);
    }
    if (changes.volume) {
      cachedVolume = changes.volume.newValue / 100;
      if (currentAudio) {
        currentAudio.volume = cachedVolume;
      }
    }
  }
});

let lastSpokenSecond = null;
let currentAudio = null;
let voiceFolder = 'female_clean';
let audioMap = {};
let cachedVolume = 1;

chrome.storage.sync.get(['volume'], ({ volume }) => {
  cachedVolume = volume !== undefined ? volume / 100 : 1;
});

function buildAudioMap(folder) {
  const map = {};
  for (let i = 0; i <= 60; i++) {
    map[i] = chrome.runtime.getURL(`audio/${folder}/${i}.mp3`);
  }
  return map;
}

function updateAudioMapFromStorage() {
  chrome.storage.sync.get(['voiceChoice'], ({ voiceChoice }) => {
    voiceFolder = voiceChoice ?? 'female_clean';
    audioMap = buildAudioMap(voiceFolder);
  });
}

function playNumber(n) {
    if (currentAudio) {
        currentAudio.pause();
        currentAudio.currentTime = 0;
    }

    const audioSrc = audioMap[n];
    if (!audioSrc) return;
	
	  console.log(`Playing number ${n} at volume ${cachedVolume}`);

    currentAudio = new Audio(audioSrc);
    currentAudio.playbackRate = SPEECH_SPEED;
    currentAudio.volume = cachedVolume;
    currentAudio.play();
    currentAudio.onended = () => currentAudio = null;
}

function parseSeconds(text) {
    text = text.trim();

    let seconds = 0;

    if (text.includes(':')) {
        const parts = text.split(':').map(p => p.trim());
        if (parts.length === 2) {
            const minutes = parseInt(parts[0], 10);
            const secs = parseFloat(parts[1]);  // ✅ using float here

            if (isNaN(minutes) || isNaN(secs)) return null;

            seconds = minutes * 60 + secs;
        } else {
            return null;
        }
    } else {
        const onlySecs = parseFloat(text);
        if (isNaN(onlySecs)) return null;
        seconds = onlySecs;
    }

    seconds += 1; // compensate for update delay

    if (seconds < 10) {
        seconds -= ANTICIPATORY_ADJUSTMENT;
    }

    return seconds;
}


function checkTime() {
    const el = document.querySelector('#player-bottom .move-time-content');
    if (!el) return;

    const timeLeft = parseSeconds(el.textContent);
    if (timeLeft === null) return;

    let _speakUnderSeconds = SPEAK_UNDER_SECONDS;
    if (seconds < 10) {
        _speakUnderSeconds -= ANTICIPATORY_ADJUSTMENT;
    }

    const timeLeftInt = Math.floor(timeLeft);
    if (speakingEnabled && timeLeft <= SPEAK_UNDER_SECONDS && timeLeftInt !== lastSpokenSecond) {
        lastSpokenSecond = timeLeftInt;
        playNumber(timeLeftInt);
    }
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'updateSettings') {
    if (typeof msg.enabled === 'boolean') {
      speakingEnabled = msg.enabled;
    }
    if (typeof msg.threshold === 'number') {
      SPEAK_UNDER_SECONDS = msg.threshold;
    }
  }
  if (msg.type === 'updateVolume') {
    cachedVolume = msg.volume;
	console.log('Volume updated to:', cachedVolume);
  }
});


updateAudioMapFromStorage();
setInterval(checkTime, INTERVAL);
