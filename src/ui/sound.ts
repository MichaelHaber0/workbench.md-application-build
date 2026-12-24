import type { Prefs } from './store';
let ctx: AudioContext | null = null;
/** Short synthetic clicks. Off until you turn them on, and never the only signal that something happened. */
export function ding(p: Prefs, k: 'in' | 'out' | 'no') { if (p.mute) return; try { ctx ??= new AudioContext(); const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(k === 'in' ? 320 : k === 'out' ? 230 : 140, t); o.frequency.exponentialRampToValueAtTime(k === 'in' ? 190 : k === 'out' ? 330 : 110, t + 0.05); g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.0006, t + (k === 'no' ? 0.16 : 0.09)); o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 0.2); } catch { /* sound is optional */ } }
let tone: { o: OscillatorNode; g: GainNode } | null = null;
/** Plays the tone a device computes, only while the user has asked to hear it. */
export function setTone(f: number | null, level: number) { if (f === null || level <= 0) { if (tone) { tone.o.stop(); tone = null; } return; } ctx ??= new AudioContext(); if (!tone) { const o = ctx.createOscillator(), g = ctx.createGain(); o.connect(g).connect(ctx.destination); o.start(); tone = { o, g }; } tone.o.frequency.value = Math.max(40, Math.min(8000, f)); tone.g.gain.value = Math.min(0.12, level * 0.12); }
