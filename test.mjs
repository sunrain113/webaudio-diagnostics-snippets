import test from 'node:test';
import assert from 'node:assert/strict';
import {
  sliderToHz,
  hzToSlider,
  hzToNoteInfo,
  fillPinkNoiseChannel,
  analyzePcmSamples,
  median,
  estimateBluetoothLatencyMs,
  computeSyncAudioTime,
} from './index.mjs';

test('logarithmic 20 Hz - 20 kHz slider mapping round-trips cleanly', () => {
  assert.equal(Math.round(sliderToHz(0, 20, 20000)), 20);
  assert.equal(Math.round(sliderToHz(1, 20, 20000)), 20000);
  const midHz = sliderToHz(0.5, 20, 20000);
  assert.ok(Math.abs(midHz - Math.sqrt(20 * 20000)) < 1e-6);
  assert.ok(Math.abs(hzToSlider(440, 20, 20000) - Math.log(22) / Math.log(1000)) < 1e-9);
  assert.ok(Math.abs(sliderToHz(hzToSlider(440, 20, 20000), 20, 20000) - 440) < 1e-9);
  assert.ok(Math.abs(sliderToHz(hzToSlider(165, 20, 20000), 20, 20000) - 165) < 1e-6);
});

test('hzToNoteInfo identifies A4 = 440 Hz and C4 = 261.63 Hz with cents offset', () => {
  const a4 = hzToNoteInfo(440);
  assert.equal(a4.note, 'A4');
  assert.equal(a4.midi, 69);
  assert.equal(a4.cents, 0);
  const c4 = hzToNoteInfo(261.6256);
  assert.equal(c4.note, 'C4');
  assert.equal(c4.midi, 60);
  assert.equal(c4.cents, 0);
});

test('fillPinkNoiseChannel produces bounded non-silent samples', () => {
  let seed = 42;
  const deterministicRng = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 0x100000000;
  };
  const buf = fillPinkNoiseChannel(new Float32Array(4096), deterministicRng);
  let maxAbs = 0, sumSq = 0;
  for (let i = 0; i < buf.length; i++) {
    maxAbs = Math.max(maxAbs, Math.abs(buf[i]));
    sumSq += buf[i] * buf[i];
  }
  assert.ok(maxAbs > 0.1 && maxAbs < 1.5);
  assert.ok(Math.sqrt(sumSq / buf.length) > 0.03);
});

test('analyzePcmSamples computes -6.02 dBFS sine peak and 0 clipping runs', () => {
  const N = 4800;
  const left = new Float32Array(N);
  for (let i = 0; i < N; i++) left[i] = 0.5 * Math.sin((2 * Math.PI * 100 * i) / 48000);
  const report = analyzePcmSamples(left, left);
  assert.equal(report.samples, N);
  assert.equal(report.clipEvents, 0);
  assert.ok(Math.abs(report.peakDbfs - -6.0206) < 0.02);
  assert.ok(Math.abs(report.crestFactorDb - 3.0103) < 0.03);
  assert.ok(Math.abs(report.dcOffset) < 1e-5);
});

test('analyzePcmSamples counts 3+ consecutive clipped samples accurately', () => {
  const samples = new Float32Array([0.2, 1.0, 1.0, -1.0, 1.0, 0.1, 1.0, 1.0, 0.3, -1.0, -1.0, -1.0]);
  const report = analyzePcmSamples(samples);
  assert.equal(report.clipEvents, 2);
  assert.ok(Math.abs(report.peakDbfs) < 1e-6);
});

test('median handles odd and even trial lists without mutating input', () => {
  const arr = [240, 190, 215, 310, 205];
  assert.equal(median(arr), 215);
  assert.deepEqual(arr, [240, 190, 215, 310, 205]);
  assert.equal(median([200, 220, 240, 260]), 230);
});

test('estimateBluetoothLatencyMs compensates for 35ms auditory advantage', () => {
  assert.equal(estimateBluetoothLatencyMs([220, 215, 225, 218, 222], [365, 370, 360, 372, 368]), 183);
  assert.equal(estimateBluetoothLatencyMs([300], [240]), 0);
});

test('computeSyncAudioTime offsets audio schedule inversely to positive delay ms', () => {
  const res = computeSyncAudioTime(10.0, 2, 0.8, 120);
  assert.ok(Math.abs(res.visualHitTime - 12.0) < 1e-9);
  assert.ok(Math.abs(res.audioTime - 11.88) < 1e-9);
});