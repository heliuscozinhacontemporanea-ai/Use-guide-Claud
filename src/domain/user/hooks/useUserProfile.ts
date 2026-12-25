import { useEffect, useState } from 'react';
import {
  type DeletionProof,
  deleteCurrentUserUseCase,
} from '../application/usecases/deleteCurrentUserUseCase';
import { updateCurrentUserUseCase } from '../application/usecases/updateCurrentUserUseCase';
import { updatePasswordUseCase } from '../application/usecases/updatePasswordUseCase';
import { useAccount } from '../context/AccountContext';
import { PasswordData, ShowPasswordsData, UserData } from '../types/user';
import { deleteAccountFeedbackKey } from '../utils/deleteAccountFeedback';

export function useUserProfile(onAccountDeleted?: () => void) {
  const { user, profile, refreshProfile } = useAccount();
  const [userData, setUserData] = useState<UserData>({
    firstName: '',
    lastName: '',
    phone: '',
  });
  const [passwordData, setPasswordData] = useState<PasswordData>({
    current: '',
    new: '',
    confirm: '',
  });
  const [showPasswords, setShowPasswords] = useState<ShowPasswordsData>({
    current: false,
    new: false,
    confirm: false,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  // `text` é a chave de tradução do aviso; quem mostra traduz.
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // O perfil da conta chega depois da sessão (na conta nova, só quando o nome é gravado).
  useEffect(() => {
    if (!profile) return;
    setUserData({
      firstName: profile.firstName || '',
      lastName: profile.lastName || '',
      phone: profile.phone || '',
    });
  }, [profile]);
  const created = profile?.createdAt ? new Date(profile.createdAt) : null;
  const memberSince = created && !Number.isNaN(created.getTime()) ? created.toISOString() : null;

  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => {
        setMessage(null);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [message]);

  const updateProfile = async (): Promise<boolean> => {
    if (!user) return false;
    setIsLoading(true);
    setMessage(null);
    try {
      await updateCurrentUserUseCase(userData);
      await refreshProfile();
      setMessage({ type: 'success', text: 'account.feedback.profileSaved' });
      return true;
    } catch (error: unknown) {
      console.error('[useUserProfile] Error updating profile:', error);
      // Nunca a mensagem crua do SDK para quem usa o app (AGENTS.md §10.2): só a chave do aviso.
      setMessage({ type: 'error', text: 'account.feedback.profileError' });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const updatePassword = async (): Promise<boolean> => {
    if (!user?.email) return false;

    setIsLoading(true);
    setMessage(null);
    try {
      await updatePasswordUseCase(user.email, passwordData);
      setMessage({ type: 'success', text: 'account.feedback.passwordSaved' });
      return true;
    } catch (error: unknown) {
      const err = error as { message?: string; code?: string };
      console.error('[useUserProfile] Error updating password:', error);
      let text = 'account.feedback.passwordError';
      if (
        err?.code === 'auth/popup-closed-by-user' ||
        err?.code === 'auth/cancelled-popup-request'
      ) {
        text = 'account.feedback.googleCanceled';
      } else if (err?.code === 'auth/invalid-credential' || err?.code === 'auth/wrong-password') {
        text = 'account.feedback.wrongPassword';
      }
      setMessage({ type: 'error', text });
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const deleteAccount = async (proof: DeletionProof) => {
    if (!user?.email) return;
    setIsLoading(true);
    setMessage(null);

    try {
      await deleteCurrentUserUseCase(user.email, proof);
      if (onAccountDeleted) {
        onAccountDeleted();
      }
    } catch (error: unknown) {
      console.error('[useUserProfile] Error deleting account:', error);
      const text = deleteAccountFeedbackKey(error);
      setMessage({ type: 'error', text });
    } finally {
      setIsLoading(false);
    }
  };

  return {
    user,
    userData,
    setUserData,
    memberSince,
    passwordData,
    setPasswordData,
    showPasswords,
    setShowPasswords,
    isLoading,
    showDeleteConfirm,
    setShowDeleteConfirm,
    message,
    setMessage,
    updateProfile,
    updatePassword,
    deleteAccount,
  };
}
