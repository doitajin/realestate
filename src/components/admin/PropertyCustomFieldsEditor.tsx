'use client';

import React, { useEffect, useState, type ChangeEvent } from 'react';
import { useField, useFormFields, useTranslation } from '@payloadcms/ui';
import type { FieldClientComponent } from 'payload';
import type { PropertyCustomField } from '@/payload-types';
import { useAdminT } from '@/lib/adminI18n';

type FieldValue =
  | string
  | number
  | boolean
  | string[]
  | null
  | undefined;

type CustomFieldValues = Record<string, FieldValue>;

function getLocalized(val: unknown, locale = 'en'): string {
  if (!val) return '';
  if (typeof val === 'string') return val;
  if (typeof val === 'object') {
    const obj = val as Record<string, string>;
    return obj[locale] || obj.en || Object.values(obj)[0] || '';
  }
  return String(val);
}

function extractId(val: unknown): string | null {
  if (val === null || val === undefined || val === '') return null;
  if (typeof val === 'number' || typeof val === 'string') return String(val);
  if (Array.isArray(val)) {
    for (const item of val) {
      const extracted = extractId(item);
      if (extracted) return extracted;
    }
    return null;
  }
  if (typeof val === 'object') {
    const obj = val as Record<string, unknown>;
    if ('id' in obj && obj.id !== undefined && obj.id !== null) return String(obj.id);
    if ('value' in obj && obj.value !== undefined && obj.value !== null) return extractId(obj.value);
  }
  return null;
}

