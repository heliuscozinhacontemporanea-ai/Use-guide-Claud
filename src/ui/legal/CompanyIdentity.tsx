import { useTranslation } from 'react-i18next';
import { type CompanyIdentity, SUPPORT_EMAIL } from '../../shared/constants/company';
import { formatCnpj } from '../../shared/utils/purchaseCheckout';
import { KeyValueList } from '../components/KeyValueList';

/** Razão social, CNPJ, endereço e atendimento, com o que ainda não foi informado dito às claras. */
export function CompanyIdentityList({ company }: { company: CompanyIdentity | null }) {
  const { t } = useTranslation();
  const missing = t('legal.company.missing');
  return (
    <KeyValueList
      label={t('legal.company.title')}
      items={[
        {
          key: 'legalName',
          label: t('legal.company.legalName'),
          value: company?.legalName ?? missing,
        },
        {
          key: 'cnpj',
          label: t('legal.company.cnpj'),
          value: company ? formatCnpj(company.cnpj) : missing,
        },
        { key: 'address', label: t('legal.company.address'), value: company?.address ?? missing },
        { key: 'support', label: t('legal.company.support'), value: SUPPORT_EMAIL },
      ]}
    />
  );
}

/** Pé da tela Explorar: aparece só com os dados informados. */
export function CompanyFooter({ company }: { company: CompanyIdentity | null }) {
  const { t } = useTranslation();
  if (!company) return null;
  return (
    <footer className="space-y-0.5 px-4 pt-4 text-center text-caption text-ink-muted">
      <p>{company.legalName}</p>
      <p>{t('legal.company.cnpjLine', { number: formatCnpj(company.cnpj) })}</p>
      <p>{company.address}</p>
      <p>{SUPPORT_EMAIL}</p>
    </footer>
  );
}
