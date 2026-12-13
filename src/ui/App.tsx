import { useEffect, useRef, useState } from 'react';
import { SAMPLE_QUIZ, DEFAULT_PASS } from '../engine/quiz';
import type { Item } from '../engine/rules';
import { XRayView } from './XRay';
import { DiagnoseView } from './Diagnose';
import { EvaluationView } from './Evaluation';
import { PlanView } from './Plan';

type Tab = 'xray' | 'diagnose' | 'evaluation' | 'plan';
const TABS: { id: Tab; label: string }[] = [
  { id: 'xray', label: 'Quiz X-ray' },
  { id: 'diagnose', label: 'Diagnose a student' },
  { id: 'evaluation', label: 'Evaluation' },
  { id: 'plan', label: 'Rules and plan' },
];

function initialTab(): Tab {
  const h = window.location.hash.replace('#', '');
  return (TABS.find((t) => t.id === h)?.id ?? 'xray') as Tab;
}

export function App() {
  const [tab, setTab] = useState<Tab>(initialTab);
  const [items, setItems] = useState<Item[]>(SAMPLE_QUIZ);
  const [pass, setPass] = useState(DEFAULT_PASS);
  const [repaired, setRepaired] = useState<Item[] | null>(null);

  const tabRefs = useRef(new Map<Tab, HTMLButtonElement>());
  const go = (t: Tab, focus = false) => {
    setTab(t);
    history.replaceState(null, '', `#${t}`);
    window.scrollTo({ top: 0 });
    if (focus) tabRefs.current.get(t)?.focus();
  };
  // keep the active tab in view when the tab bar scrolls (narrow screens)
  useEffect(() => {
    tabRefs.current.get(tab)?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [tab]);
  const onTabKey = (e: React.KeyboardEvent) => {
    const i = TABS.findIndex((t) => t.id === tab);
    const to =
      e.key === 'ArrowRight' ? (i + 1) % TABS.length
      : e.key === 'ArrowLeft' ? (i - 1 + TABS.length) % TABS.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? TABS.length - 1
      : -1;
    if (to < 0) return;
    e.preventDefault();
    go(TABS[to].id, true);
  };

  return (
    <>
      <header className="band">
        <div className="band-inner">
          <div className="brand">
            <svg className="brand-mark" width="26" height="26" viewBox="0 0 32 32" aria-hidden="true">
              <rect x="3" y="6" width="11" height="20" rx="2" fill="none" stroke="#f3f6f8" strokeWidth="2.5" />
              <rect x="18" y="6" width="11" height="20" rx="2" fill="#c8432b" />
            </svg>
            Same Score
          </div>
          <nav className="tabs" role="tablist" aria-label="Sections" onKeyDown={onTabKey}>
            {TABS.map((t) => (
              <button
                key={t.id}
                ref={(el) => { if (el) tabRefs.current.set(t.id, el); }}
                role="tab"
                id={`tab-${t.id}`}
                aria-controls="panel"
                tabIndex={tab === t.id ? 0 : -1}
                className="tab"
                aria-selected={tab === t.id}
                onClick={() => go(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>
          <div className="band-note">Decimal comparison · 7 rules</div>
        </div>
      </header>
      <main id="panel" role="tabpanel" aria-labelledby={`tab-${tab}`}>
        {tab === 'xray' && (
          <XRayView items={items} setItems={setItems} pass={pass} setPass={setPass} repaired={repaired} setRepaired={setRepaired} />
        )}
        {tab === 'diagnose' && <DiagnoseView />}
        {tab === 'evaluation' && <EvaluationView quiz={SAMPLE_QUIZ} pass={DEFAULT_PASS} />}
        {tab === 'plan' && <PlanView />}
      </main>
      <footer className="foot">
        Every student on these screens is simulated: a small program that follows one documented rule. Nothing leaves your browser.
      </footer>
    </>
  );
}
