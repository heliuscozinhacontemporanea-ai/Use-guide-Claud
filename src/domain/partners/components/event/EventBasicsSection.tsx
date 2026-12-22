import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { FIELD_LABEL } from '../../../../ui/styles/controls';
import { CUSTOM_EVENT_CATEGORY, EVENT_CATEGORIES } from '../../../events';
import type { PartnerBusiness } from '../../types/partner';
import { RequiredMark } from '../sections/SignupFieldParts';
import { EventSelect } from './EventSelect';
import { EVENT_INPUT, type EventSectionProps, updateEventField } from './eventSectionProps';

const DESCRIPTION_MAX = 400;

interface EventBasicsSectionProps extends EventSectionProps {
  businesses?: PartnerBusiness[];
  /** Evento do Use Guide (escolhas da F4): o estabelecimento é opcional (lugar público). */
  useGuide?: boolean;
}

export function EventBasicsSection({
  item,
  onChange,
  businesses,
  useGuide = false,
}: EventBasicsSectionProps) {
  const { t } = useTranslation();
  const props = { item, onChange };
  const establishments = (businesses ?? []).filter((business) => business.type === 'item');
  const establishmentLabel = useGuide ? (
    t('partnerCatalog.fields.establishmentOptional')
  ) : (
    <>
      {t('partnerCatalog.fields.establishment')}
      <RequiredMark />
    </>
  );

  return (
    <div className="space-y-4">
      {/* Todo evento de parceiro pertence a um estabelecimento ou ao perfil de produtor (D9). */}
      {item.id ? (
        <div>
          <span className={FIELD_LABEL}>{establishmentLabel}</span>
          <div className={cn(EVENT_INPUT, 'flex items-center justify-between gap-3 py-2')}>
            <span className="min-w-0 break-words">
              {establishments.find((business) => business.businessId === item.establishmentId)
                ?.businessName ||
                (useGuide && !item.establishmentId
                  ? t('partnerCatalog.fields.noEstablishment')
                  : t('partnerCatalog.fields.establishmentReadOnly'))}
            </span>
            <span className="shrink-0 text-caption text-ink-muted">
              {t('partnerCatalog.fields.readOnly')}
            </span>
          </div>
        </div>
      ) : (
        <div>
          <label className="block">
            <span className={FIELD_LABEL}>{establishmentLabel}</span>
            <EventSelect
              value={item.establishmentId || ''}
              onChange={(value) => updateEventField(props, 'establishmentId', value)}
              empty={!useGuide && !item.establishmentId}
              required={!useGuide}
            >
              {/* Sem estabelecimento, o evento do Use Guide fica num lugar público. */}
              <option value="" disabled={!useGuide}>
                {t(
                  useGuide
                    ? 'partnerCatalog.fields.noEstablishment'
                    : 'partnerCatalog.fields.establishmentPlaceholder'
                )}
              </option>
              {establishments.map((business) => (
                <option key={business.businessId} value={business.businessId}>
                  {business.businessName}
                </option>
              ))}
            </EventSelect>
          </label>
          {(useGuide || establishments.length === 0) && (
            <p className="mt-1.5 px-1 text-caption text-ink-muted">
              {t(
                useGuide
                  ? 'partnerCatalog.fields.useGuidePlaces'
                  : 'partnerCatalog.fields.establishmentEmpty'
              )}
            </p>
          )}
        </div>
      )}

      <label className="block">
        <span className={FIELD_LABEL}>
          {t('partnerCatalog.fields.name')}
          <RequiredMark />
        </span>
        <input
          type="text"
          value={item.name || ''}
          onChange={(e) => updateEventField(props, 'name', e.target.value)}
          maxLength={100}
          aria-required
          className={EVENT_INPUT}
          placeholder={t('partnerCatalog.fields.namePlaceholder')}
        />
      </label>

      <label className="block">
        <span className={FIELD_LABEL}>
          {t('partnerCatalog.fields.category')}
          <RequiredMark />
        </span>
        {/* TODO: B75 — a categoria do evento é gravada em português e aparece assim nos 3 idiomas. */}
        <EventSelect
          value={item.eventCategory || ''}
          onChange={(eventCategory) =>
            onChange({
              ...item,
              eventCategory,
              ...(eventCategory !== CUSTOM_EVENT_CATEGORY && { customCategory: '' }),
            })
          }
          empty={!item.eventCategory}
          required
        >
          <option value="" disabled>
            {t('partnerCatalog.fields.categoryPlaceholder')}
          </option>
          {EVENT_CATEGORIES.map((category) => (
            <option key={category} value={category}>
              {category}
            </option>
          ))}
        </EventSelect>
      </label>

      {item.eventCategory === CUSTOM_EVENT_CATEGORY && (
        <label className="block">
          <span className={FIELD_LABEL}>
            {t('partnerCatalog.fields.customCategory')}
            <RequiredMark />
          </span>
          <input
            type="text"
            value={item.customCategory || ''}
            onChange={(e) => updateEventField(props, 'customCategory', e.target.value)}
            maxLength={100}
            aria-required
            className={EVENT_INPUT}
            placeholder={t('partnerCatalog.fields.customCategoryPlaceholder')}
          />
        </label>
      )}

      <label className="block">
        <span className={cn(FIELD_LABEL, 'flex items-baseline justify-between gap-3')}>
          {t('partnerCatalog.fields.description')}
          <span className="shrink-0 text-caption tabular-nums">
            {item.description?.length || 0}/{DESCRIPTION_MAX}
          </span>
        </span>
        <textarea
          value={item.description || ''}
          onChange={(e) =>
            updateEventField(props, 'description', e.target.value.slice(0, DESCRIPTION_MAX))
          }
          rows={5}
          className={cn(EVENT_INPUT, 'py-3 resize-none')}
          placeholder={t('partnerCatalog.fields.descriptionPlaceholder')}
        />
      </label>
    </div>
  );
}
