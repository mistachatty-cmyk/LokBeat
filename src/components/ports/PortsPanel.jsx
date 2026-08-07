import { useState } from 'react';
import { Send, Lock, Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import { listPorts, CATEGORIES } from '@/ports';
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui';
import { motion, AnimatePresence, V } from '@/motion/LokMotion';

/**
 * Where the work goes.
 *
 * Live ports run on tap. Planned ports are shown, disabled, with the specific
 * blocker printed on them — the roadmap is visible but never pretends to be
 * shipped. That distinction is enforced in the registry, not here.
 */
export function PortsPanel({ pot, capability }) {
  const [result, setResult] = useState(null);
  const ports = listPorts({ capability });
  const byCategory = Object.values(CATEGORIES)
    .map((category) => ({ category, items: ports.filter((p) => p.category === category) }))
    .filter((g) => g.items.length > 0);

  const run = async (port) => {
    try {
      const res = await port.run(pot);
      setResult({ id: port.id, ...res });
    } catch (err) {
      // A cancelled share sheet throws AbortError; that's a user decision, not
      // a failure worth shouting about.
      if (err?.name === 'AbortError') return;
      setResult({ id: port.id, ok: false, message: err?.message ?? 'Could not complete' });
    }
    setTimeout(() => setResult(null), 2600);
  };

  return (
    <div className="space-y-4">
      {byCategory.map(({ category, items }) => (
        <div key={category}>
          <h4 className="mb-2 text-[10px] font-black uppercase tracking-widest text-muted">{category}</h4>
          <div className="grid gap-2 sm:grid-cols-2">
            {items.map((port) => {
              const available = port.status === 'live' && (port.available?.() ?? true);
              const disabled = port.status !== 'live' || !available;
              const justRan = result?.id === port.id;

              return (
                <Card
                  key={port.id}
                  className={cn('shadow-hard-sm transition-opacity', disabled && 'opacity-60')}
                >
                  <CardHeader className="pb-1">
                    <div className="min-w-0">
                      <CardTitle className="flex items-center gap-1.5 normal-case tracking-normal">
                        {port.label}
                      </CardTitle>
                      <CardDescription className="mt-1">{port.blurb}</CardDescription>
                    </div>
                    <Badge variant={port.status === 'live' ? 'good' : 'neutral'}>
                      {port.status === 'live' ? 'Live' : 'Planned'}
                    </Badge>
                  </CardHeader>
                  <CardContent className="pt-1">
                    {port.status === 'planned' ? (
                      <p className="flex items-start gap-1.5 text-[11px] text-muted">
                        <Lock size={11} className="mt-0.5 shrink-0" />
                        <span>{port.blockedOn}</span>
                      </p>
                    ) : !available ? (
                      <p className="text-[11px] text-muted">{port.unavailableReason}</p>
                    ) : (
                      <Button size="sm" variant="secondary" onClick={() => run(port)} className="w-full">
                        <AnimatePresence mode="wait" initial={false}>
                          {justRan && result.ok ? (
                            <motion.span key="ok" {...V.pop} className="flex items-center gap-1.5 text-good">
                              <Check size={13} /> {result.message}
                            </motion.span>
                          ) : (
                            <motion.span key="idle" {...V.pop} className="flex items-center gap-1.5">
                              <Send size={13} /> Send
                            </motion.span>
                          )}
                        </AnimatePresence>
                      </Button>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
