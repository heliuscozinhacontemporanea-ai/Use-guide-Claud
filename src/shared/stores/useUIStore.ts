import { create } from 'zustand';
import { toast } from 'sonner';
import type { ConfirmDialogData, ConfirmDialogTone } from '../../ui/components/ConfirmDialog';

export type ToastType = 'success' | 'error' | 'info';
/** `entry` é a porta de entrada (Google ou código por e-mail); `login`, a de senha. */
export type LoginModalTab = 'entry' | 'login' | 'register' | 'forgot';

/** Linha no alto da folha de acesso: de onde a pessoa veio e para onde volta (D35). Chave i18n. */
export interface LoginNote {
  key: string;
  values?: Record<string, string>;
}

/** O que a pessoa escolheu antes de entrar: aparece no alto da folha de acesso (D56). Sem dado pessoal. */
export interface LoginChoice {
  kind: 'booking' | 'ticket';
  title: string;
  details: string;
}

export interface UIState {
  isLoginModalOpen: boolean;
  loginModalTab: LoginModalTab;
  loginNote: LoginNote | null;
  loginChoice: LoginChoice | null;
  /** A conta nova ainda deve um passo (escolher o @, confirmar o e-mail), que abre folha própria. */
  accountStepOpen: boolean;
  /** Entrou para pagar: a escolha do @ espera a compra terminar. Recarregar o app desfaz a espera. */
  usernameWaits: boolean;
  confirmDialog: ConfirmDialogData | null;
  openLoginModal: () => void;
  /** Entrar na hora de pagar, com a escolha à vista. */
  openLoginForChoice: (choice: LoginChoice) => void;
  /** Direto na senha (acabou de redefinir). */
  openPasswordLogin: () => void;
  /** Abre o acesso numa aba, com a linha de contexto (convite do parceiro, "Sou o dono"). */
  openLoginWithNote: (tab: 'entry' | 'register', note: LoginNote) => void;
  /** Abre o modal direto em "esqueci minha senha". */
  openPasswordRecovery: () => void;
  closeLoginModal: () => void;
  setAccountStepOpen: (open: boolean) => void;
  setUsernameWaits: (waits: boolean) => void;
  showToast: (message: string, type?: ToastType) => void;
  confirmAction: (
    message: string,
    options?: { tone?: ConfirmDialogTone; confirmLabel?: string; title?: string }
  ) => Promise<boolean>;
  closeConfirmDialog: () => void;
}

const loginAt = (loginModalTab: LoginModalTab) => ({
  isLoginModalOpen: true,
  loginModalTab,
  loginNote: null,
  loginChoice: null,
});

export const useUIStore = create<UIState>((set) => ({
  isLoginModalOpen: false,
  loginModalTab: 'entry',
  loginNote: null,
  loginChoice: null,
  accountStepOpen: false,
  usernameWaits: false,
  confirmDialog: null,

  openLoginModal: () => set(loginAt('entry')),
  openLoginForChoice: (loginChoice) => set({ ...loginAt('entry'), loginChoice }),
  openPasswordLogin: () => set(loginAt('login')),
  openLoginWithNote: (tab, loginNote) => set({ ...loginAt(tab), loginNote }),
  openPasswordRecovery: () => set(loginAt('forgot')),
  closeLoginModal: () => set({ isLoginModalOpen: false }),
  setAccountStepOpen: (accountStepOpen) => set({ accountStepOpen }),
  setUsernameWaits: (usernameWaits) => set({ usernameWaits }),

  showToast: (message: string, type: ToastType = 'info') => {
    switch (type) {
      case 'success':
        toast.success(message);
        break;
      case 'error':
        toast.error(message);
        break;
      default:
        toast.info(message);
        break;
    }
  },

  confirmAction: (message, options) => {
    return new Promise((resolve) => {
      set({
        confirmDialog: {
          message,
          ...options,
          onConfirm: () => {
            set({ confirmDialog: null });
            resolve(true);
          },
          onCancel: () => {
            set({ confirmDialog: null });
            resolve(false);
          },
        },
      });
    });
  },

  closeConfirmDialog: () => set({ confirmDialog: null }),
}));

export const useUI = () => {
  const isLoginModalOpen = useUIStore((state) => state.isLoginModalOpen);
  const confirmDialog = useUIStore((state) => state.confirmDialog);
  const openLoginModal = useUIStore((state) => state.openLoginModal);
  const openLoginForChoice = useUIStore((state) => state.openLoginForChoice);
  const openLoginWithNote = useUIStore((state) => state.openLoginWithNote);
  const closeLoginModal = useUIStore((state) => state.closeLoginModal);
  const showToast = useUIStore((state) => state.showToast);
  const confirmAction = useUIStore((state) => state.confirmAction);
  const closeConfirmDialog = useUIStore((state) => state.closeConfirmDialog);

  return {
    isLoginModalOpen,
    confirmDialog,
    openLoginModal,
    openLoginForChoice,
    openLoginWithNote,
    closeLoginModal,
    showToast,
    confirmAction,
    closeConfirmDialog,
  };
};
