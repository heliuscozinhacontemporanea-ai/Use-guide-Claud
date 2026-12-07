import { motion } from 'motion/react';
import { createContext, type ReactNode, useContext } from 'react';
import { FADE } from '../motion/tokens';

/**
 * Troca de página sem esmaecer: quando a pessoa volta arrastando (P18), a tela de destino já está à
 * mostra por baixo e esmaecer só piscaria.
 */
export const InstantPageSwapContext = createContext(false);

export function PageLayout({ children }: { children: ReactNode }) {
  const instant = useContext(InstantPageSwapContext);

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
