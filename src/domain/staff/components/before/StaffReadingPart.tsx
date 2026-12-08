import type { Ref } from 'react';
import type { ConsoleReadingPart } from '../../../../shared/i18n/consoleResources';

/** Uma parte de um texto lido em partes (termo, LGPD): título, parágrafo e, se houver, a lista. */
export function StaffReadingPart({
  part,
  title = part.title,
  headingRef,
}: {
  part: ConsoleReadingPart;
  /** Título mostrado, quando muda o da parte (ex.: "3 de 5 · Dado pessoal no console"). */
  title?: string;
  headingRef?: Ref<HTMLHeadingElement>;
}) {
  return (
    <section className="mt-3.5">
      <h3 ref={headingRef} className="scroll-mt-20 text-title font-semibold text-ink">
        {title}
      </h3>
      {part.body && <p className="mt-1 text-body text-ink-muted">{part.body}</p>}
      {part.items && (
        <ul className="mt-1.5 list-disc space-y-1 pl-5 text-body text-ink-muted marker:text-ink-subtle">
          {part.items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}
