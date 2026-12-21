/**
 * Sonido de teclado mientras el agente busca.
 *
 * Sintetizado con Web Audio: cada tecla es un clic corto de ruido filtrado,
 * con ritmo irregular, pausas y alguna barra espaciadora, para que suene
 * a alguien escribiendo y no a un pitido.
 */
import { useRef, useCallback, useEffect } from 'react';

const MASTER = 0.42;

export function useLibrarySound(enabled: boolean = true) {
  const ctxRef = useRef<AudioContext | null>(null);
  const masterRef = useRef<GainNode | null>(null);
  const noiseRef = useRef<AudioBuffer | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const runningRef = useRef(false);

  const getCtx = useCallback(() => {
    if (!ctxRef.current || ctxRef.current.state === 'closed') {
      const ctx = new AudioContext();
      const master = ctx.createGain();
      master.gain.value = MASTER;
      master.connect(ctx.destination);
      ctxRef.current = ctx;
      masterRef.current = master;

      const buf = ctx.createBuffer(1, ctx.sampleRate * 1, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      noiseRef.current = buf;
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  /** Un golpe de tecla: clic agudo y corto, con un cuerpo grave muy breve. */
  const playKey = useCallback(
    (when: number, kind: 'letra' | 'espacio' | 'enter' = 'letra') => {
      const ctx = ctxRef.current;
      const master = masterRef.current;
      const buf = noiseRef.current;
      if (!ctx || !master || !buf) return;

      const dur = kind === 'letra' ? 0.028 : 0.045;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const offset = Math.random() * (buf.duration - dur - 0.02);

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.Q.value = 1.1;
      const base = kind === 'espacio' ? 900 : kind === 'enter' ? 1400 : 2200 + Math.random() * 1800;
      filter.frequency.setValueAtTime(base, when);

      const gain = ctx.createGain();
      const peak = kind === 'letra' ? 0.22 + Math.random() * 0.08 : 0.28;
      gain.gain.setValueAtTime(0.0001, when);
      gain.gain.exponentialRampToValueAtTime(peak, when + 0.003);
      gain.gain.exponentialRampToValueAtTime(0.0001, when + dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(when, offset, dur + 0.01);

      const osc = ctx.createOscillator();
      const body = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(kind === 'espacio' ? 140 : 190 + Math.random() * 40, when);
      body.gain.setValueAtTime(0.0001, when);
      body.gain.exponentialRampToValueAtTime(kind === 'letra' ? 0.05 : 0.08, when + 0.002);
      body.gain.exponentialRampToValueAtTime(0.0001, when + 0.04);
      osc.connect(body);
      body.connect(master);
      osc.start(when);
      osc.stop(when + 0.05);
    },
    [],
  );

  /** Una ráfaga de escritura: varias teclas seguidas y, a veces, un espacio. */
  const playBurst = useCallback(() => {
    if (!enabled) return;
    try {
      const ctx = getCtx();
      const teclas = 4 + Math.floor(Math.random() * 6);
      let t = ctx.currentTime;
      for (let i = 0; i < teclas; i++) {
        const kind = i === teclas - 1 && Math.random() < 0.35 ? 'espacio' : 'letra';
        playKey(t, kind);
        t += 0.09 + Math.random() * 0.08;
      }
      if (Math.random() < 0.25) playKey(t + 0.08, 'enter');
    } catch {}
  }, [enabled, getCtx, playKey]);

  const startThinking = useCallback(() => {
    if (!enabled || runningRef.current) return;
    runningRef.current = true;
    playBurst();

    const tick = () => {
      if (!runningRef.current) return;
      playBurst();
      // Pausas cortas, como quien escribe una frase y sigue
      timerRef.current = setTimeout(tick, 560 + Math.random() * 640);
    };
    timerRef.current = setTimeout(tick, 720);
  }, [enabled, playBurst]);

  const stopThinking = useCallback(() => {
    runningRef.current = false;
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => {
      runningRef.current = false;
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  return { startThinking, stopThinking };
}
