import { Camera, User } from 'lucide-react';
import { motion } from 'motion/react';
import { useTranslation } from 'react-i18next';

interface ProfileAvatarProps {
  photoURL: string | null;
  initials: string;
  isUploading: boolean;
  onPhotoClick: () => void;
}

/**
 * Foto do topo do Perfil (D37): 64 px ao lado do nome, em quadrado arredondado (DESIGN.md P5). A
 * câmera fica sempre à vista porque no celular não há "passar o mouse" para descobrir que a foto
 * troca ao toque.
 */
export function ProfileAvatar({
  photoURL,
  initials,
  isUploading,
  onPhotoClick,
}: ProfileAvatarProps) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      onClick={onPhotoClick}
      disabled={isUploading}
      aria-label={t('menu.changeProfilePhoto')}
      className="press relative w-16 h-16 shrink-0 rounded-card p-1 border-2 border-accent-line focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none"
    >
      <span className="w-full h-full flex items-center justify-center rounded-control overflow-hidden bg-accent-soft text-accent">
        {photoURL ? (
          <img src={photoURL} alt="" className="w-full h-full object-cover" />
        ) : initials ? (
          <span className="font-display font-bold text-title uppercase select-none">
            {initials}
          </span>
        ) : (
          <User size={28} aria-hidden="true" />
        )}
      </span>
      {isUploading && (
        <span
          role="status"
          aria-label={t('menu.uploadingPhoto')}
          className="absolute inset-1 rounded-control flex items-center justify-center gap-1 bg-scrim"
        >
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              animate={{ y: [0, -3, 0], opacity: [0.5, 1, 0.5] }}
              transition={{ duration: 0.8, repeat: Number.POSITIVE_INFINITY, delay: i * 0.15 }}
              className="w-1.5 h-1.5 rounded-full bg-on-fill"
            />
          ))}
        </span>
      )}
      <span className="absolute -right-1 -bottom-1 w-7 h-7 rounded-full flex items-center justify-center bg-surface border border-line text-ink-muted">
        <Camera size={14} aria-hidden="true" />
      </span>
    </button>
  );
}
