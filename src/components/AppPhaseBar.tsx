import type { AppPhase } from '../types';

const STEPS = [
  { label: 'Colour Calibration', phases: ['colorLearn'] as const },
  { label: 'Scanning', phases: ['scanReady', 'liveScan', 'computing'] as const },
  { label: 'Solve Guide', phases: ['solving', 'solved'] as const },
] as const;

const HIDDEN_PHASES = new Set<AppPhase>(['loading', 'camera', 'error']);

function stepIndexForPhase(phase: AppPhase): number {
  const index = STEPS.findIndex((step) =>
    (step.phases as readonly AppPhase[]).includes(phase),
  );
  return index;
}

interface AppPhaseBarProps {
  phase: AppPhase;
}

export function AppPhaseBar({ phase }: AppPhaseBarProps) {
  if (HIDDEN_PHASES.has(phase)) return null;

  const activeIndex = stepIndexForPhase(phase);
  if (activeIndex < 0) return null;

  return (
    <nav className="app-phase-bar" aria-label="Progress">
      <ol className="app-phase-bar-list">
        {STEPS.map((step, index) => {
          const state =
            index < activeIndex ? 'done' : index === activeIndex ? 'active' : 'pending';

          return (
            <li
              key={step.label}
              className={`app-phase-bar-step app-phase-bar-step--${state}`}
              aria-current={state === 'active' ? 'step' : undefined}
            >
              <span className="app-phase-bar-num" aria-hidden="true">
                {index + 1}
              </span>
              <span className="app-phase-bar-label">{step.label}</span>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
