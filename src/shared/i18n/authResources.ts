// Entrar, criar conta, recuperar e redefinir a senha (folha de acesso e página do link do e-mail).
type PasswordFieldText = { label: string; placeholder: string; show: string; hide: string };

export interface AuthTranslation {
  tabs: { label: string; login: string; register: string };
  email: string;
  loginEmailPlaceholder: string;
  registerEmailPlaceholder: string;
  firstName: string;
  lastName: string;
  phone: string;
  field: { current: PasswordFieldText; new: PasswordFieldText; confirm: PasswordFieldText };
  login: {
    forgot: string;
    submit: string;
    orUse: string;
    google: string;
    withCode: string;
    noAccount: string;
    signUp: string;
  };
  entry: { choiceKept: string; or: string; submit: string; withPassword: string };
  code: {
    title: string;
    sent: string;
    label: string;
    box: string;
    checking: string;
    wait: string;
    resend: string;
    resent: string;
    another: string;
    changeEmail: string;
    safety: string;
    wrong_one: string;
    wrong_other: string;
    exhausted: string;
    expired: string;
    passwordRemoved: string;
  };
  register: { submit: string; hasAccount: string; login: string };
  forgot: {
    title: string;
    back: string;
    submit: string;
    sentTitle: string;
    sentText: string;
    backToLogin: string;
  };
  reset: {
    title: string;
    errorTitle: string;
    requestNew: string;
    backHome: string;
    successTitle: string;
    successText: string;
    redirect_one: string;
    redirect_other: string;
    loginNow: string;
    requirements: string;
    save: string;
  };
  requirements: { upper: string; lower: string; number: string; special: string; length: string };
  validation: {
    emailRequired: string;
    emailInvalid: string;
    passwordRequired: string;
    firstNameRequired: string;
    firstNameTooLong: string;
    lastNameRequired: string;
    lastNameTooLong: string;
    phoneRequired: string;
    confirmRequired: string;
    mismatch: string;
    passwordMin: string;
    passwordMax: string;
    passwordUpper: string;
    passwordLower: string;
    passwordNumber: string;
    passwordSpecial: string;
  };
  errors: {
    wrongCredentials: string;
    emailInUse: string;
    weakPassword: string;
    invalidEmail: string;
    tooManyRequests: string;
    popupBlocked: string;
    accountExists: string;
    unauthorizedDomain: string;
    network: string;
    recentLogin: string;
    generic: string;
    recoveryFailed: string;
    invalidLink: string;
    expiredLink: string;
    missingCode: string;
    saveFailed: string;
    codeLimit: string;
    codeUnavailable: string;
    emailRejected: string;
    codeNotAllowed: string;
    accountDisabled: string;
  };
}