export const PropertyCustomFieldsEditor: FieldClientComponent = ({
  path,
  readOnly,
}) => {
  const t = useAdminT();
  const { i18n } = useTranslation();
  // Definitions carry localized copy (name, unit, help text, option labels), so
  // both the lookup and the requests below have to follow the admin's language.
  const language = typeof i18n?.language === 'string' ? i18n.language : 'en';

  const fieldBasePath = (path ?? 'customFieldValues') as string;
  const { value: customFieldValues, setValue } = useField<CustomFieldValues>({
    path: fieldBasePath,
  });

  const [fields, setFields] = useState<PropertyCustomField[]>([]);
  const [propertyTypesList, setPropertyTypesList] = useState<Array<{ id: number; name: string }>>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [showAllFields, setShowAllFields] = useState<boolean>(false);

  // Read current propertyType from form fields state
  const propertyTypeRaw = useFormFields(([formFields]) => {
    return formFields?.propertyType?.value ?? null;
  });

  const currentTypeId = extractId(propertyTypeRaw);

  useEffect(() => {
    let isMounted = true;
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);

        const [fieldsRes, typesRes] = await Promise.all([
          fetch(`/api/property-custom-fields?where[status][equals]=active&depth=1&sort=sortOrder&limit=100&locale=${encodeURIComponent(language)}`),
          fetch(`/api/property-types?limit=100&depth=0&locale=${encodeURIComponent(language)}`),
        ]);

        if (!fieldsRes.ok) {
          throw new Error(`Failed to fetch custom fields: ${fieldsRes.statusText}`);
        }

        const fieldsData = await fieldsRes.json();
        const typesData = typesRes.ok ? await typesRes.json() : { docs: [] };

        if (isMounted) {
          setFields((fieldsData.docs as PropertyCustomField[]) ?? []);
          setPropertyTypesList(typesData.docs ?? []);
          setLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          setError(err instanceof Error ? err.message : String(err));
          setLoading(false);
        }
      }
    };

    fetchData();

    return () => {
      isMounted = false;
    };
  }, [language]);

  if (loading) {
    return (
      <div className="flex items-center gap-3 p-6 rounded-box border border-base-300 bg-base-100/50">
        <span className="loading loading-spinner loading-sm text-primary" />
        <span className="text-sm text-base-content/70">{t('admin.customFields.loading')}</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 rounded-box border border-error/30 bg-error/10 text-error text-sm">
        <p className="font-semibold">{t('admin.customFields.loadFailedTitle')}</p>
        <p className="text-xs mt-1">{error}</p>
      </div>
    );
  }

  const currentTypeName =
    propertyTypesList.find((pt) => String(pt.id) === String(currentTypeId))?.name || null;

  // Filter fields applicable to the selected property type
  const matchedFields = fields.filter((field) => {
    if (!field.propertyTypes || field.propertyTypes.length === 0) {
      return true; // No restriction -> applies to all properties
    }
    if (!currentTypeId) {
      return true; // No property type selected yet -> show all
    }
    return field.propertyTypes.some((pt) => {
      const ptId = extractId(pt);
      return ptId === currentTypeId;
    });
  });

  const visibleFields = showAllFields ? fields : matchedFields;

  // Case 1: Absolutely no custom fields created in the system yet
  if (fields.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center p-8 text-center rounded-box border border-dashed border-base-300 bg-base-100/40">
        <svg
          className="w-10 h-10 text-base-content/40 mb-3"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
          />
        </svg>
        <h4 className="font-semibold text-sm text-base-content">
          {t('admin.customFields.emptyTitle')}
        </h4>
        <p className="text-xs text-base-content/60 max-w-sm mt-1">
          {t('admin.customFields.emptyBody')}
        </p>
        <a
          href="/admin/collections/property-custom-fields"
          className="btn btn-sm btn-primary mt-4"
          target="_blank"
          rel="noreferrer"
        >
          {t('admin.customFields.emptyCta')} &rarr;
        </a>
      </div>
    );
  }

  // Case 2: Custom fields exist, but none match the current property type
  if (visibleFields.length === 0) {
    return (
      <div className="p-6 rounded-box border border-warning/30 bg-warning/5 space-y-4">
        <div className="flex items-start gap-3">
          <div className="p-2 rounded-lg bg-warning/20 text-warning shrink-0">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div className="space-y-1">
            <h4 className="font-semibold text-sm text-base-content">
              {t('admin.customFields.noMatchTitle')}
            </h4>
            <p className="text-xs text-base-content/70 leading-relaxed">
              {t('admin.customFields.noMatchBody', {
                type: currentTypeName
                  ? t('admin.customFields.typeWithId', { name: currentTypeName, id: currentTypeId })
                  : currentTypeId
                    ? t('admin.customFields.typeIdOnly', { id: currentTypeId })
                    : t('admin.customFields.typeNone'),
                count: fields.length,
              })}
            </p>
            <div className="mt-2 space-y-1.5">
              {fields.map((f) => {
                const assignedNames = (f.propertyTypes ?? [])
                  .map((pt: any) => (typeof pt === 'object' && pt ? pt.name || pt.slug || pt.id : pt))
                  .join(', ');
                return (
                  <div key={f.key} className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-semibold text-base-content">
                      • {getLocalized(f.name, language) || f.key}
                    </span>
                    <span className="badge badge-xs badge-neutral">
                      {t('admin.customFields.restrictedTo', {
                        types: assignedNames || t('admin.customFields.allTypes'),
                      })}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-base-300">
          <button
            type="button"
            className="btn btn-sm btn-primary"
            onClick={() => setShowAllFields(true)}
          >
            {t('admin.customFields.showAllCta')}
          </button>
          <a
            href="/admin/collections/property-custom-fields"
            className="btn btn-sm btn-outline"
            target="_blank"
            rel="noreferrer"
          >
            {t('admin.customFields.manageCta')} &rarr;
          </a>
        </div>
      </div>
    );
  }

  const filledCount = Object.keys(customFieldValues ?? {}).filter((k) => {
    const v = customFieldValues?.[k];
    return v !== undefined && v !== null && v !== '' && (!Array.isArray(v) || v.length > 0);
  }).length;

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-base-300">
        <div>
          <h3 className="text-sm font-bold tracking-tight text-base-content">
            {t('admin.customFields.heading')}
          </h3>
          <p className="text-xs text-base-content/60">
            {t('admin.customFields.subheading')}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="badge badge-sm badge-neutral">
            {t('admin.customFields.filledOf', { filled: filledCount, total: visibleFields.length })}
          </span>
          {currentTypeName ? (
            <span className="badge badge-sm badge-primary badge-outline">
              {t('admin.customFields.typeBadge', { name: currentTypeName })}
            </span>
          ) : currentTypeId ? (
            <span className="badge badge-sm badge-outline">
              {t('admin.customFields.typeIdOnly', { id: currentTypeId })}
            </span>
          ) : null}
          <label className="flex items-center gap-1.5 cursor-pointer text-xs ml-2 text-base-content/80">
            <input
              type="checkbox"
              className="toggle toggle-xs toggle-primary"
              checked={showAllFields}
              onChange={(e) => setShowAllFields(e.target.checked)}
            />
            <span>{t('admin.customFields.showAll')}</span>
          </label>
        </div>
      </div>

      {/* Grid of Inputs */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {visibleFields.map((field) => {
          const fieldKey = field.key;
          const fv = (customFieldValues as CustomFieldValues)?.[fieldKey];
          const isRequired = !!field.required;
          const nameStr = getLocalized(field.name, language) || field.key;
          const unitStr = getLocalized(field.unit, language);
          const labelText = unitStr ? `${nameStr} (${unitStr})` : nameStr;
          const description =
            getLocalized(field.description, language) || getLocalized(field.helpText, language) || '';
          const placeholder = getLocalized(field.placeholder, language) || '';
          const isWideField =
            field.fieldType === 'textarea' ||
            field.fieldType === 'multi_select' ||
            field.fieldType === 'radio' ||
            field.fieldType === 'image';

          const change = (newVal: FieldValue) => {
            const base: CustomFieldValues =
              customFieldValues && typeof customFieldValues === 'object' && !Array.isArray(customFieldValues)
                ? { ...(customFieldValues as CustomFieldValues) }
                : {};
            base[fieldKey] = newVal;
            setValue(base);
          };

          const inputCls = 'payload-field__input';

          const renderInput = () => {
            switch (field.fieldType) {
              case 'textarea':
                return (
                  <textarea
                    id={`cf-${fieldKey}`}
                    name={fieldKey}
                    rows={4}
                    className={inputCls}
                    style={{ width: '100%', resize: 'vertical' }}
                    placeholder={placeholder}
                    value={typeof fv === 'string' ? fv : ''}
                    onChange={(e) => change(e.target.value)}
                    disabled={readOnly}
                    required={isRequired}
                  />
                );

              case 'number':
              case 'decimal':
              case 'measurement':
                return (
                  <input
                    type="number"
                    id={`cf-${fieldKey}`}
                    name={fieldKey}
                    className={inputCls}
                    style={{ width: '100%' }}
                    step={field.fieldType === 'decimal' ? 'any' : '1'}
                    placeholder={placeholder}
                    value={fv !== undefined && fv !== null && fv !== '' ? String(fv) : ''}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => {
                      const v = e.target.value;
                      if (v === '') { change(''); } else {
                        const n = parseFloat(v);
                        change(isNaN(n) ? v : n);
                      }
                    }}
                    disabled={readOnly}
                    required={isRequired}
                  />
                );

              case 'select': {
                const opts = (field.options ?? []).map((opt: any) => ({
                  label: getLocalized(opt.label, language) || opt.value,
                  value: opt.value,
                }));
                return (
                  <select
                    id={`cf-${fieldKey}`}
                    name={fieldKey}
                    className={inputCls}
                    style={{ width: '100%' }}
                    value={typeof fv === 'string' ? fv : ''}
                    onChange={(e: ChangeEvent<HTMLSelectElement>) => change(e.target.value)}
                    disabled={readOnly}
                    required={isRequired}
                  >
                    <option value="">{t('admin.customFields.selectPlaceholder')}</option>
                    {opts.map((opt) => (
                      <option key={opt.value} value={opt.value}>{opt.label}</option>
                    ))}
                  </select>
                );
              }

              case 'multi_select': {
                const currentArr = Array.isArray(fv) ? (fv as string[]) : [];
                return (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {(field.options ?? []).map((opt: any) => {
                      const isChecked = currentArr.includes(opt.value);
                      return (
                        <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: readOnly ? 'default' : 'pointer', fontSize: '13px' }}>
                          <input
                            type="checkbox"
                            checked={isChecked}
                            disabled={readOnly}
                            onChange={(e: ChangeEvent<HTMLInputElement>) => {
                              const next = e.target.checked
                                ? [...currentArr, opt.value]
                                : currentArr.filter((v) => v !== opt.value);
                              change(next);
                            }}
                          />
                          {getLocalized(opt.label, language) || opt.value}
                        </label>
                      );
                    })}
                  </div>
                );
              }

              case 'radio':
                return (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                    {(field.options ?? []).map((opt: any) => (
                      <label key={opt.value} style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: readOnly ? 'default' : 'pointer', fontSize: '13px' }}>
                        <input
                          type="radio"
                          name={`cf-${fieldKey}`}
                          value={opt.value}
                          checked={fv === opt.value}
                          disabled={readOnly}
                          onChange={() => change(opt.value)}
                        />
                        {getLocalized(opt.label, language) || opt.value}
                      </label>
                    ))}
                  </div>
                );

              case 'boolean':
              case 'checkbox': {
                const checked = fv === true || fv === 'true' || fv === 1;
                return (
                  <label style={{ display: 'flex', alignItems: 'center', gap: '10px', cursor: readOnly ? 'default' : 'pointer', fontSize: '14px' }}>
                    <input
                      type="checkbox"
                      id={`cf-${fieldKey}`}
                      checked={checked}
                      disabled={readOnly}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => change(e.target.checked)}
                      style={{ width: '16px', height: '16px' }}
                    />
                    <span>{checked ? t('admin.customFields.yes') : t('admin.customFields.no')}</span>
                  </label>
                );
              }

              // `customFieldValues` is a plain JSON blob, so an image or file
              // definition stores a URL, not an upload relation.
              case 'image':
              case 'file': {
                const url = typeof fv === 'string' ? fv : '';
                return (
                  <div style={{ width: '100%' }}>
                    <input
                      type="url"
                      id={`cf-${fieldKey}`}
                      name={fieldKey}
                      className={inputCls}
                      style={{ width: '100%' }}
                      placeholder={placeholder || t('admin.customFields.fileUrlPlaceholder')}
                      value={url}
                      onChange={(e: ChangeEvent<HTMLInputElement>) => change(e.target.value)}
                      disabled={readOnly}
                      required={isRequired}
                    />
                    {url && field.fieldType === 'image' && (
                      // A plain <img>: the URL is free text typed by the editor, so
                      // next/image has nothing it can size or optimise.
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={url}
                        alt={nameStr}
                        style={{ marginTop: '8px', maxHeight: '160px', maxWidth: '100%', borderRadius: '6px' }}
                      />
                    )}
                    {url && field.fieldType === 'file' && (
                      <a
                        href={url}
                        target="_blank"
                        rel="noreferrer"
                        style={{ display: 'inline-block', marginTop: '6px', fontSize: '13px' }}
                      >
                        {t('admin.customFields.openFile')}
                      </a>
                    )}
                  </div>
                );
              }

              case 'date':
              case 'time':
              case 'datetime':
                return (
                  <input
                    type={field.fieldType === 'datetime' ? 'datetime-local' : field.fieldType}
                    id={`cf-${fieldKey}`}
                    name={fieldKey}
                    className={inputCls}
                    style={{ width: '100%' }}
                    value={typeof fv === 'string' ? fv : ''}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => change(e.target.value)}
                    disabled={readOnly}
                    required={isRequired}
                  />
                );

              case 'text':
              case 'email':
              case 'phone':
              case 'url':
              default:
                return (
                  <input
                    type={
                      field.fieldType === 'email' ? 'email'
                        : field.fieldType === 'url' ? 'url'
                        : field.fieldType === 'phone' ? 'tel'
                        : 'text'
                    }
                    id={`cf-${fieldKey}`}
                    name={fieldKey}
                    className={inputCls}
                    style={{ width: '100%' }}
                    placeholder={placeholder}
                    value={typeof fv === 'string' ? fv : ''}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => change(e.target.value)}
                    disabled={readOnly}
                    required={isRequired}
                  />
                );
            }
          };

          const assignedTypes = (field.propertyTypes ?? [])
            .map((pt: any) => (typeof pt === 'object' && pt ? pt.name || pt.slug : String(pt)))
            .filter(Boolean)
            .join(', ');

          return (
            <div
              key={field.key}
              className={`border border-base-300 rounded-box p-4 bg-base-100/60 shadow-xs ${isWideField ? 'md:col-span-2' : 'md:col-span-1'}`}
            >
              {/* Header row */}
              <div className="flex items-center justify-between gap-2 mb-2 pb-1 border-b border-base-200/60">
                <label htmlFor={`cf-${fieldKey}`} className="text-sm font-semibold text-base-content flex items-center gap-1">
                  {labelText}
                  {isRequired && <span className="text-error">*</span>}
                </label>
                <div className="flex items-center gap-1">
                  {assignedTypes && (
                    <span className="badge badge-xs badge-neutral">{assignedTypes}</span>
                  )}
                  <span className="text-xs font-mono text-base-content/50">{field.key}</span>
                </div>
              </div>
              {description && <p className="text-xs text-base-content/60 mb-2">{description}</p>}
              {renderInput()}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PropertyCustomFieldsEditor;
