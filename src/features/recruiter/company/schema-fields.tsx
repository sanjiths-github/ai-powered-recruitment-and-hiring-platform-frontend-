'use client';
import { randomId } from '@/lib/random-id';

// The backend publishes its bounded input contract; every field still validates on save.
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useFormContext, Controller } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { data } from '@/services/api/client';
import type { Skill } from '@/types/api';
import type { Schema } from './company-api';
import { fieldLabel } from './editor-sections';
export function concrete(schema: Schema): Schema {
  return (
    schema.anyOf?.find((s) => s.type !== 'null' && s.const !== '' && s.type !== 'string') ??
    schema.anyOf?.find((s) => s.type === 'string' && s.const === undefined) ??
    schema
  );
}
export function emptyValue(raw: Schema, key = ''): unknown {
  if (key === 'imageId') return null;
  const s = concrete(raw);
  if (key === 'id') return randomId();
  if (s.enum) return s.enum[0];
  if (s.type === 'object')
    return Object.fromEntries(
      Object.entries(s.properties ?? {}).map(([k, v]) => [k, emptyValue(v, k)]),
    );
  if (s.type === 'array') return [];
  if (s.type === 'boolean') return false;
  if (s.type === 'number' || s.type === 'integer') return undefined;
  if (key === 'timezone') return Intl.DateTimeFormat().resolvedOptions().timeZone;
  return '';
}
function SkillsPicker({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const [search, setSearch] = useState('');
  const q = useQuery({
    queryKey: ['skills', 'company', search],
    queryFn: ({ signal }) =>
      data<Skill[]>(`/skills?q=${encodeURIComponent(search)}&limit=50`, { signal }),
  });
  const selected = useQuery({
    queryKey: ['skills', 'selected', value],
    queryFn: ({ signal }) => data<Skill[]>(`/skills?ids=${value.join(',')}&limit=100`, { signal }),
    enabled: value.length > 0,
  });
  const names = new Map([...(q.data ?? []), ...(selected.data ?? [])].map((s) => [s.id, s.name]));
  return (
    <div>
      <input
        placeholder="Search technologies…"
        aria-label="Search technologies"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <div className="company-selected-skills">
        {value.map((id) => (
          <button type="button" key={id} onClick={() => onChange(value.filter((v) => v !== id))}>
            {names.get(id) ?? 'Selected technology'} ×
          </button>
        ))}
      </div>
      <div className="company-skill-results">
        {q.data
          ?.filter((s) => !value.includes(s.id))
          .map((s) => (
            <button key={s.id} type="button" onClick={() => onChange([...value, s.id])}>
              + {s.name}
            </button>
          ))}
      </div>
      {q.error && (
        <p role="alert" className="field-error">
          {q.error.message}
        </p>
      )}
    </div>
  );
}
function StringList({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string[];
  onChange: (v: string[]) => void;
}) {
  const [text, setText] = useState(value.join('\n'));
  return (
    <textarea
      id={id}
      rows={3}
      value={text}
      placeholder="One item per line"
      onChange={(e) => {
        setText(e.target.value);
        onChange(
          e.target.value
            .split('\n')
            .map((v) => v.trim())
            .filter(Boolean),
        );
      }}
    />
  );
}
export function SchemaField({
  name,
  schema,
  label,
  benefits,
  gallery,
}: {
  name: string;
  schema: Schema;
  label?: string;
  benefits: { id: string; name: string; category: string }[];
  gallery: { id: string; caption: string }[];
}) {
  const { control } = useFormContext();
  const key = name.split('.').at(-1)!;
  const s = concrete(schema);
  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => {
        const id = `field-${name}`;
        const value = field.value ?? emptyValue(schema, key);
        let content: React.ReactNode;
        if (key === 'id') return <input type="hidden" {...field} value={String(value)} />;
        if (s.type === 'object')
          content = (
            <fieldset className="company-nested">
              <legend>{label ?? fieldLabel(key)}</legend>
              {Object.entries(s.properties ?? {}).map(([k, v]) => (
                <SchemaField
                  key={k}
                  name={`${name}.${k}`}
                  schema={v}
                  benefits={benefits}
                  gallery={gallery}
                />
              ))}
            </fieldset>
          );
        else if (key === 'technologyIds')
          content = <SkillsPicker value={value as string[]} onChange={field.onChange} />;
        else if (key === 'ids')
          content = (
            <div className="company-benefit-options">
              {[...new Set(benefits.map((b) => b.category))].map((category) => (
                <fieldset key={category}>
                  <legend>{category}</legend>
                  {benefits
                    .filter((b) => b.category === category)
                    .map((b) => (
                      <label key={b.id}>
                        <input
                          type="checkbox"
                          checked={(value as string[]).includes(b.id)}
                          onChange={(e) =>
                            field.onChange(
                              e.target.checked
                                ? [...(value as string[]), b.id]
                                : (value as string[]).filter((id) => id !== b.id),
                            )
                          }
                        />
                        {b.name}
                      </label>
                    ))}
                </fieldset>
              ))}
            </div>
          );
        else if (s.type === 'array') {
          const rows = Array.isArray(value) ? value : [];
          const item = concrete(s.items ?? {});
          if (item.type === 'object')
            content = (
              <div className="company-array">
                {rows.map((row, i) => (
                  <fieldset
                    className="company-array-row"
                    key={typeof row === 'object' && row && 'id' in row ? String(row.id) : i}
                  >
                    <legend>
                      {fieldLabel(key)} {i + 1}
                    </legend>
                    {Object.entries(item.properties ?? {}).map(([k, v]) => (
                      <SchemaField
                        key={k}
                        name={`${name}.${i}.${k}`}
                        schema={v}
                        benefits={benefits}
                        gallery={gallery}
                      />
                    ))}
                    <div className="company-form-actions">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={i === 0}
                        onClick={() => {
                          const next = [...rows];
                          [next[i - 1], next[i]] = [next[i], next[i - 1]];
                          field.onChange(next);
                        }}
                      >
                        Move up
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={i === rows.length - 1}
                        onClick={() => {
                          const next = [...rows];
                          [next[i + 1], next[i]] = [next[i], next[i + 1]];
                          field.onChange(next);
                        }}
                      >
                        Move down
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="ghost"
                        onClick={() => field.onChange(rows.filter((_, n) => n !== i))}
                      >
                        Remove
                      </Button>
                    </div>
                  </fieldset>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  disabled={rows.length >= (s.maxItems ?? 30)}
                  onClick={() => field.onChange([...rows, emptyValue(item)])}
                >
                  + Add{' '}
                  {key === 'productsServices'
                    ? 'product / service'
                    : key === 'locations'
                      ? 'location'
                      : key === 'stages'
                        ? 'stage'
                        : 'entry'}
                </Button>
              </div>
            );
          else if (item.enum)
            content = (
              <div className="company-checkbox-group">
                {item.enum.map((option) => (
                  <label key={option}>
                    <input
                      type="checkbox"
                      checked={rows.includes(option)}
                      onChange={(e) =>
                        field.onChange(
                          e.target.checked ? [...rows, option] : rows.filter((v) => v !== option),
                        )
                      }
                    />
                    {fieldLabel(option.toLowerCase())}
                  </label>
                ))}
              </div>
            );
          else content = <StringList id={id} value={rows as string[]} onChange={field.onChange} />;
        } else if (s.type === 'boolean')
          content = (
            <label className="company-checkbox">
              <input
                id={id}
                type="checkbox"
                checked={Boolean(value)}
                onChange={(e) => field.onChange(e.target.checked)}
              />
              {label ?? fieldLabel(key)}
            </label>
          );
        else if (key === 'imageId')
          content = (
            <select
              id={id}
              value={String(value ?? '')}
              onChange={(e) => field.onChange(e.target.value || null)}
            >
              <option value="">No image</option>
              {gallery.map((a) => (
                <option value={a.id} key={a.id}>
                  {a.caption || 'Gallery image'}
                </option>
              ))}
            </select>
          );
        else if (s.enum)
          content = (
            <select id={id} value={String(value)} onChange={field.onChange}>
              {s.enum.map((v) => (
                <option key={v} value={v}>
                  {v ? fieldLabel(v.toLowerCase()) : 'Not specified'}
                </option>
              ))}
            </select>
          );
        else if (s.type === 'number' || s.type === 'integer')
          content = (
            <input
              id={id}
              type="number"
              min={s.minimum}
              max={s.maximum}
              step={s.type === 'integer' ? 1 : 'any'}
              value={(value ?? '') as number | string}
              onChange={(e) =>
                field.onChange(e.target.value === '' ? undefined : Number(e.target.value))
              }
            />
          );
        else if (
          (s.maxLength ?? 0) > 500 ||
          ['description', 'values', 'mission', 'vision'].includes(key)
        )
          content = (
            <textarea
              id={id}
              rows={key === 'description' ? 7 : 3}
              maxLength={s.maxLength}
              value={String(value)}
              onChange={field.onChange}
            />
          );
        else
          content = (
            <input
              id={id}
              type={s.format === 'email' ? 'email' : s.format === 'uri' ? 'url' : 'text'}
              maxLength={s.maxLength}
              minLength={s.minLength}
              value={String(value)}
              onChange={field.onChange}
            />
          );
        return (
          <div className={`company-field ${s.type === 'object' ? 'company-field-wide' : ''}`}>
            {s.type !== 'object' && s.type !== 'boolean' && (
              <label htmlFor={id}>{label ?? fieldLabel(key)}</label>
            )}
            {content}
            {fieldState.error && (
              <p className="field-error" role="alert">
                {fieldState.error.message}
              </p>
            )}
          </div>
        );
      }}
    />
  );
}
