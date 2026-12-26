# Web Audio API Diagnostics Snippets (Vanilla JS)

> **[📘 Read the Docs](https://webaudio-diagnostics-snippets.readthedocs.io/en/latest/)** · **[🏛️ Zenodo DOI `10.5281/zenodo.25320155`](https://zenodo.org/records/25320155)** · **[🗄️ Internet Archive](https://archive.org/details/webaudio-diagnostics-snippets-v1.3.1)** · **[📑 Figshare DOI `10.6084/m9.figshare.35358652`](https://figshare.com/articles/code/webaudio-diagnostics-snippets_v1_3_1_Zero-Dependency_Web_Audio_API_Diagnostic_Helpers_for_Browser_Acoustic_Hardware_Testing/35358652)** · **[📦 JSR Package](https://jsr.io/@sunrain113/webaudio-diagnostics-snippets)** · **[🎛️ 4.8 KB Offline Bench (itch.io)](https://sunrain113.itch.io/soundtesthq-webaudio-bench)** · **[🤗 Hugging Face Space](https://huggingface.co/spaces/jacksong113/webaudio-room-mode-diagnostics)** · **[🌐 GitHub Pages](https://sunrain113.github.io/webaudio-diagnostics-snippets/)** · **[🏔️ Codeberg Pages](https://jacksong.codeberg.page/webaudio-diagnostics-snippets/)** · **[🦊 GitLab Mirror](https://gitlab.com/szengning/webaudio-diagnostics-snippets)** · **[🧰 SourceForge](https://sourceforge.net/projects/webaudio-diagnostics-snippets/)** · **[🗂️ Carrd](https://jacksong113.carrd.co/)** · **[🔗 Beacons](https://beacons.ai/jacksong113)** <!-- TIER2_TOP_BAR -->

Production-tested, zero-dependency Web Audio API patterns extracted from building **[SoundTestHQ](https://soundtesthq.com/)** — a free, zero-upload suite of 13 browser-native audio diagnostics (available in English, Portuguese, Japanese, and German).

All snippets run strictly client-side in browser memory with no build step, no frameworks, and no external DSP dependencies.

- **GitHub Pages Documentation:** **[Live Reference](https://sunrain113.github.io/webaudio-diagnostics-snippets/)**
- **Interactive Micro-Demos & Write-Ups:** **[CodePen](https://codepen.io/Jack-Song/pen/xbdevaa)** · **[JSFiddle](https://jsfiddle.net/5mzxc13k/)** · **[GitHub Gist](https://gist.github.com/sunrain113/89e3c4e4435834a5c7a580cd943381d7)** · **[DEV.to](https://dev.to/jack_song_638b02c614b3d97/building-a-click-free-20-hz-20-khz-web-audio-tone-generator-12-tet-pitch-readout-and-isolated-lr-4jd5)** · **[Hashnode](https://minigamedaily.hashnode.dev/click-free-20hz-20khz-web-audio-tone-generator-lr-stereo-vanilla-js)**
- **Run Unit Tests (Node 18+):** `npm test` (`8/8` zero-dependency assertions in `test.mjs`)

---

## Live Browser Demos

- **440 Hz Reference Pitch & Multi-Waveform Synth:** [Online Tone Generator](https://soundtesthq.com/tone-generator)
- **Isolated Left / Right Stereo Wiring Check:** [Left & Right Stereo Audio Test](https://soundtesthq.com/left-right-audio-test)
- **Multilingual Web Audio Hubs:** [Deutsch](https://soundtesthq.com/de) · [日本語](https://soundtesthq.com/ja) · [Português](https://soundtesthq.com/pt)
- **Stereo L/R & Dual-Trace Oscilloscope:** [SoundTestHQ Online Sound Test](https://soundtesthq.com/)
- **Speaker Polarity & 3-Band Driver Pink Noise:** [Online Speaker Test](https://soundtesthq.com/speaker-test)
- **Blind L/R Ear Check & Balance Trim:** [Online Headphone Test](https://soundtesthq.com/headphone-test)
- **Discrete 5.1 / 7.1 Channel Routing & 3D HRTF Preview:** [5.1 & 7.1 Surround Sound Test](https://soundtesthq.com/surround-sound-test)
- **Sub-Bass Extension & Driver Rattle Check (20–250 Hz):** [Online Bass Test](https://soundtesthq.com/bass-test)
- **20 Hz–20 kHz Logarithmic Tone Generator:** [Online Frequency Test](https://soundtesthq.com/frequency-test)
- **Sample-Accurate A/V Lip-Sync Metronome (`-100 ms` to `+400 ms`):** [Online Audio Delay Test](https://soundtesthq.com/audio-delay-test)
- **Zero-Upload MP3/WAV/FLAC Clipping & FFT Inspector:** [Online Audio Quality Test](https://soundtesthq.com/audio-quality-test)
- **Two-Stage Bluetooth & Gaming Latency Estimator:** [Online Audio Latency Test](https://soundtesthq.com/audio-latency-test)
- **165 Hz Speaker Water Eject & 140–400 Hz Dust Sweep:** [Online Speaker Cleaner](https://soundtesthq.com/speaker-cleaner)

---

## 1. Bypassing iOS Safari's Physical Mute Switch (`navigator.audioSession`)

On iOS Safari, Web Audio defaults to the `ambient` session and plays silently when the hardware Ring/Silent switch is down. Setting `navigator.audioSession.type = 'playback'` before resuming `AudioContext` switches output to the media playback channel:

```js
function ensureAudioContext(actx) {
  if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
    try { navigator.audioSession.type = 'playback'; } catch (e) {}
  }
  if (actx && actx.state !== 'running' && actx.state !== 'closed') {
    actx.resume().catch(function () {});
  }
}
```

---

## 2. Discrete 5.1 / 7.1 `ChannelMergerNode` vs. 3D HRTF `PannerNode`

Checks `actx.destination.maxChannelCount` so HDMI/USB multichannel PCM setups route discreetly by SMPTE index (`FL=0, FR=1, C=2, LFE=3, SL/SR=4/5 or 6/7`), while stereo devices automatically switch to 3D HRTF spatial preview:

```js
function routeSurroundNode(actx, sourceEnv, masterGain, layout, cfg) {
  var needed = layout === '7.1' ? 8 : 6;
  var maxCh = actx.destination.maxChannelCount || 2;
  var discrete = maxCh >= needed;

  actx.destination.channelCount = discrete ? needed : Math.min(2, maxCh);
  actx.destination.channelCountMode = 'explicit';
  actx.destination.channelInterpretation = discrete ? 'discrete' : 'speakers';

  if (discrete) {
    var merger = actx.createChannelMerger(needed);
    var chIdx = layout === '7.1' ? cfg.ch71 : cfg.ch51;
    sourceEnv.connect(merger, 0, chIdx);
    merger.connect(masterGain);
    return merger;
  }

  if (!cfg.lfe && actx.createPanner) {
    var panner = actx.createPanner();
    panner.panningModel = 'HRTF';
    var rad = ((layout === '7.1' ? cfg.az71 : cfg.az51) * Math.PI) / 180;
    panner.positionX.value = Math.sin(rad) * 2;
    panner.positionY.value = 0;
    panner.positionZ.value = -Math.cos(rad) * 2;
    sourceEnv.connect(panner);
    panner.connect(masterGain);
    return panner;
  }

  sourceEnv.connect(masterGain);
  return null;
}
```

---

## 3. Sample-Accurate A/V Lip-Sync Lookahead Scheduler

Deriving both 60fps canvas animation and short oscillator clicks from `actx.currentTime` removes JavaScript `setInterval` jitter (`15–40 ms`) when measuring Bluetooth or HDMI lip-sync lag:

```js
function scheduleSyncClicks(actx, originAudioTime, nextBeatIdx, periodSec, offsetMs, scheduleClickAt) {
  var lookahead = actx.currentTime + 0.35;
  while (true) {
    var visualHitTime = originAudioTime + (0.5 + nextBeatIdx) * periodSec;
    var audioTime = visualHitTime - (offsetMs / 1000);
    if (audioTime > lookahead) break;
    if (audioTime > actx.currentTime + 0.01) {
      scheduleClickAt(audioTime);
    }
    nextBeatIdx++;
  }
  return nextBeatIdx;
}
```

---

## 4. Paul Kellet 7-Tap Pink Noise Buffer (Zero Dependencies)

Generates a seamless looping pink noise buffer at native `actx.sampleRate` for woofer (`40–200 Hz`), midrange (`300 Hz–3 kHz`), and tweeter (`4–16 kHz`) `BiquadFilterNode` speaker checks:

```js
function createPinkNoiseBuffer(actx, seconds) {
  var len = Math.floor(actx.sampleRate * (seconds || 3));
  var buffer = actx.createBuffer(1, len, actx.sampleRate);
  var out = buffer.getChannelData(0);
  var b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (var i = 0; i < len; i++) {
    var w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168980;
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return buffer;
}
```

---

## 5. Zero-Upload Audio File Peak dBFS, Clipping Runs & DC Offset (`decodeAudioData`)

Used in **[Audio Quality Test](https://soundtesthq.com/audio-quality-test)** to inspect local MP3, WAV, FLAC, AAC, M4A, OGG, and WebM files strictly in browser RAM without uploading anything:

```js
async function inspectAudioFile(file, actx) {
  const audioBuffer = await actx.decodeAudioData(await file.arrayBuffer());
  const left = audioBuffer.getChannelData(0);
  const right = audioBuffer.numberOfChannels > 1 ? audioBuffer.getChannelData(1) : left;

  let peak = 0, sumSq = 0, sumDc = 0, run = 0, clipEvents = 0;
  for (let i = 0; i < audioBuffer.length; i++) {
    const absMax = Math.max(Math.abs(left[i]), Math.abs(right[i]));
    if (absMax > peak) peak = absMax;
    sumSq += (left[i] * left[i] + right[i] * right[i]) * 0.5;
    sumDc += (left[i] + right[i]) * 0.5;
    if (absMax >= 0.999) {
      if (++run === 3) clipEvents++;
    } else {
      run = 0;
    }
  }
  const rms = Math.sqrt(sumSq / audioBuffer.length);
  return {
    peakDbfs: peak > 0 ? 20 * Math.log10(peak) : -Infinity,
    rmsDbfs: rms > 0 ? 20 * Math.log10(rms) : -Infinity,
    dcOffset: sumDc / audioBuffer.length,
    clipEvents,
  };
}
```

---

## 6. Two-Stage Visual-Baseline Bluetooth Audio Latency Estimator

Used in **[Audio Latency Test](https://soundtesthq.com/audio-latency-test)** (paired with our **[Audio Latency vs. Audio Delay Benchmarks](https://soundtesthq.com/guides/audio-latency-vs-audio-delay-benchmarks)** guide) to estimate wireless headset lag without a physical loopback cable:

```js
function median(arr) {
  const s = arr.slice().sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function estimateBluetoothLatencyMs(visualTrialsMs, audioTrialsMs) {
  const AUDITORY_ADVANTAGE_MS = 35; // human auditory RT is ~35ms faster than visual RT
  return Math.max(0, Math.round((median(audioTrialsMs) - median(visualTrialsMs)) + AUDITORY_ADVANTAGE_MS));
}
```

---

## 7. Click-Free Sub-Bass Gain Ramps & Exponential 20 Hz–20 kHz Sweeps

Used in **[Online Bass Test](https://soundtesthq.com/bass-test)** and **[Online Frequency Test](https://soundtesthq.com/frequency-test)** to eliminate DC-step speaker pops at `20–60 Hz` and keep octave slider travel uniform across `20 Hz–20 kHz`:

```js
function startClickFreeTone(actx, masterGain, startHz, targetGain, waveform = 'sine') {
  const now = actx.currentTime;
  const osc = actx.createOscillator();
  const env = actx.createGain();
  osc.type = waveform;
  osc.frequency.setValueAtTime(startHz, now);
  env.gain.setValueAtTime(0.0001, now);
  env.gain.linearRampToValueAtTime(targetGain, now + 0.025);
  osc.connect(env);
  env.connect(masterGain);
  osc.start(now);
  return { osc, env };
}

function scheduleOctaveSweep(actx, osc, startHz, endHz, durationSec) {
  const now = actx.currentTime;
  osc.frequency.cancelScheduledValues(now);
  osc.frequency.setValueAtTime(Math.max(1, startHz), now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(1, endHz), now + durationSec);
}
```

---

## 8. Lookahead-Scheduled 165 Hz Speaker Water-Eject Pulse & Click-Free Teardown

Used in **[Online Speaker Cleaner](https://soundtesthq.com/speaker-cleaner)** (paired with our **[Online Speaker Test](https://soundtesthq.com/speaker-test)** for post-eject stereo verification) to pulse `165 Hz` water-eject bursts on a `250 ms` Web Audio lookahead clock, sweep `140–400 Hz` exponentially for dust loosening, override iOS Safari's hardware mute switch (`navigator.audioSession.type = 'playback'`), and tear down nodes without pops using `cancelAndHoldAtTime`:

```js
function ensurePlaybackSession(actx) {
  if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
    try { navigator.audioSession.type = 'playback'; } catch (e) {}
  }
  if (actx && actx.state !== 'running' && actx.state !== 'closed') {
    actx.resume().catch(function () {});
  }
}

function schedulePulse(gainParam, t) {
  gainParam.setValueAtTime(0.001, t);
  gainParam.linearRampToValueAtTime(0.86, t + 0.025);
  gainParam.setValueAtTime(0.86, t + 0.43);
  gainParam.linearRampToValueAtTime(0.001, t + 0.465);
}

function scheduleEjectLookahead(actx, mixGain, state) {
  const horizon = actx.currentTime + 0.25;
  if (state.nextStepTime < actx.currentTime) state.nextStepTime = actx.currentTime + 0.01;
  while (state.nextStepTime <= horizon) {
    schedulePulse(mixGain.gain, state.nextStepTime);
    state.nextStepTime += 0.6;
  }
}

function scheduleDustSweep(oscFreqParam, t, sweepDir) {
  const fStart = sweepDir > 0 ? 140 : 400;
  const fEnd = sweepDir > 0 ? 400 : 140;
  oscFreqParam.setValueAtTime(fStart, t);
  oscFreqParam.exponentialRampToValueAtTime(fEnd, t + 2.0);
}

function teardownGraph(actx, graph) {
  if (!graph) return;
  const now = actx ? actx.currentTime : 0;
  for (const gainNode of graph.gains) {
    const param = gainNode.gain;
    if (actx) {
      if (typeof param.cancelAndHoldAtTime === 'function') {
        try { param.cancelAndHoldAtTime(now); } catch (e) {}
      } else {
        param.cancelScheduledValues(now);
        param.setValueAtTime(param.value, now);
      }
      param.setTargetAtTime(0, now, 0.015);
    }
  }
  setTimeout(function () {
    for (const node of graph.nodes) {
      try { if (node.stop) node.stop(); } catch (e) {}
      try { if (node.disconnect) node.disconnect(); } catch (e) {}
    }
  }, 70);
}
```

<!-- TIER2_MIRRORS_START -->
## Documentation, Permanent DOI & Interactive Mirrors

- **Technical Documentation (Read the Docs):** [webaudio-diagnostics-snippets.readthedocs.io/en/latest/](https://webaudio-diagnostics-snippets.readthedocs.io/en/latest/)
- **Citable Software Archive (CERN Zenodo):** [Record `25320155` — DOI `10.5281/zenodo.25320155`](https://zenodo.org/records/25320155)
- **Internet Archive Release Snapshot (1.3.1):** [archive.org/details/webaudio-diagnostics-snippets-v1.3.1](https://archive.org/details/webaudio-diagnostics-snippets-v1.3.1)
- **Citable Code Archive (Figshare):** [Record `35358652` — DOI `10.6084/m9.figshare.35358652`](https://figshare.com/articles/code/webaudio-diagnostics-snippets_v1_3_1_Zero-Dependency_Web_Audio_API_Diagnostic_Helpers_for_Browser_Acoustic_Hardware_Testing/35358652)
- **JSR Registry (`@sunrain113/webaudio-diagnostics-snippets`):** [jsr.io/@sunrain113/webaudio-diagnostics-snippets](https://jsr.io/@sunrain113/webaudio-diagnostics-snippets)
- **4.8 KB Standalone Offline HTML5 Bench (itch.io):** [sunrain113.itch.io/soundtesthq-webaudio-bench](https://sunrain113.itch.io/soundtesthq-webaudio-bench)
- **Hugging Face Static Space (Room-Mode & 12-TET Sandbox):** [huggingface.co/spaces/jacksong113/webaudio-room-mode-diagnostics](https://huggingface.co/spaces/jacksong113/webaudio-room-mode-diagnostics) ([Direct Static App](https://jacksong113-webaudio-room-mode-diagnostics.static.hf.space/index.html))
- **GitHub Pages Interactive Reference:** [sunrain113.github.io/webaudio-diagnostics-snippets/](https://sunrain113.github.io/webaudio-diagnostics-snippets/)
- **Git Mirrors & Codeberg Pages:** [Codeberg Repository](https://codeberg.org/jacksong/webaudio-diagnostics-snippets) · [Codeberg Pages Static Sandbox](https://jacksong.codeberg.page/webaudio-diagnostics-snippets/) · [GitLab Public Mirror](https://gitlab.com/szengning/webaudio-diagnostics-snippets)
- **Open-Source Index & Hardware Build Logs:** [SourceForge](https://sourceforge.net/projects/webaudio-diagnostics-snippets/) · [Black Duck Open Hub](https://openhub.net/p/webaudio-diagnostics-snippets) · [Hackaday.io Project](https://hackaday.io/project/207806-web-audio-acoustic-room-mode-calibration-suite) · [Hackaday.io Build Log #2 (scheduler.yield() FFT & 5 KB Bench)](https://hackaday.io/project/207806-web-audio-acoustic-room-mode-calibration-suite/log/254670-eliminating-1208-ms-browser-fft-inp-spikes-with-scheduleryield-5-kb-offline-web-audio-bench)
- **Runnable Single-File Micro-Demos:** [GitHub Gist](https://gist.github.com/sunrain113/89e3c4e4435834a5c7a580cd943381d7) · [CodePen](https://codepen.io/Jack-Song/pen/xbdevaa) · [JSFiddle](https://jsfiddle.net/5mzxc13k/)
- **Multilingual Engineering Write-Ups:** [DEV.to (scheduler.yield() WAV/FLAC FFT)](https://dev.to/jack_song_638b02c614b3d97/using-scheduleryield-to-fix-inp-spikes-in-browser-wavflac-fft-analysis-plus-inlining-99-kb-css-3m0p) · [Hashnode](https://minigamedaily.hashnode.dev/scheduler-yield-browser-wav-flac-fft-inp-css-inline) · [Qiita (JA)](https://qiita.com/jscksong/items/a9ed997963061cbce6d0) · [Zenn (JA, 4.8 KB Bench & Blind A/B Quiz)](https://zenn.dev/jacksong/articles/2738f5cdda140f) · [TabNews (pt-BR)](https://www.tabnews.com.br/jacksong/como-eliminamos-picos-de-1-208-ms-de-inp-na-analise-fft-de-wav-flac-no-navegador-usando-scheduler-yield-e-css-100-por-cento-inline) · [Ginger Audio 5-Minute Monitor & Subwoofer Pre-Mix Check Guide](https://www.gingeraudio.com/blog/monitor-subwoofer-pre-mix-check)
- **Project Hubs:** [StackShare](https://stackshare.io/szengning/gefeisites-zero-dependency-web-audio-and-vanilla-js-stack) · [about.me](https://about.me/jacksong113) · [Carrd Portfolio](https://jacksong113.carrd.co/) · [Beacons Hub](https://beacons.ai/jacksong113)

### Citation (BibTeX)

``bibtex
@software{song_2026_webaudio_diagnostics,
  author       = {Song, Jack},
  title        = {Web Audio API Diagnostics Snippets (Vanilla JS)},
  year         = 2026,
  publisher    = {Zenodo},
  version      = {v1.3.1},
  doi          = {10.5281/zenodo.25320155},
  url          = {https://zenodo.org/records/25320155}
}
``
<!-- TIER2_MIRRORS_END -->

## License

MIT — built for the web audio community by [SoundTestHQ](https://soundtesthq.com/).
