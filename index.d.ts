export interface NoteInfo {
  note: string;
  midi: number;
  cents: number;
  referenceHz: number;
}

export interface PcmAnalysisResult {
  samples: number;
  peakDbfs: number;
  rmsDbfs: number;
  crestFactorDb: number;
  dcOffset: number;
  clipEvents: number;
}

export interface SyncAudioSchedule {
  visualHitTime: number;
  audioTime: number;
}

/** Map normalized slider position (0..1) logarithmically to frequency in Hz. */
export function sliderToHz(position: number, minHz?: number, maxHz?: number): number;

/** Map frequency in Hz inversely back to normalized logarithmic slider position (0..1). */
export function hzToSlider(hz: number, minHz?: number, maxHz?: number): number;

/** Convert frequency in Hz into nearest 12-TET note name, MIDI number, and cents offset. */
export function hzToNoteInfo(hz: number, a4Hz?: number): NoteInfo;

/** Fill a Float32Array/numeric buffer with Paul Kellet -3 dB/octave pink noise. */
export function fillPinkNoiseChannel<T extends ArrayLike<number> & { [index: number]: number }>(
  out: T,
  randomFn?: () => number,
): T;

/** Analyze stereo PCM samples for peak dBFS, RMS dBFS, crest factor, DC offset, and 3+ sample clip runs. */
export function analyzePcmSamples(
  left: ArrayLike<number>,
  right?: ArrayLike<number>,
  clipThreshold?: number,
): PcmAnalysisResult;

/** Compute statistical median of numeric trial samples without mutating the input array. */
export function median(values: number[]): number;

/** Estimate wireless/Bluetooth audio latency (ms) from visual vs audio tap trials. */
export function estimateBluetoothLatencyMs(
  visualTrialsMs: number[],
  audioTrialsMs: number[],
  auditoryAdvantageMs?: number,
): number;

/** Schedule Web Audio beep timestamp relative to a visual flash target with user delay compensation. */
export function computeSyncAudioTime(
  originAudioTime: number,
  beatIndex: number,
  periodSec?: number,
  offsetMs?: number,
): SyncAudioSchedule;
