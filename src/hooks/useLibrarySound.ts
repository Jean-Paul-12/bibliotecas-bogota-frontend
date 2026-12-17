/**
 * Sonidos de biblioteca sintetizados con Web Audio API (sin archivos).
 *
 * Mientras el agente "busca" suenan, de forma suave y variada:
 * - Pasar una hoja (roce de papel)
 * - Hojear varias páginas seguidas (riffle)
 * - Un libro que se apoya en la mesa (golpe sordo)
 *
 * Todo es ruido filtrado con envolventes: sin tonos de oscilador,
 * para que suene a papel y no a "bip".
 */
import { useRef, useCallback, useEffect } from 'react';

/** Volumen maestro (0–1). Bajo a propósito para que sea agradable. */
const MASTER = 0.55;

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

      // 2 s de ruido blanco reutilizable
      const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
      noiseRef.current = buf;
    }
    if (ctxRef.current.state === 'suspended') {
      ctxRef.current.resume().catch(() => {});
    }
    return ctxRef.current;
  }, []);

  /** Reproduce un trozo de ruido con filtro y envolvente. */
  const noiseBurst = useCallback(
    (opts: {
      when: number;
      dur: number;
      peak: number;
      attack?: number;
      type: BiquadFilterType;
      f0: number;
      f1: number;
      q?: number;
    }) => {
      const ctx = ctxRef.current;
      const master = masterRef.current;
      const buf = noiseRef.current;
      if (!ctx || !master || !buf) return;

      const src = ctx.createBufferSource();
      src.buffer = buf;
      const offset = Math.random() * (buf.duration - opts.dur - 0.05);

      const filter = ctx.createBiquadFilter();
      filter.type = opts.type;
      filter.Q.value = opts.q ?? 0.8;
      filter.frequency.setValueAtTime(opts.f0, opts.when);
      filter.frequency.exponentialRampToValueAtTime(opts.f1, opts.when + opts.dur);

      const gain = ctx.createGain();
      const attack = opts.attack ?? 0.03;
      gain.gain.setValueAtTime(0.0001, opts.when);
      gain.gain.exponentialRampToValueAtTime(opts.peak, opts.when + attack);
      gain.gain.exponentialRampToValueAtTime(0.0001, opts.when + opts.dur);

      src.connect(filter);
      filter.connect(gain);
      gain.connect(master);
      src.start(opts.when, offset, opts.dur + 0.05);
    },
    [],
  );

  /** Una hoja que se pasa: roce de papel que sube y baja de tono. */
  const playPageTurn = useCallback(
    (delay = 0, gainScale = 1) => {
      if (!enabled) return;
      try {
        const ctx = getCtx();
        const t = ctx.currentTime + delay;
        const dur = 0.28 + Math.random() * 0.12;

        // Roce principal (aire sobre el papel)
        noiseBurst({
          when: t,
          dur,
          peak: 0.22 * gainScale,
          attack: dur * 0.35,
          type: 'bandpass',
          f0: 1800,
          f1: 5200 + Math.random() * 1500,
          q: 0.6,
        });
        // Crujido fino del papel al final
        noiseBurst({
          when: t + dur * 0.55,
          dur: dur * 0.5,
          peak: 0.1 * gainScale,
          attack: 0.01,
          type: 'highpass',
          f0: 4500,
          f1: 7000,
          q: 0.4,
        });
      } catch {}
    },
    [enabled, getCtx, noiseBurst],
  );

  /** Hojear rápido varias páginas (riffle). */
  const playRiffle = useCallback(() => {
    if (!enabled) return;
    const pages = 5 + Math.floor(Math.random() * 4);
    for (let i = 0; i < pages; i++) {
      const fade = 1 - i / (pages + 1);
      try {
        const ctx = getCtx();
        const t = ctx.currentTime + i * (0.045 + Math.random() * 0.025);
        noiseBurst({
          when: t,
          dur: 0.07,
          peak: 0.16 * fade,
          attack: 0.008,
          type: 'bandpass',
          f0: 3000 + Math.random() * 2500,
          f1: 6500,
          q: 0.9,
        });
      } catch {}
    }
  }, [enabled, getCtx, noiseBurst]);

  /** Libro que se apoya sobre la mesa: golpe sordo y corto. */
  const playBookThud = useCallback(() => {
    if (!enabled) return;
    try {
      const ctx = getCtx();
      const master = masterRef.current;
      if (!master) return;
      const t = ctx.currentTime;

      noiseBurst({
        when: t,
        dur: 0.11,
        peak: 0.3,
        attack: 0.004,
        type: 'lowpass',
        f0: 420,
        f1: 120,
        q: 0.7,
      });

      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(95, t);
      osc.frequency.exponentialRampToValueAtTime(48, t + 0.12);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.28, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.16);
      osc.connect(g);
      g.connect(master);
      osc.start(t);
      osc.stop(t + 0.18);
    } catch {}
  }, [enabled, getCtx, noiseBurst]);

  /** Bucle: ambiente de alguien hojeando libros. */
  const startThinking = useCallback(() => {
    if (!enabled || runningRef.current) return;
    runningRef.current = true;

    // Arranca con un libro que se abre/apoya
    playBookThud();
    setTimeout(() => runningRef.current && playPageTurn(), 260);

    const tick = () => {
      if (!runningRef.current) return;
      const r = Math.random();
      if (r < 0.15) playRiffle();
      else if (r < 0.22) playBookThud();
      else playPageTurn();

      // Pausas irregulares, como quien lee y vuelve a hojear
      const next = 750 + Math.random() * 1100;
      timerRef.current = setTimeout(tick, next);
    };
    timerRef.current = setTimeout(tick, 1100);
  }, [enabled, playBookThud, playPageTurn, playRiffle]);

  const stopThinking = useCallback(() => {
    const wasRunning = runningRef.current;
    runningRef.current = false;
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    // Cierre suave: una última hoja
    if (wasRunning && enabled) playPageTurn(0.05, 0.8);
  }, [enabled, playPageTurn]);

  useEffect(() => {
    return () => {
      runningRef.current = false;
      if (timerRef.current !== null) clearTimeout(timerRef.current);
    };
  }, []);

  return { startThinking, stopThinking };
}
