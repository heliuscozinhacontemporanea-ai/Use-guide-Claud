import { useTranslation } from 'react-i18next';
import { ConsoleSection } from '../../../../ui/console/ConsoleSection';
import type { CaseDetail } from '../../types/casework';
import { requesterRole } from '../../utils/caseText';
import { CaseMessages } from './CaseMessages';

/** O relato: a conversa no app, a nota de quem atendeu por fora ou o que falhou, num incidente. */
export function CaseReport({ supportCase }: { supportCase: CaseDetail }) {
  const { t } = useTranslation();
  const { messages, events, topic, receiverMessages } = supportCase;
  const who = requesterRole(topic, t);
  const reported = t('casework.page.reported', { who });
  const receiverLabel = t('casework.page.receiverThread');
  const contacts = events.filter((event) => event.type === 'contact' && event.params.note);
  const failure = topic === 'app_failure' ? events.find((event) => event.params.note) : undefined;
  return (
    <>
      {messages.length > 0 && (
        <ConsoleSection title={reported}>
          <CaseMessages messages={messages} label={reported} />
        </ConsoleSection>
      )}
      {messages.length === 0 && contacts.length > 0 && (
        <ConsoleSection title={reported}>
          <NoteCards
            notes={contacts.map((event) => ({
              id: event.id,
              text: String(event.params.note),
              by: t('casework.events.contact', {
                channel: t(`casework.channels.${event.params.channel}`, { defaultValue: '' }),
              }),
            }))}
          />
        </ConsoleSection>
      )}
      {failure && (
        <ConsoleSection title={t('casework.incident.note')}>
          <NoteCards notes={[{ id: failure.id, text: String(failure.params.note) }]} />
        </ConsoleSection>
      )}
      {receiverMessages.length > 0 && (
        <ConsoleSection title={receiverLabel}>
          <CaseMessages messages={receiverMessages} label={receiverLabel} />
        </ConsoleSection>
      )}
    </>
  );
}

function NoteCards({ notes }: { notes: { id: string; text: string; by?: string }[] }) {
  return (
    <ul className="space-y-2">
      {notes.map((note) => (
        <li key={note.id} className="rounded-card border border-line bg-surface px-3.5 py-3">
          <p className="text-body text-ink whitespace-pre-line break-words">{note.text}</p>
          {note.by && <p className="mt-1 text-meta text-ink-muted">{note.by}</p>}
        </li>
      ))}
    </ul>
  );
}