export const authPtBR: AuthTranslation = {
  tabs: { label: 'Entrar ou criar conta', login: 'Entrar', register: 'Criar conta' },
  email: 'E-mail',
  loginEmailPlaceholder: 'Seu e-mail cadastrado',
  registerEmailPlaceholder: 'Seu e-mail',
  firstName: 'Nome',
  lastName: 'Sobrenome',
  phone: 'Telefone / WhatsApp',
  field: {
    current: {
      label: 'Senha',
      placeholder: 'Sua senha',
      show: 'Mostrar senha',
      hide: 'Ocultar senha',
    },
    new: {
      label: 'Nova senha',
      placeholder: 'Nova senha',
      show: 'Mostrar nova senha',
      hide: 'Ocultar nova senha',
    },
    confirm: {
      label: 'Confirmar senha',
      placeholder: 'Confirmar senha',
      show: 'Mostrar confirmação',
      hide: 'Ocultar confirmação',
    },
  },
  login: {
    forgot: 'Esqueceu a senha?',
    submit: 'Entrar',
    orUse: 'ou use',
    google: 'Continuar com Google',
    withCode: 'Entrar com código',
    noAccount: 'Ainda não tem conta?',
    signUp: 'Criar conta',
  },
  entry: {
    choiceKept: 'Sua escolha fica guardada enquanto você entra.',
    or: 'ou',
    submit: 'Receber código',
    withPassword: 'Entrar com senha',
  },
  code: {
    title: 'Digite o código',
    sent: 'Enviamos 6 números para <strong>{{email}}</strong>. O código vale por 10 minutos.',
    label: 'Código de 6 números',
    box: 'Número {{index}} de 6',
    checking: 'Conferindo o código…',
    wait: 'Não chegou? Veja no spam ou peça outro em {{time}}.',
    resend: 'Não chegou? Veja no spam ou <again>peça outro</again>.',
    resent: 'Enviamos outro código. O anterior não vale mais.',
    another: 'Enviar outro código',
    changeEmail: 'Trocar o e-mail',
    safety: 'Nunca pedimos este código por telefone ou mensagem.',
    wrong_one: 'Código errado. Você ainda tem {{count}} tentativa.',
    wrong_other: 'Código errado. Você ainda tem {{count}} tentativas.',
    exhausted: 'Foram 5 tentativas. Agora, só com um código novo.',
    expired: 'Este código não vale mais. Peça outro.',
    passwordRemoved:
      'Sua senha antiga foi apagada, porque o e-mail nunca tinha sido confirmado. Para criar outra, use “Esqueceu a senha?”.',
  },
  register: { submit: 'Criar conta', hasAccount: 'Já tem conta?', login: 'Entrar' },
  forgot: {
    title: 'Recuperar senha',
    back: 'Voltar para entrar',
    submit: 'Enviar link',
    sentTitle: 'Link enviado',
    sentText:
      'Se este e-mail estiver cadastrado, você vai receber um link para redefinir a senha. Confira a caixa de entrada e o spam.',
    backToLogin: 'Voltar para entrar',
  },
  reset: {
    title: 'Nova senha',
    errorTitle: 'Não deu certo',
    requestNew: 'Pedir novo link',
    backHome: 'Voltar ao início',
    successTitle: 'Senha redefinida',
    successText: 'Entre com a nova senha.',
    redirect_one: 'Abrindo a tela de entrar em {{count}} segundo…',
    redirect_other: 'Abrindo a tela de entrar em {{count}} segundos…',
    loginNow: 'Entrar agora',
    requirements: 'A senha precisa ter',
    save: 'Salvar senha',
  },
  requirements: {
    upper: 'Letra maiúscula',
    lower: 'Letra minúscula',
    number: 'Número',
    special: 'Símbolo',
    length: 'Pelo menos 8 caracteres',
  },
  validation: {
    emailRequired: 'Informe o e-mail.',
    emailInvalid: 'Confira o formato do e-mail.',
    passwordRequired: 'Informe a senha.',
    firstNameRequired: 'Informe o nome.',
    firstNameTooLong: 'O nome pode ter até 50 caracteres.',
    lastNameRequired: 'Informe o sobrenome.',
    lastNameTooLong: 'O sobrenome pode ter até 50 caracteres.',
    phoneRequired: 'Informe o telefone ou WhatsApp.',
    confirmRequired: 'Confirme a senha.',
    mismatch: 'As senhas não são iguais.',
    passwordMin: 'A senha precisa ter pelo menos 8 caracteres.',
    passwordMax: 'A senha pode ter no máximo 100 caracteres.',
    passwordUpper: 'A senha precisa ter uma letra maiúscula.',
    passwordLower: 'A senha precisa ter uma letra minúscula.',
    passwordNumber: 'A senha precisa ter um número.',
    passwordSpecial: 'A senha precisa ter um símbolo.',
  },
  errors: {
    wrongCredentials: 'E-mail ou senha incorretos.',
    emailInUse: 'Este e-mail já tem cadastro.',
    weakPassword:
      'A senha precisa de 8 a 100 caracteres, com maiúscula, minúscula, número e símbolo.',
    invalidEmail: 'Confira o formato do e-mail.',
    tooManyRequests: 'Muitas tentativas seguidas. Aguarde alguns instantes.',
    popupBlocked: 'O navegador bloqueou a janela do Google. Permita janelas para continuar.',
    accountExists:
      'Este e-mail já tem conta com outra forma de entrar. Use a que você escolheu no cadastro.',
    unauthorizedDomain: 'Este endereço não está liberado para entrar. Tente pelo app oficial.',
    network: 'Sem conexão. Confira a internet e tente de novo.',
    recentLogin: 'Por segurança, entre de novo para continuar.',
    generic: 'Não foi possível entrar agora. Tente de novo.',
    recoveryFailed: 'Não foi possível enviar o e-mail de recuperação. Tente de novo.',
    invalidLink: 'Este link não funciona. Peça um novo.',
    expiredLink: 'Este link expirou ou já foi usado.',
    missingCode: 'Este link está incompleto. Abra de novo pelo e-mail ou peça um novo.',
    codeLimit: 'Você pediu muitos códigos. Tente de novo mais tarde ou entre com Google ou senha.',
    codeUnavailable: 'Não foi possível enviar o código agora. Entre com Google ou com senha.',
    emailRejected: 'Não conseguimos enviar para este e-mail. Confira o endereço.',
    codeNotAllowed: 'Esta conta não entra com código. Use Google ou senha.',
    accountDisabled: 'Esta conta está desativada. Escreva para a ajuda.',
    saveFailed: 'Não foi possível salvar a nova senha. Tente de novo.',
  },
};
