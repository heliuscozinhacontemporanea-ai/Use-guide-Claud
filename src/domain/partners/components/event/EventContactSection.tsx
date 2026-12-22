import { Building2, Camera, Globe, type LucideIcon, MapPin } from 'lucide-react';
import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import { cn } from '../../../../shared/utils/cn';
import { BR_STATES } from '../../../../shared/utils/timeZones';
import { E164PhoneField } from '../../../../ui/components/E164PhoneField';
import { FIELD_LABEL } from '../../../../ui/styles/controls';
import type { PartnerContentEditorState } from '../../types/partnerContent';
import { RequiredMark } from '../sections/SignupFieldParts';
import { RegionInput } from '../steps/PlaceFields';
import { EventSelect } from './EventSelect';
import { EVENT_INPUT, type EventSectionProps, updateEventField } from './eventSectionProps';

type TextField = 'websiteLink' | 'instagramLink' | 'googleMapsLink' | 'address';

function IconTextField({
  label,
  icon: Icon,
  field,
  placeholder,
  required = false,
  link = false,
  section,
}: {
  label: string;
  icon: LucideIcon;
  field: TextField;
  placeholder: string;
  required?: boolean;
  /** Abre o teclado de endereço da internet no celular. */
  link?: boolean;
  section: EventSectionProps;
}) {
  const value: PartnerContentEditorState[TextField] = section.item[field];
  return (
    <label className="block">
      <span className={FIELD_LABEL}>
        {label}
        <RequiredMark show={required} />
      </span>
      <span className="relative block">
        <Icon
          size={16}
          aria-hidden="true"
          className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-muted"
        />
        <input
          type="text"
          inputMode={link ? 'url' : undefined}
          placeholder={placeholder}
          value={value || ''}
          onChange={(e) => updateEventField(section, field, e.target.value)}
          maxLength={300}
          aria-required={required || undefined}
          className={cn(EVENT_INPUT, 'pl-11')}
        />
      </span>
    </label>
  );
}

/**
 * Páginas Contato e Local de Editar evento (p18). `placeFields`: evento do Use Guide sem
 * estabelecimento (escolhas da F4), que pede estado e cidade para o fuso (D28).
 */
export function EventContactSection({
  item,
  onChange,
  part,
  placeFields = false,
}: EventSectionProps & { part: 'contact' | 'location'; placeFields?: boolean }) {
  const { t } = useTranslation();
  const regionId = useId();
  const section = { item, onChange };

  if (part === 'contact') {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="partner-event-phone" className={FIELD_LABEL}>
            {t('partnerCatalog.fields.phone')}
          </label>
          <E164PhoneField
            id="partner-event-phone"
            value={item.phone}
            onChange={(e164) => updateEventField(section, 'phone', e164)}
          />
        </div>
        <IconTextField
          section={section}
          field="websiteLink"
          label={t('partnerCatalog.fields.site')}
          icon={Globe}
          placeholder="https://…"
          link
        />
        <IconTextField
          section={section}
          field="instagramLink"
          label={t('partnerCatalog.fields.instagram')}
          icon={Camera}
          placeholder={t('partnerCatalog.fields.instagramPlaceholder')}
        />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      {placeFields && (
        <div className="sm:col-span-2">
          <div className="grid grid-cols-[7.5rem_1fr] gap-3">
            <EventSelect
              value={item.state || 'CE'}
              ariaLabel={t('partnerCatalog.fields.state')}
              onChange={(value) => updateEventField(section, 'state', value)}
            >
              {BR_STATES.map((state) => (
                <option key={state} value={state}>
                  {state}
                </option>
              ))}
            </EventSelect>
            <input
              type="text"
              value={item.city || ''}
              maxLength={100}
              aria-label={t('partnerCatalog.fields.city')}
              placeholder={t('partnerCatalog.fields.city')}
              onChange={(e) => updateEventField(section, 'city', e.target.value)}
              className={EVENT_INPUT}
            />
          </div>
          <p className="mt-1.5 px-1 text-caption text-ink-muted">
            {t('partnerCatalog.fields.placeHint')}
          </p>
        </div>
      )}
      <IconTextField
        section={section}
        field="googleMapsLink"
        label={t('partnerCatalog.fields.maps')}
        icon={MapPin}
        placeholder={t('partnerCatalog.fields.mapsPlaceholder')}
        required
        link
      />
      <div>
        <label htmlFor={regionId} className={FIELD_LABEL}>
          {t('partnerCatalog.fields.region')}
          <RequiredMark />
        </label>
        <RegionInput
          id={regionId}
          value={item.location || ''}
          onChange={(value) => updateEventField(section, 'location', value)}
          label={t('partnerCatalog.fields.region')}
          className={EVENT_INPUT}
          required
        />
      </div>
      <div className="sm:col-span-2">
        <IconTextField
          section={section}
          field="address"
          label={t('partnerCatalog.fields.address')}
          icon={Building2}
          placeholder={t('partnerCatalog.fields.addressPlaceholder')}
        />
      </div>
    </div>
  );
}
