'use client';
import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { data } from '@/services/api/client';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { CompanyDialog } from '../../../company/company-shared';
import type { SkillTag } from '../../types/jobs.types';
interface Skill {
  id: string;
  name: string;
  category?: string;
}
export function JobSkillChips({ skills }: { skills: SkillTag[] }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <div className="job-skill-chips">
        {skills.slice(0, 3).map((s) => (
          <span key={s.skillId}>{s.skill.name}</span>
        ))}
        {skills.length > 3 && (
          <button
            type="button"
            aria-label={`Show all ${skills.length} skills`}
            onClick={() => setOpen(true)}
          >
            +{skills.length - 3}
          </button>
        )}
        {!skills.length && <small>No skills selected</small>}
      </div>
      <CompanyDialog
        open={open}
        onOpenChange={setOpen}
        title="Job skills"
        description="Required and preferred skills are kept separate."
      >
        {['REQUIRED', 'PREFERRED'].map((requirement) => (
          <section key={requirement}>
            <h3>{requirement === 'REQUIRED' ? 'Required' : 'Preferred'}</h3>
            <div className="job-skill-chips">
              {skills
                .filter((s) => s.requirement === requirement)
                .map((s) => (
                  <span key={s.skillId}>{s.skill.name}</span>
                ))}
            </div>
          </section>
        ))}
      </CompanyDialog>
    </>
  );
}
export function JobSkillSelector({
  label,
  value,
  onChange,
  excluded = [],
  suggestions = [],
}: {
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  excluded?: string[];
  suggestions?: string[];
}) {
  const [text, setText] = useState('');
  const q = useDebouncedValue(text, 300);
  const results = useQuery({
    queryKey: ['skills', 'job', q],
    queryFn: ({ signal }) =>
      data<Skill[]>(`/skills?q=${encodeURIComponent(q)}&limit=30`, { signal }),
  });
  const known = useQuery({
    queryKey: ['skills', 'job-selected', [...value, ...suggestions].sort().join(',')],
    queryFn: ({ signal }) =>
      data<Skill[]>(`/skills?ids=${[...new Set([...value, ...suggestions])].join(',')}&limit=100`, {
        signal,
      }),
    enabled: value.length + suggestions.length > 0,
  });
  const names = new Map(
    [...(known.data ?? []), ...(results.data ?? [])].map((skill) => [skill.id, skill.name]),
  );
  return (
    <div className="job-skill-selector">
      <label>
        {label}
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Search skills or aliases…"
        />
      </label>
      <div className="job-selected-skills">
        {value.map((id) => (
          <button type="button" key={id} onClick={() => onChange(value.filter((v) => v !== id))}>
            {names.get(id) ?? 'Selected skill'} ×
          </button>
        ))}
      </div>
      {suggestions.filter((id) => !value.includes(id) && !excluded.includes(id)).length > 0 && (
        <div>
          <small>Company technology suggestions · choose only those relevant to this job</small>
          <div className="job-skill-chips">
            {suggestions
              .filter((id) => !value.includes(id) && !excluded.includes(id))
              .map((id) => (
                <button type="button" key={id} onClick={() => onChange([...value, id])}>
                  + {names.get(id) ?? 'Company technology'}
                </button>
              ))}
          </div>
        </div>
      )}
      <div className="job-skill-options">
        {[...new Set(results.data?.map((s) => s.category ?? 'Skills'))].map((category) => (
          <section key={category}>
            <h4>{category}</h4>
            {results.data
              ?.filter(
                (s) =>
                  (s.category ?? 'Skills') === category &&
                  !value.includes(s.id) &&
                  !excluded.includes(s.id),
              )
              .map((s) => (
                <button key={s.id} type="button" onClick={() => onChange([...value, s.id])}>
                  + {s.name}
                </button>
              ))}
          </section>
        ))}
      </div>
      {results.isPending && <p>Loading skills…</p>}
      {results.error && (
        <p role="alert" className="field-error">
          {results.error.message}
        </p>
      )}
    </div>
  );
}
