import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useEffect, useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '../../../shared/i18n';
import { PASSWORD_MAX_LENGTH } from '../../auth';
import { AccountView } from './AccountView';

const SAVED = { firstName: 'Ana', lastName: 'Lima', phone: '+5588999990000' };

/** O perfil chega depois de a tela abrir, como no menu; `onSave` recebe o que seria gravado. */
function Harness({
  onSave,
  deleting = false,
}: {
  onSave: (data: typeof SAVED) => void;
  deleting?: boolean;
}) {
  const [userData, setUserData] = useState({ firstName: '', lastName: '', phone: '' });
  useEffect(() => setUserData(SAVED), []);
  return (
    <AccountView
      user={null}
      userData={userData}
      setUserData={setUserData}
      isLoading={false}
      isPartner={false}
      showDeleteConfirm={deleting}
      setShowDeleteConfirm={vi.fn()}
      onUpdateProfile={() => onSave(userData)}
      onChangePassword={vi.fn()}
      onDeleteAccount={vi.fn()}
      signInMethod="password"
    />
  );
}

describe('AccountView: telefone em E.164 (B109)', () => {
  const phone = () => screen.getByLabelText(i18n.t('account.phone'));
  const save = () => fireEvent.click(screen.getByRole('button', { name: i18n.t('account.save') }));

  it('mostra o telefone salvo com a máscara e salva em E.164', async () => {
    const onSave = vi.fn();
    render(<Harness onSave={onSave} />);
    expect(phone()).toHaveValue('(88) 99999-0000');
    fireEvent.change(phone(), { target: { value: '(85) 98888-7777' } });
    save();
    await waitFor(() => expect(onSave).toHaveBeenCalledWith({ ...SAVED, phone: '+5585988887777' }));
  });

  it('número pela metade não salva nem some ao mudar o nome', async () => {
    const onSave = vi.fn();
    render(<Harness onSave={onSave} />);
    fireEvent.change(phone(), { target: { value: '8598' } });
    fireEvent.change(screen.getByLabelText(i18n.t('account.firstName')), {
      target: { value: 'Bia' },
    });
    expect(phone()).toHaveValue('(85) 98');
    save();
    expect(await screen.findByRole('alert')).toHaveTextContent(i18n.t('common.phone.invalid'));
    expect(onSave).not.toHaveBeenCalled();
  });
});

describe('AccountView: limites iguais aos do cadastro', () => {
  it('o nome para nos 50 caracteres do servidor e a senha aceita o tamanho da regra', () => {
    render(<Harness onSave={vi.fn()} deleting />);
    expect(screen.getByLabelText(i18n.t('account.firstName'))).toHaveAttribute('maxlength', '50');
    expect(screen.getByLabelText(i18n.t('account.lastName'))).toHaveAttribute('maxlength', '50');
    // Com 20, quem tem senha mais longa não conseguia confirmar a exclusão da conta.
    expect(screen.getByLabelText(i18n.t('account.delete.passwordLabel'))).toHaveAttribute(
      'maxlength',
      String(PASSWORD_MAX_LENGTH)
    );
  });
});
