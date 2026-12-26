import { GAME_PASS_OBSTACLES, GAME_POINTS_CAP, levelFor, WORLD } from '@sofia/shared';
import { useMutation } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { draw } from '../game/draw';
import { Engine } from '../game/engine';
import { api, queryClient, useGameStats, useSession } from '../lib/api';
import { useI18n } from '../lib/i18n';
import { createStore } from '../lib/store';

type Phase = 'idle' | 'ready' | 'flying' | 'over' | 'saved';
const STEP = 1 / 120;
const localBest = createStore<number>('sofia.best', 0, (saved) => (Number.isInteger(saved) ? (saved as number) : 0));

export default function GamePage() {
  const { t, points, error } = useI18n();
  const user = useSession().data?.user ?? null;
  const stats = useGameStats(user !== null);
  const deviceBest = localBest.use();
  const best = user ? (stats.data?.best ?? 0) : deviceBest;

  const canvas = useRef<HTMLCanvasElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const engine = useRef(new Engine());
  const gameId = useRef<string | null>(null);
  const [phase, setPhase] = useState<Phase>('idle');
  const phaseRef = useRef(phase);
  const [passed, setPassed] = useState(0);
  const overlayButton = useRef<HTMLButtonElement>(null);

  function go(next: Phase) {
    phaseRef.current = next;
    setPhase(next);
  }

  const start = useMutation({
    mutationFn: async () => (user ? (await api.startGame()).id : null),
    onSuccess: (id) => {
      gameId.current = id;
      engine.current = new Engine();
      setPassed(0);
      save.reset();
      go('ready');
      canvas.current?.focus({ preventScroll: true });
      // On a phone this lifts the whole field above the bottom menu.
      stage.current?.scrollIntoView({ block: 'start', behavior: 'instant' });
    },
  });
  const save = useMutation({
    mutationFn: () => api.finishGame(gameId.current!, engine.current.passed),
    onSuccess: () => {
      go('saved');
      void queryClient.invalidateQueries({ queryKey: ['session'] });
      void queryClient.invalidateQueries({ queryKey: ['mine'] });
    },
  });

  function flap() {
    if (phaseRef.current === 'ready') go('flying');
    if (phaseRef.current === 'flying') engine.current.flap();
  }

  useEffect(() => {
    const element = canvas.current!;
    const ctx = element.getContext('2d')!;
    let frame = 0;
    let last = performance.now();
    let spare = 0;

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      element.width = Math.round(element.clientWidth * ratio);
      element.height = Math.round((element.width * WORLD.height) / WORLD.width);
    }
    const observer = new ResizeObserver(resize);
    observer.observe(element);
    resize();

    function tick(now: number) {
      // A long pause (another tab, a phone call) must not turn into one giant jump.
      const elapsed = Math.min((now - last) / 1000, 0.1);
      last = now;
      if (phaseRef.current === 'flying') {
        const world = engine.current;
        for (spare += elapsed; spare >= STEP; spare -= STEP) world.step(STEP);
        setPassed(world.passed);
        if (world.crashed) {
          localBest.set(Math.max(localBest.get(), world.passed));
          go('over');
        }
      }
      const scale = element.width / WORLD.width;
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      draw(ctx, engine.current, phaseRef.current !== 'idle' && phaseRef.current !== 'ready', now / 1000);
      frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    if (import.meta.env.DEV) Object.assign(window, { sofiaGame: engine });
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.code !== 'Space' || (phaseRef.current !== 'ready' && phaseRef.current !== 'flying')) return;
      event.preventDefault();
      if (!event.repeat) flap();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (phase !== 'over' && phase !== 'saved') return;
    // A short wait, so the tap that was meant for the bird does not press the button.
    const timer = setTimeout(() => overlayButton.current?.focus(), 400);
    return () => clearTimeout(timer);
  }, [phase]);

  const awarded = save.data?.awarded ?? 0;
  const playButton = (label: string) => (
    <button ref={overlayButton} type="button" className="button" disabled={start.isPending} onClick={() => start.mutate()}>
      {start.isPending ? t.game.starting : label}
    </button>
  );

  return (
    <div className="wrap page game-page">
      <div className="page-head">
        <h1>{t.game.title}</h1>
        <p>{t.game.lead}</p>
        {user && <p className="game-earned">{t.game.earned}: <strong>{points(user.gamePoints)}</strong> / {points(GAME_POINTS_CAP)}</p>}
        {!user && <p className="game-guest">{t.game.guest} <Link to="/kabinet">{t.cart.signIn}</Link></p>}
      </div>
      <div ref={stage} className="game">
        <div className="game-hud">
          <span>{levelFor(passed)}{t.game.level}</span>
          <span>{t.game.passed}: <strong>{passed}</strong></span>
          <span>{t.game.best}: <strong>{Math.max(best, passed)}</strong></span>
        </div>
        <div className="game-stage">
          <canvas ref={canvas} tabIndex={0} role="img" aria-label={`${t.game.field}. ${t.game.keys}`} onPointerDown={flap} />
          {phase === 'ready' && <p className="game-tap">{t.game.tap}</p>}
          {(phase === 'idle' || phase === 'over' || phase === 'saved') && (
            <div className="game-overlay">
              {phase === 'idle' && <>{playButton(t.game.start)}<p>{t.game.keys}</p></>}
              {phase === 'over' && (
                <>
                  <h2>{t.game.over}</h2>
                  <p className="game-score">{passed}</p>
                  {passed < GAME_PASS_OBSTACLES && <p>{t.game.lost}</p>}
                  {user && gameId.current ? (
                    <button ref={overlayButton} type="button" className="button" disabled={save.isPending} onClick={() => save.mutate()}>
                      {save.isPending ? t.game.saving : t.game.save}
                    </button>
                  ) : playButton(t.game.again)}
                  {save.isError && <><p role="alert">{error(save.error)}</p>{playButton(t.game.again)}</>}
                </>
              )}
              {phase === 'saved' && (
                <div role="status">
                  <h2>{awarded > 0 ? `+${points(awarded)}` : t.game.over}</h2>
                  <p>{awarded > 0 ? t.game.won : passed >= GAME_PASS_OBSTACLES ? t.game.capped : t.game.lost}</p>
                  {playButton(t.game.again)}
                </div>
              )}
              {start.isError && <p role="alert">{error(start.error)}</p>}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
