import { Share2 } from 'lucide-react';
import { type MotionValue, motion, useMotionValue, useTransform } from 'motion/react';
import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';

interface ShareButtonProps {
  /** Nome do que é compartilhado; entra na mensagem e no rótulo do botão. */
  name: string;
  /** Depois de compartilhar ou copiar o link (ex.: contar o compartilhamento). */
  onShared?: () => void;
  /** Sobre a foto do anúncio: o ícone fica mais discreto com a rolagem. */
  scrollY?: MotionValue<number>;
}

const FEEDBACK_MS = 2500;

/** Compartilha a página aberta; sem a folha do sistema, copia o link. */
export function ShareButton({ name, onShared, scrollY }: ShareButtonProps) {
  const { t } = useTranslation();
  const [feedback, setFeedback] = useState<'copied' | 'copyFailed' | null>(null);
  const still = useMotionValue(0);
  const opacity = useTransform(scrollY ?? still, [0, 50], [0.8, 0.35]);

  useEffect(() => {
    if (!feedback) return;
    const timer = setTimeout(() => setFeedback(null), FEEDBACK_MS);
    return () => clearTimeout(timer);
  }, [feedback]);

  const copyLink = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setFeedback('copied');
      onShared?.();
    } catch {
      setFeedback('copyFailed');
    }
  };

  const share = async () => {
    const url = window.location.href;
    if (!navigator.share) return copyLink(url);
    try {
      await navigator.share({ title: name, text: t('common.share.message', { name }), url });
      onShared?.();
    } catch (err) {
      // Fechar a folha do sistema sem escolher também chega aqui (`AbortError`): não é falha.
      if (!(err instanceof DOMException && err.name === 'AbortError')) await copyLink(url);
    }
  };

  return (
    <div className="relative flex items-center shrink-0">
      <span
        role="status"
        className="absolute right-full mr-2 rounded-full bg-black/55 text-meta font-semibold text-on-fill whitespace-nowrap backdrop-blur-md"
      >
        {feedback && <span className="block px-3 py-1.5">{t(`common.share.${feedback}`)}</span>}
      </span>
      <button
        type="button"
        onClick={() => void share()}
        aria-label={t('common.share.action', { name })}
        className="press size-11 rounded-full flex items-center justify-center text-on-fill focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
      >
        <motion.span style={{ opacity }} aria-hidden="true">
          <Share2 size={24} />
        </motion.span>
      </button>
    </div>
  );
}
