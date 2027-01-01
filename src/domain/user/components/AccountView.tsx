import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronRight, Lock } from 'lucide-react';
import { type Dispatch, type SetStateAction, useEffect, useId, useRef } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { E164PhoneField } from '../../../ui/components/E164PhoneField';
import { EmailText } from '../../../ui/components/EmailText';
import type { PhoneInputFieldRef } from '../../../ui/components/PhoneInputField';
import { BUTTON_PRIMARY, FIELD_LABEL, INPUT } from '../../../ui/styles/controls';
import type { SignInMethod, UserSession } from '../../auth';
import type { DeletionProof } from '../application/usecases/deleteCurrentUserUseCase';
import { type UpdateProfileFormData, updateProfileSchema } from '../schemas/userSchema';
import { DeleteAccountSection } from './DeleteAccountSection';

type ProfileData = { firstName: string; lastName: string; phone: string };

interface AccountViewProps {
  user: UserSession | null;
  userData: ProfileData;
  setUserData: Dispatch<SetStateAction<ProfileData>>;
  isLoading: boolean;
  isPartner: boolean;
  showDeleteConfirm: boolean;
  setShowDeleteConfirm: (show: boolean) => void;
  onUpdateProfile: () => void;
  onChangePassword: () => void;
  onDeleteAccount: (proof: DeletionProof) => void;
  signInMethod: SignInMethod;
}

const FIELD_ERROR = 'px-1 mt-1 text-caption text-danger';

/** Menu › Minha conta. O `<` e o título ficam na barra fixa da folha do perfil (D33). */
export function AccountView({
  user,
  userData,
  setUserData,
  isLoading,
  isPartner,
  showDeleteConfirm,
  setShowDeleteConfirm,
  onUpdateProfile,
  onChangePassword,
  onDeleteAccount,
  signInMethod,
}: AccountViewProps) {
  const { t } = useTranslation();
  const ids = useId();
  const phoneRef = useRef<PhoneInputFieldRef>(null);

  const {
    register,
    handleSubmit,
    control,
    setValue,
    formState: { errors },
  } = useForm<UpdateProfileFormData>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: userData,
  });

  useEffect(() => {
    setValue('firstName', userData.firstName);
    setValue('lastName', userData.lastName);
    setValue('phone', userData.phone);
  }, [userData, setValue]);

  const onSubmit = (data: UpdateProfileFormData) => {
    if (phoneRef.current && !phoneRef.current.validate()) return;
    setUserData(data);
    onUpdateProfile();
  };

  const firstName = register('firstName');
  const lastName = register('lastName');

  return (
    <div className="flex flex-col gap-8">
      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-5" noValidate>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(9rem,100%),1fr))] gap-3">
          <div>
            <label htmlFor={`${ids}-first`} className={FIELD_LABEL}>
              {t('account.firstName')}
            </label>
            <input
              id={`${ids}-first`}
              type="text"
              autoComplete="given-name"
              maxLength={50}
              aria-invalid={Boolean(errors.firstName)}
              {...firstName}
              onChange={(e) => {
                void firstName.onChange(e);
                setUserData((prev) => ({ ...prev, firstName: e.target.value }));
              }}
              className={INPUT}
            />
            {errors.firstName?.message && (
              <p className={FIELD_ERROR}>{t(errors.firstName.message)}</p>
            )}
          </div>
          <div>
            <label htmlFor={`${ids}-last`} className={FIELD_LABEL}>
              {t('account.lastName')}
            </label>
            <input
              id={`${ids}-last`}
              type="text"
              autoComplete="family-name"
              maxLength={50}
              aria-invalid={Boolean(errors.lastName)}
              {...lastName}
              onChange={(e) => {
                void lastName.onChange(e);
                setUserData((prev) => ({ ...prev, lastName: e.target.value }));
              }}
              className={INPUT}
            />
            {errors.lastName?.message && (
              <p className={FIELD_ERROR}>{t(errors.lastName.message)}</p>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="account-phone-field" className={FIELD_LABEL}>
            {t('account.phone')}
          </label>
          <Controller
            name="phone"
            control={control}
            render={({ field }) => (
              <E164PhoneField
                ref={phoneRef}
                id="account-phone-field"
                value={field.value}
                onChange={(e164) => {
                  const phone = e164 ?? '';
                  field.onChange(phone);
                  setUserData((prev) => ({ ...prev, phone }));
                }}
                required
                error={errors.phone?.message}
              />
            )}
          />
        </div>

        <button type="submit" disabled={isLoading} className={`${BUTTON_PRIMARY} w-full min-h-12`}>
          {isLoading ? t('account.saving') : t('account.save')}
        </button>
      </form>

      <div className="flex flex-col gap-3">
        <div>
          <p className={FIELD_LABEL}>{t('account.email')}</p>
          <p className="min-h-11 px-3 flex items-center rounded-control bg-surface border border-line text-control text-ink-muted break-words">
            {user?.email && <EmailText email={user.email} />}
          </p>
        </div>
        {signInMethod === 'password' && (
          <button
            type="button"
            onClick={onChangePassword}
            disabled={isLoading}
            className="press w-full min-h-14 px-4 flex items-center gap-3 rounded-card bg-surface border border-line text-left hover:bg-ink/[0.03] focus-visible:ring-2 focus-visible:ring-teal-400/50 focus-visible:outline-none disabled:opacity-50"
          >
            <Lock size={20} className="text-ink-muted shrink-0" aria-hidden="true" />
            <span className="flex-1 text-body font-semibold text-ink">
              {t('account.changePassword')}
            </span>
            <ChevronRight size={20} className="text-ink-subtle shrink-0" aria-hidden="true" />
          </button>
        )}
      </div>

      <DeleteAccountSection
        email={user?.email ?? ''}
        method={signInMethod}
        isPartner={isPartner}
        isLoading={isLoading}
        open={showDeleteConfirm}
        onOpenChange={setShowDeleteConfirm}
        onDelete={onDeleteAccount}
      />
    </div>
  );
}
