/**
 * useAlertSystem — 3-tier burnout intervention: audio + desktop notifications.
 *
 * Tier 1 (60–74%): Visual only — handled in UI (pulsing gauge ring).
 * Tier 2 (75–84%): 2-beep chime + "High Burnout" desktop notification.
 * Tier 3 (85%+):   3 rapid urgent beeps + "CRITICAL" desktop notification.
 * Break Complete:   C-major success arpeggio + positive notification.
 *
 * Exports: alertsEnabled, toggleAlerts — persisted to localStorage.
 */
import { useCallback, useEffect, useRef, useState } from 'react';

// ── Web Audio helpers ──────────────────────────────────────────────────────

function getAudioCtx() {
  if (!window.__vyAudioCtx || window.__vyAudioCtx.state === 'closed') {
    window.__vyAudioCtx = new (window.AudioContext || window.webkitAudioContext)();
  }
  return window.__vyAudioCtx;
}

/** Tier 2 — 2 descending sawtooth chirps */
function play2Beeps() {
  try {
    const ctx = getAudioCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    for (let i = 0; i < 2; i++) {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(880, now + i * 0.38);
      osc.frequency.linearRampToValueAtTime(440, now + i * 0.38 + 0.30);
      gain.gain.setValueAtTime(0, now + i * 0.38);
      gain.gain.linearRampToValueAtTime(0.28, now + i * 0.38 + 0.03);
      gain.gain.linearRampToValueAtTime(0,    now + i * 0.38 + 0.32);
      osc.start(now + i * 0.38);
      osc.stop(now  + i * 0.38 + 0.38);
    }
  } catch (e) {
    console.warn('[useAlertSystem] tier2 audio:', e.message);
  }
}

/** Tier 3 — 3 rapid square-wave alarms */
function play3UrgentBeeps() {
  try {
    const ctx = getAudioCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;
    for (let i = 0; i < 3; i++) {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'square';
      osc.frequency.value = 1200 - i * 80;
      gain.gain.setValueAtTime(0, now + i * 0.19);
      gain.gain.linearRampToValueAtTime(0.32, now + i * 0.19 + 0.02);
      gain.gain.linearRampToValueAtTime(0,    now + i * 0.19 + 0.15);
      osc.start(now + i * 0.19);
      osc.stop(now  + i * 0.19 + 0.19);
    }
  } catch (e) {
    console.warn('[useAlertSystem] tier3 audio:', e.message);
  }
}

/** Break complete — C-major arpeggio (C5 E5 G5 C6) */
function playSuccessChime() {
  try {
    const ctx = getAudioCtx();
    if (ctx.state === 'suspended') ctx.resume();
    const freqs = [523.25, 659.25, 783.99, 1046.5];
    const now = ctx.currentTime;
    freqs.forEach((freq, i) => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.type = 'sine';
      osc.frequency.value = freq;
      const t = now + i * 0.17;
      gain.gain.setValueAtTime(0,    t);
      gain.gain.linearRampToValueAtTime(0.22, t + 0.05);
      gain.gain.linearRampToValueAtTime(0,    t + 0.42);
      osc.start(t);
      osc.stop(t + 0.46);
    });
  } catch (e) {
    console.warn('[useAlertSystem] success audio:', e.message);
  }
}

// ── Notification helpers ───────────────────────────────────────────────────

async function requestPermissionIfNeeded() {
  if (!('Notification' in window)) return false;
  if (Notification.permission === 'granted') return true;
  if (Notification.permission === 'denied')  return false;
  const result = await Notification.requestPermission();
  return result === 'granted';
}

function sendNotification(title, body) {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const n = new Notification(title, {
      body,
      icon:     `${import.meta.env.BASE_URL}favicon.ico`,
      badge:    `${import.meta.env.BASE_URL}favicon.ico`,
      tag:      'visionyield-alert',
      renotify: true,
    });
    setTimeout(() => n.close(), 9000);
  } catch (e) {
    console.warn('[useAlertSystem] notification:', e.message);
  }
}

// ── Hook ──────────────────────────────────────────────────────────────────

export function useAlertSystem() {
  const permissionRequestedRef = useRef(false);

  // Alerts enabled — persisted to localStorage, defaults ON
  const [alertsEnabled, setAlertsEnabled] = useState(() => {
    try {
      const saved = localStorage.getItem('visionyield-alerts');
      return saved === null ? true : saved === 'true';
    } catch { return true; }
  });

  const toggleAlerts = useCallback(() => {
    setAlertsEnabled(prev => {
      const next = !prev;
      try { localStorage.setItem('visionyield-alerts', String(next)); } catch { /* noop */ }
      return next;
    });
  }, []);

  // Request notification permission on first user interaction (browser policy)
  useEffect(() => {
    if (permissionRequestedRef.current) return;
    permissionRequestedRef.current = true;

    const request = () => {
      requestPermissionIfNeeded();
      window.removeEventListener('click',   request);
      window.removeEventListener('keydown', request);
    };
    window.addEventListener('click',   request, { once: true });
    window.addEventListener('keydown', request, { once: true });
    return () => {
      window.removeEventListener('click',   request);
      window.removeEventListener('keydown', request);
    };
  }, []);

  /**
   * Tier 2 (75–84%) — 2 beeps + "High Burnout" notification.
   * Call once when burnoutRisk enters 75–84 band.
   */
  const triggerTier2 = useCallback(() => {
    if (!alertsEnabled) return;
    play2Beeps();
    sendNotification(
      '⚠️ High Burnout — Your judgment is compromised',
      'Take a break before your next trade. Lock capital to stay safe.',
    );
  }, [alertsEnabled]);

  /**
   * Tier 3 (85%+) — 3 urgent beeps + critical notification.
   * Call once when burnoutRisk enters 85+ band.
   */
  const triggerTier3 = useCallback(() => {
    if (!alertsEnabled) return;
    play3UrgentBeeps();
    sendNotification(
      '🧠🔒 CRITICAL: Lock Your Capital NOW',
      'Your brain is cooked. Lock capital in Kamino immediately to protect your portfolio.',
    );
  }, [alertsEnabled]);

  /**
   * Legacy alias (≥76 → tier-2 behaviour).
   * Kept so Dashboard.jsx breakComplete trigger still compiles.
   */
  const triggerBurnoutAlarm = useCallback(() => {
    if (!alertsEnabled) return;
    play2Beeps();
    sendNotification(
      '⚠️ Critical Burnout Risk',
      'Step away from the screen. Lock your capital in Kamino to protect your portfolio.',
    );
  }, [alertsEnabled]);

  /** Break complete — soft success chime + positive notification */
  const triggerBreakComplete = useCallback(() => {
    if (!alertsEnabled) return;
    playSuccessChime();
    sendNotification(
      '✅ Break Complete. Capital Safe.',
      'Your 20-min break is done. You earned yield while you rested. Welcome back.',
    );
  }, [alertsEnabled]);

  return {
    alertsEnabled,
    toggleAlerts,
    triggerBurnoutAlarm,
    triggerTier2,
    triggerTier3,
    triggerBreakComplete,
  };
}
