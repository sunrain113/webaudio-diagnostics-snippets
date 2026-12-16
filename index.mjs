/* @ts-self-types="./index.d.ts" */
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];

/**
 * Map a normalized slider position (0..1) logarithmically to frequency in Hz.
 *
 * @param {number} position - Normalized slider position between 0 and 1.
 * @param {number} [minHz=20] - Lower frequency bound in Hz.
 * @param {number} [maxHz=20000] - Upper frequency bound in Hz.
 * @returns {number} Mapped frequency in Hz.
 */
export function sliderToHz(position, minHz = 20, maxHz = 20000) {
  const clamped = Math.max(0, Math.min(1, Number(position) || 0));
  const lo = Math.max(1, minHz);
  const hi = Math.max(lo + 1, maxHz);
  return lo * Math.pow(hi / lo, clamped);
}

/**
 * Map a frequency in Hz inversely back to a normalized logarithmic slider position (0..1).
 *
 * @param {number} hz - Frequency in Hz.
 * @param {number} [minHz=20] - Lower frequency bound in Hz.
 * @param {number} [maxHz=20000] - Upper frequency bound in Hz.
 * @returns {number} Normalized slider position between 0 and 1.
 */
export function hzToSlider(hz, minHz = 20, maxHz = 20000) {
  const lo = Math.max(1, minHz);
  const hi = Math.max(lo + 1, maxHz);
  const clampedHz = Math.max(lo, Math.min(hi, Number(hz) || lo));
  return Math.log(clampedHz / lo) / Math.log(hi / lo);
}

/**
 * Convert a frequency in Hz into nearest 12-TET note name, MIDI note number, and cents offset.
 *
 * @param {number} hz - Input frequency in Hz.
 * @param {number} [a4Hz=440] - Reference concert pitch for A4 in Hz.
 * @returns {{note: string, midi: number, cents: number, referenceHz: number}}
 */
export function hzToNoteInfo(hz, a4Hz = 440) {
  const f = Math.max(1, Number(hz) || a4Hz);
  const exactMidi = 69 + 12 * Math.log2(f / a4Hz);
  const midi = Math.round(exactMidi);
  const cents = Math.round((exactMidi - midi) * 100);
  const noteIndex = ((midi % 12) + 12) % 12;
  const octave = Math.floor(midi / 12) - 1;
  const note = NOTE_NAMES[noteIndex] + String(octave);
  return { note, midi, cents, referenceHz: a4Hz };
}

/**
 * Fill an output audio buffer in-place with Paul Kellet -3 dB/octave pink noise.
 *
 * @template {ArrayLike<number>} T
 * @param {T} out - Preallocated sample buffer (e.g. Float32Array).
 * @param {() => number} [randomFn=Math.random] - Uniform [0, 1) PRNG function.
 * @returns {T} The filled buffer.
 */
export function fillPinkNoiseChannel(out, randomFn = Math.random) {
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
  for (let i = 0; i < out.length; i++) {
    const w = randomFn() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.96900 * b2 + w * 0.1538520;
    b3 = 0.86650 * b3 + w * 0.3104856;
    b4 = 0.55000 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.0168980;
    out[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
    b6 = w * 0.115926;
  }
  return out;
}

/**
 * Analyze stereo PCM buffers for peak dBFS, RMS dBFS, crest factor, DC offset, and 3+ sample clip runs.
 *
 * @param {ArrayLike<number>} left - Left channel PCM samples.
 * @param {ArrayLike<number>} [right=left] - Right channel PCM samples.
 * @param {number} [clipThreshold=0.999] - Sample amplitude threshold considered clipped.
 * @returns {{samples: number, peakDbfs: number, rmsDbfs: number, crestFactorDb: number, dcOffset: number, clipEvents: number}}
 */
export function analyzePcmSamples(left, right = left, clipThreshold = 0.999) {
  const len = Math.min(left.length, right.length);
  if (len === 0) {
    return { samples: 0, peakDbfs: -Infinity, rmsDbfs: -Infinity, crestFactorDb: 0, dcOffset: 0, clipEvents: 0 };
  }
  let peak = 0, sumSq = 0, sumDc = 0, run = 0, clipEvents = 0;
  for (let i = 0; i < len; i++) {
    const l = left[i], r = right[i];
    const absMax = Math.max(Math.abs(l), Math.abs(r));
    if (absMax > peak) peak = absMax;
    sumSq += (l * l + r * r) * 0.5;
    sumDc += (l + r) * 0.5;
    if (absMax >= clipThreshold) {
      run += 1;
      if (run === 3) clipEvents += 1;
    } else {
      run = 0;
    }
  }
  const rms = Math.sqrt(sumSq / len);
  const peakDbfs = peak > 0 ? 20 * Math.log10(peak) : -Infinity;
  const rmsDbfs = rms > 0 ? 20 * Math.log10(rms) : -Infinity;
  const crestFactorDb = Number.isFinite(peakDbfs) && Number.isFinite(rmsDbfs) ? peakDbfs - rmsDbfs : 0;
  return { samples: len, peakDbfs, rmsDbfs, crestFactorDb, dcOffset: sumDc / len, clipEvents };
}

/**
 * Compute the statistical median of numeric values without mutating the input array.
 *
 * @param {number[]} values - Array of numeric measurements.
 * @returns {number} Median value, or 0 for empty input.
 */
export function median(values) {
  if (!Array.isArray(values) || values.length === 0) return 0;
  const sorted = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 !== 0 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Estimate wireless/Bluetooth audio latency (ms) from visual vs. audio tap reaction trials.
 *
 * @param {number[]} visualTrialsMs - Visual flash reaction times in milliseconds.
 * @param {number[]} audioTrialsMs - Audio cue reaction times in milliseconds.
 * @param {number} [auditoryAdvantageMs=35] - Baseline human auditory-over-visual reaction advantage in ms.
 * @returns {number} Non-negative rounded latency estimate in milliseconds.
 */
export function estimateBluetoothLatencyMs(visualTrialsMs, audioTrialsMs, auditoryAdvantageMs = 35) {
  const delta = median(audioTrialsMs) - median(visualTrialsMs) + auditoryAdvantageMs;
  return Math.max(0, Math.round(delta));
}

/**
 * Compute synchronized visual hit and Web Audio schedule timestamps for A/V lip-sync testing.
 *
 * @param {number} originAudioTime - AudioContext clock origin in seconds.
 * @param {number} beatIndex - Zero-based beat index.
 * @param {number} [periodSec=1.0] - Beat interval in seconds.
 * @param {number} [offsetMs=0] - User-calibrated offset in milliseconds.
 * @returns {{visualHitTime: number, audioTime: number}}
 */
export function computeSyncAudioTime(originAudioTime, beatIndex, periodSec = 1.0, offsetMs = 0) {
  const visualHitTime = originAudioTime + (0.5 + beatIndex) * periodSec;
  const audioTime = visualHitTime - offsetMs / 1000;
  return { visualHitTime, audioTime };
}