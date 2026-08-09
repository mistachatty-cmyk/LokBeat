import { useState } from 'react';
import { Disc3, CalendarDays, Share2, Receipt } from 'lucide-react';
import { cn } from '@/lib/utils';
import { formatMoney } from '@/lib/money';
import { SplitProvider, useSplits } from '@/features/splits/store';
import { seed } from '@/data/seed';
import { SplitBoard } from '@/components/split/SplitBoard';
import { PortsPanel } from '@/components/ports/PortsPanel';
import { PayoutLedger } from '@/components/payout/PayoutLedger';
import { LokMotionProvider, motion, AnimatePresence, V } from '@/motion/LokMotion';
import '@/ports'; // registers every port exactly once

const TABS = [
  { id: 'split', label: 'Split', icon: Disc3 },
  { id: 'ports', label: 'Send', icon: Share2 },
  { id: 'ledger', label: 'Payouts', icon: Receipt },
];

function Shell() {
  const { pots, activePot, dispatch, payouts } = useSplits();
  const [tab, setTab] = useState('split');

  if (!activePot) {
    return <div className="grid h-full place-items-center text-sm text-muted">Loading…</div>;
  }

  return (
    <div className="mx-auto flex min-h-full max-w-6xl flex-col px-4 pb-24 pt-5">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black tracking-tight">
            Lok<span className="text-accent">Beat</span>
          </h1>
          <p className="text-xs text-muted">Split it in front of everyone. Pay everyone at once.</p>
        </div>

        {/* Pot switcher — a recording and a live date are the same object here.
            Wraps and lets its buttons shrink; without both, two long titles set
            a width the whole page then has to scroll to. */}
        <div className="flex w-full flex-wrap gap-2 sm:w-auto">
          {pots.map((p) => (
            <button
              key={p.id}
              onClick={() => dispatch({ type: 'selectPot', id: p.id })}
              className={cn(
                'flex min-w-0 flex-1 items-center gap-2 rounded-lb border-2 px-3 py-2 text-left transition-colors sm:flex-none',
                p.id === activePot.id
                  ? 'border-ink bg-accent text-ink shadow-hard-sm'
                  : 'border-ink/40 bg-raised text-muted hover:border-ink',
              )}
            >
              {p.kind === 'event' ? <CalendarDays size={15} className="shrink-0" /> : <Disc3 size={15} className="shrink-0" />}
              <span className="truncate text-xs font-bold">{p.title}</span>
              <span className="tnum ml-auto shrink-0 text-[11px] opacity-70">{formatMoney(p.potCents, { showCents: false })}</span>
            </button>
          ))}
        </div>
      </header>

      <nav className="mb-5 flex gap-1 rounded-lb border-2 border-ink bg-raised p-1 shadow-hard-sm">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={cn(
              'relative flex flex-1 items-center justify-center gap-1.5 rounded px-3 py-2',
              'text-xs font-bold uppercase tracking-wide transition-colors',
              tab === id ? 'text-ink' : 'text-muted hover:text-paper',
            )}
          >
            {tab === id && (
              <motion.span
                layoutId="tab-pill"
                className="absolute inset-0 rounded bg-accent"
                transition={{ type: 'spring', stiffness: 400, damping: 32 }}
              />
            )}
            <span className="relative flex items-center gap-1.5">
              <Icon size={14} /> {label}
              {id === 'ledger' && payouts.length > 0 && (
                <span className="tnum rounded-full bg-ink/20 px-1.5 text-[10px]">{payouts.length}</span>
              )}
            </span>
          </button>
        ))}
      </nav>

      <AnimatePresence mode="wait">
        <motion.main key={tab} {...V.rise} className="flex-1">
          {tab === 'split' && <SplitBoard pot={activePot} />}
          {/* No capability filter: the Send tab is the honest inventory of every
              destination, live and planned, so the roadmap is visible in the
              product rather than buried in a doc. */}
          {tab === 'ports' && <PortsPanel pot={activePot} />}
          {tab === 'ledger' && <PayoutLedger payouts={payouts} />}
        </motion.main>
      </AnimatePresence>
    </div>
  );
}

export default function App() {
  return (
    <LokMotionProvider>
      <SplitProvider seed={seed}>
        <Shell />
      </SplitProvider>
    </LokMotionProvider>
  );
}
