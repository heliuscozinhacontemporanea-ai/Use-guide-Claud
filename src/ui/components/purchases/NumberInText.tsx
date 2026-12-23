import { Fragment } from 'react';

const NUMBER = /((?:UG|AT)-[0-9A-Z]{4}-[0-9A-Z]{4}(?:-\d+)?)/;

/**
 * Texto com o número da compra ou do atendimento no meio: a linha quebra antes do número, nunca no
 * hífen dele. Só parte quando nem uma linha inteira basta (320 px com a letra a 200%).
 */
export function NumberInText({ children }: { children: string }) {
  return children.split(NUMBER).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className="inline-block max-w-full">
        {part}
      </span>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    )
  );
}
