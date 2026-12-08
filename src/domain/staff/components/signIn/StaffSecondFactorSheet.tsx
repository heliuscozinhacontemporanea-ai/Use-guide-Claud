import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Dialog } from '../../../../ui/components/Dialog';
import { TextButton } from '../../../../ui/components/TextButton';
import { confirmStaffSecondFactorUseCase } from '../../application/usecases/confirmStaffSecondFactorUseCase';
import type { SecondFactorMethod } from '../../types/staffSession';
import { StaffCodeForm } from '../fields/StaffCodeForm';
import { StaffLostAuthenticatorPage } from './StaffLostAuthenticatorPage';

/**
 * EN2: o código da segunda etapa em toda entrada. Folha cheia porque tem campo com teclado
 * (DESIGN.md §8, d26), e "Perdi o acesso ao app" (EN2b) entra como página dela (uma folha por vez).
 */
export function StaffSecondFactorSheet({
  method,
  onClose,
}: {
  method: SecondFactorMethod | null;
  onClose: () => void;
}) {
  const { t } = useTranslation();
  const [lostOpen, setLostOpen] = useState(false);
  const sms = method === 'sms';

  const close = () => {
    setLostOpen(false);
    onClose();
  };

  return (
    <Dialog
      open={method !== null}
      onOpenChange={(open) => !open && close()}
      size="full"
      pages
      title={t(sms ? 'code.smsHeading' : 'code.heading')}
      description={t(sms ? 'code.smsIntro' : 'code.intro')}
    >
      <StaffCodeForm
        submitLabel={t('code.submit')}
        onConfirm={async (code) => {
          await confirmStaffSecondFactorUseCase(code);
          close();
        }}
      />
      <div className="mt-1.5 flex justify-center">
        <TextButton tone="accent" onClick={() => setLostOpen(true)}>
          {t('code.lost')}
        </TextButton>
      </div>
      <Dialog open={lostOpen} onOpenChange={setLostOpen} size="full" title={t('lost.heading')}>
        <StaffLostAuthenticatorPage onDone={() => setLostOpen(false)} />
      </Dialog>
    </Dialog>
  );
}
