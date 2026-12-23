import { useCallback, useEffect, useState } from 'react';
import { diagnoseSupportRequestUseCase } from '../application/usecases/diagnoseSupportRequestUseCase';
import type { SupportDiagnosis, SupportSubject, SupportTopic } from '../types/supportCase';

/** Assuntos em que o sistema tem o que procurar (D54: C1, C2, C5 e P1). */
const SEARCHABLE: readonly SupportTopic[] = ['ticket_missing', 'payment', 'refund', 'payout'];

type Search =
  | { status: 'searching' }
  | { status: 'done'; diagnosis: SupportDiagnosis | null }
  | { status: 'failed' };

/** Procura a causa ao escolher o assunto e de novo quando a pessoa escolhe o ingresso ou o transfere. */
export function useSupportDiagnosis(subject: SupportSubject, topic: SupportTopic) {
  const searchable = SEARCHABLE.includes(topic);
  const [search, setSearch] = useState<Search>(
    searchable ? { status: 'searching' } : { status: 'done', diagnosis: null }
  );
  const [position, setPosition] = useState<number | undefined>(undefined);
  const [attempt, setAttempt] = useState(0);
  const { type, id } = subject;

  // biome-ignore lint/correctness/useExhaustiveDependencies: `attempt` só procura de novo.
  useEffect(() => {
    if (!searchable) return;
    let active = true;
    setSearch({ status: 'searching' });
    diagnoseSupportRequestUseCase({ type, id, topic, ...(position ? { position } : {}) })
      .then((diagnosis) => active && setSearch({ status: 'done', diagnosis }))
      .catch(() => active && setSearch({ status: 'failed' }));
    return () => {
      active = false;
    };
  }, [searchable, type, id, topic, position, attempt]);

  const again = useCallback(() => setAttempt((current) => current + 1), []);
  return { search, position, setPosition, again };
}
