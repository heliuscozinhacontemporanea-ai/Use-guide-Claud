/** Textos de Minha conta e Nova senha (menu do perfil). pt-BR é a fonte. */
export interface AccountTranslation {
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  save: string;
  saving: string;
  changePassword: string;
  showPassword: string;
  hidePassword: string;
  password: {
    title: string;
    current: string;
    new: string;
    confirm: string;
    requirements: string;
    rules: { upper: string; lower: string; number: string; special: string; length: string };
    submit: string;
    saving: string;
  };
  /** Recorte da foto de perfil. */
  crop: { title: string; hint: string; zoom: string; cancel: string; save: string };
  delete: {
    action: string;
    title: string;
    message: string;
    partnerNote: string;
    passwordLabel: string;
    useCode: string;
    codeIntro: string;
    sendCode: string;
    codeConfirmed: string;
    confirm: string;
    deleting: string;
    cancel: string;
  };
  validation: {
    firstNameRequired: string;
    firstNameTooLong: string;
    lastNameRequired: string;
    lastNameTooLong: string;
    phoneInvalid: string;
    currentRequired: string;
    newRules: string;
    confirmRequired: string;
    mismatch: string;
    passwordRequired: string;
  };
  feedback: {
    profileSaved: string;
    profileError: string;
    passwordSaved: string;
    passwordError: string;
    wrongPassword: string;
    googleCanceled: string;
    deleteError: string;
    recentLogin: string;
    closureBookings: string;
    closureSessions: string;
    closureDebts: string;
    closurePayouts: string;
    closureRefunds: string;
    photoSaved: string;
    photoError: string;
  };
}

export const accountPtBR: AccountTranslation = {
  firstName: 'Nome',
  lastName: 'Sobrenome',
  phone: 'Telefone',
  email: 'E-mail',
  save: 'Salvar alterações',
  saving: 'Salvando…',
  changePassword: 'Alterar senha',
  showPassword: 'Mostrar senha',
  hidePassword: 'Ocultar senha',
  password: {
    title: 'Nova senha',
    current: 'Senha atual',
    new: 'Nova senha',
    confirm: 'Confirmar nova senha',
    requirements: 'A nova senha precisa ter:',
    rules: {
      upper: 'Letra maiúscula',
      lower: 'Letra minúscula',
      number: 'Número',
      special: 'Símbolo',
      length: '8 a 100 caracteres',
    },
    submit: 'Atualizar senha',
    saving: 'Atualizando…',
  },
  crop: {
    title: 'Ajustar foto',
    hint: 'Arraste e aproxime até o rosto ficar na moldura.',
    zoom: 'Zoom',
    cancel: 'Cancelar',
    save: 'Salvar foto',
  },
  delete: {
    action: 'Excluir conta',
    title: 'Excluir sua conta?',
    message: 'A exclusão é definitiva e não pode ser desfeita.',
    partnerNote: 'Seus estabelecimentos e eventos cadastrados também serão excluídos.',
    useCode: 'Não lembra? Use um código por e-mail',
    codeIntro: 'Para confirmar que é você, vamos enviar um código para <strong>{{email}}</strong>.',
    sendCode: 'Enviar código',
    codeConfirmed: 'Código conferido. Agora você pode excluir a conta.',
    passwordLabel: 'Para confirmar, digite sua senha',
    confirm: 'Excluir conta',
    deleting: 'Excluindo…',
    cancel: 'Manter conta',
  },
  validation: {
    firstNameRequired: 'Informe o nome.',
    firstNameTooLong: 'O nome pode ter até 50 caracteres.',
    lastNameRequired: 'Informe o sobrenome.',
    lastNameTooLong: 'O sobrenome pode ter até 50 caracteres.',
    phoneInvalid: 'Confira o DDD e o número do telefone.',
    currentRequired: 'Informe a senha atual.',
    newRules: 'A senha precisa de 8 a 100 caracteres, com maiúscula, minúscula, número e símbolo.',
    confirmRequired: 'Confirme a nova senha.',
    mismatch: 'As senhas não são iguais.',
    passwordRequired: 'Informe a senha para confirmar.',
  },
  feedback: {
    profileSaved: 'Dados salvos.',
    profileError: 'Não foi possível salvar. Tente de novo.',
    passwordSaved: 'Senha atualizada.',
    passwordError: 'Não foi possível atualizar a senha. Tente de novo.',
    wrongPassword: 'Senha incorreta. Confira e tente de novo.',
    googleCanceled: 'Cancelado: confirme com sua conta Google para continuar.',
    deleteError: 'Não foi possível excluir a conta. Confira sua conexão e tente de novo.',
    recentLogin: 'Por segurança, entre de novo na conta antes de excluí-la.',
    closureBookings:
      'Sua conta tem reservas ativas como parceiro. Cancele os horários na agenda do painel e tente de novo.',
    closureSessions:
      'Sua conta tem datas de evento futuras com ingressos ou cortesias. Cancele ou adie pela folha da data, no painel, e tente de novo.',
    closureDebts:
      'Sua conta tem multa em aberto. Quite em Ganhos, no painel do parceiro, e tente de novo.',
    closurePayouts:
      'Sua conta tem repasses a receber ou retidos por reclamação. Aguarde a transferência e tente de novo.',
    closureRefunds:
      'Você tem um reembolso a receber. Veja a compra no seu perfil e exclua a conta depois que o dinheiro chegar.',
    photoSaved: 'Foto atualizada.',
    photoError: 'Não foi possível usar esta foto. Tente outra.',
  },
};
