import { motion } from 'motion/react';
import { createContext, type ReactNode, useContext } from 'react';
import { FADE } from '../motion/tokens';

/**
 * Troca de página sem esmaecer: quando a pessoa volta arrastando (P18), a tela de destino já está à
 * mostra por baixo e esmaecer só piscaria; na troca de aba da barra inferior, o conteúdo troca na hora
 * (DESIGN.md §9.1).
 */
export const InstantPageSwapContext = createContext(false);

export function PageLayout({ children }: { children: ReactNode }) {
  const instant = useContext(InstantPageSwapContext);

  // Sem `key` pelo endereço: quem recria a página é o `RoutedPage` (pageKey). Cada pílula tem a sua
  // URL, e recriar aqui escurecia a lista e recarregava as fotos a cada troca.
  return (
    <motion.div
      initial={instant ? false : { opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={instant ? undefined : { opacity: 0 }}
      transition={FADE}
    >
      {children}
    </motion.div>
  );
}
