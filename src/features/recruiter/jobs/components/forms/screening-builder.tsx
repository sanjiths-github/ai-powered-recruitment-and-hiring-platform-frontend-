'use client';
import { randomId } from '@/lib/random-id';

import { useFieldArray, useFormContext } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import type { JobFormValues } from '../../types/jobs.types';
import { label } from '../../utils/job-utils';
export function ScreeningBuilder() {
  const form = useFormContext<JobFormValues>();
  const rows = useFieldArray({
    control: form.control,
    name: 'screeningQuestions',
    keyName: 'formKey',
  });
  return (
    <section className="job-screening-builder">
      <h3>Screening questions</h3>
      <p>
        Applicants answer these in RemoteSaaS. Questions do not automatically reject applicants.
      </p>
      {rows.fields.map((question, i) => (
        <fieldset className="company-array-row" key={question.formKey}>
          <legend>Question {i + 1}</legend>
          <label className="company-field">
            Question text
            <textarea
              rows={2}
              maxLength={1000}
              {...form.register(`screeningQuestions.${i}.text`)}
            />
          </label>
          <label className="company-field">
            Answer type
            <select {...form.register(`screeningQuestions.${i}.type`)}>
              {[
                'SHORT_TEXT',
                'LONG_TEXT',
                'YES_NO',
                'NUMBER',
                'SINGLE_CHOICE',
                'MULTIPLE_CHOICE',
              ].map((value) => (
                <option key={value}>{value}</option>
              ))}
            </select>
          </label>
          <label className="company-checkbox">
            <input type="checkbox" {...form.register(`screeningQuestions.${i}.required`)} />
            Required answer
          </label>
          <label className="company-field">
            Choices (one per line, for single or multiple choice)
            <textarea
              rows={3}
              defaultValue={question.options.join('\n')}
              onBlur={(e) =>
                form.setValue(
                  `screeningQuestions.${i}.options`,
                  e.target.value
                    .split('\n')
                    .map((s) => s.trim())
                    .filter(Boolean),
                  { shouldDirty: true },
                )
              }
            />
          </label>
          <div className="company-form-actions">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={i === 0}
              onClick={() => rows.move(i, i - 1)}
            >
              Move up
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={i === rows.fields.length - 1}
              onClick={() => rows.move(i, i + 1)}
            >
              Move down
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={() => rows.remove(i)}>
              Remove question
            </Button>
          </div>
        </fieldset>
      ))}
      <Button
        type="button"
        variant="outline"
        disabled={rows.fields.length >= 30}
        onClick={() =>
          rows.append({
            id: randomId(),
            text: '',
            type: 'SHORT_TEXT',
            required: false,
            options: [],
          })
        }
      >
        + Add Question
      </Button>
      <p className="field-hint">
        Supported answers:{' '}
        {['SHORT_TEXT', 'LONG_TEXT', 'YES_NO', 'NUMBER', 'SINGLE_CHOICE', 'MULTIPLE_CHOICE']
          .map(label)
          .join(', ')}
        .
      </p>
    </section>
  );
}
