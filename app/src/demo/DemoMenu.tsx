import { useEffect, useRef, useState } from 'react';
import App from '../App';
import { DEMO_ACTS, type DemoAct } from './demoActs';
import { DemoCancelled, DemoRun, type DemoControls } from './demoDirector';

type Phase = 'menu' | 'setup' | 'ready' | 'playing';

// Keys 1 to 4 set the speed while an act runs (free in walk mode, which uses letters, arrows, [ ] and - =).
const SPEED_KEYS: Record<string, number> = { '1': 0.5, '2': 1, '3': 2, '4': 4 };

// Esc goes back to the menu, except in walk mode, where it leaves walk mode first (a second Esc then goes back).
const isWalking = () => !!document.querySelector('button[aria-label="Walk mode"].gumball-btn--active');

// The demo page: the app, and over it the act menu. Pick an act, start recording, press Space; Esc returns here.
export function DemoPage() {
  const controlsRef = useRef<DemoControls | null>(null);
  const runRef = useRef<DemoRun | null>(null);
  const [act, setAct] = useState<DemoAct | null>(null);
  const [phase, setPhase] = useState<Phase>('menu');
  const [speed, setSpeed] = useState(1); // carried into the next act
  const [failure, setFailure] = useState<string | null>(null);
  const [pausedAt, setPausedAt] = useState<string | null>(null); // the step a pause holds, shown only while paused

  function changeSpeed(next: number) {
    if (runRef.current) runRef.current.speed = next;
    setSpeed(next);
  }

  async function choose(chosen: DemoAct) {
    const run = new DemoRun(() => controlsRef.current);
    run.speed = speed;
    runRef.current = run;
    setAct(chosen);
    setFailure(null);
    setPausedAt(null);
    setPhase('setup');
    try {
      await chosen.setup?.(run);
      if (!run.cancelled) setPhase('ready');
    } catch (err) {
      if (!(err instanceof DemoCancelled)) setFailure(String((err as Error).message ?? err));
    }
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape' && !isWalking()) {
        if (runRef.current) runRef.current.cancelled = true;
        setPausedAt(null);
        setPhase('menu');
      } else if (event.key === ' ' && phase === 'ready' && act?.play && runRef.current) {
        event.preventDefault();
        const run = runRef.current;
        setPhase('playing');
        act.play(run)
          .then(() => !run.cancelled && setPhase('menu')) // the menu back is the sign the act ended
          .catch((err) => {
            if (!(err instanceof DemoCancelled)) setFailure(String((err as Error).message ?? err));
          });
      } else if (event.key in SPEED_KEYS && phase !== 'menu' && !event.metaKey && !event.ctrlKey) {
        changeSpeed(SPEED_KEYS[event.key]);
      } else if (event.key === ' ' && phase === 'playing' && runRef.current) {
        // Space while it runs: pause, or carry on from the same step.
        event.preventDefault();
        const run = runRef.current;
        run.paused = !run.paused;
        if (run.paused) run.onPause?.();
        else run.onResume?.();
        setPausedAt(run.paused ? run.step : null);
      }
    }
    // Capture: read walk mode before its own Esc handler leaves it.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [phase, act]);

  return (
    <>
      <App onDemoReady={(controls) => (controlsRef.current = controls)} />
      {phase === 'menu' && (
        <div className="demo-menu" role="dialog" aria-label="Demo acts">
          <span className="panel-section-title">Demo acts</span>
          <p className="ui-note">Pick an act and wait for its setup, start recording, then press Space. Space again pauses and resumes. Keys 1 to 4 set the speed while it runs: 0.5x, 1x, 2x, 4x. Esc stops it and comes back here (in walk mode, the first Esc leaves walk mode). Nothing is saved on this page.</p>
          <div className="demo-menu-list">
            {DEMO_ACTS.map((item) => (
              <button key={item.number} type="button" className="noise-add-layer-btn ui-tooltip-anchor" disabled={!item.play} onClick={() => void choose(item)}>
                {item.number} · {item.title}
                {!item.play && <span className="ui-tooltip">Not scripted yet</span>}
              </button>
            ))}
          </div>
        </div>
      )}
      {phase !== 'menu' && (
        // One row at the top: the speed buttons, inside the pause line while paused.
        <div className="demo-bar ui-note">
          {phase === 'playing' && act && pausedAt && <span>Paused · Act {act.number} · {pausedAt} ·</span>}
        {/* The view strip's segmented look. Pressing one never takes focus, so Space still pauses the act. */}
        <div className="view-mode-control" role="group" aria-label="Speed">
          {Object.entries(SPEED_KEYS).map(([key, value]) => (
            <button
              key={key}
              type="button"
              className={'view-mode-btn' + (value === speed ? ' view-mode-btn--active' : '')}
              aria-pressed={value === speed}
              title={`Speed ${value}x (key ${key})`}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => changeSpeed(value)}
            >
              {value}x
            </button>
          ))}
        </div>
          {phase === 'playing' && pausedAt && <span>· Space to resume</span>}
        </div>
      )}
      {phase === 'setup' && act && !failure && <p className="demo-hint ui-note">Act {act.number} · {act.title}: setting up…</p>}
      {phase === 'ready' && act && <p className="demo-hint ui-note">Act {act.number} · {act.title}: press Space to start</p>}
      {failure && <p className="demo-hint ui-note">{failure} (Esc for the menu)</p>}
    </>
  );
}
