import { describe, it, expect } from 'vitest';
import { emptyValue, concrete } from '../src/features/recruiter/company/schema-fields';
import { editorSections } from '../src/features/recruiter/company/editor-sections';
import { editorValidation } from '../src/features/recruiter/company/editor-validation';
describe('Company editor input defaults', () => {
  it('validates nested required fields, optional numbers and bounded arrays before saving', () => {
    const validator = editorValidation({
      type: 'object',
      required: ['products'],
      properties: {
        year: { type: 'integer', minimum: 1600 },
        products: {
          type: 'array',
          maxItems: 1,
          items: {
            type: 'object',
            required: ['name'],
            properties: {
              name: { type: 'string', minLength: 2 },
              website: { anyOf: [{ const: '' }, { type: 'string', format: 'uri' }] },
            },
          },
        },
      },
    });
    expect(validator.safeParse({ products: [{ name: 'Product', website: '' }] }).success).toBe(
      true,
    );
    expect(validator.safeParse({ year: 0, products: [] }).success).toBe(false);
    expect(validator.safeParse({ products: [{ name: 'A' }] }).success).toBe(false);
    expect(
      validator.safeParse({ products: [{ name: 'Product', website: 'javascript:alert(1)' }] })
        .success,
    ).toBe(false);
  });
  it('leaves optional numeric facts unspecified rather than inventing founding years or headcounts', () => {
    expect(emptyValue({ type: 'integer', minimum: 1600 }, 'foundedYear')).toBeUndefined();
    expect(emptyValue({ type: 'integer', minimum: 0 }, 'employeeCount')).toBeUndefined();
  });
  it('creates independent array identities and leaves optional product images absent', () => {
    const schema = {
      type: 'object',
      properties: {
        id: { type: 'string' },
        name: { type: 'string' },
        imageId: { anyOf: [{ type: 'string' }, { type: 'null' }] },
        public: { type: 'boolean' },
      },
    };
    const a = emptyValue(schema) as Record<string, unknown>;
    const b = emptyValue(schema) as Record<string, unknown>;
    expect(a.id).not.toBe(b.id);
    expect(a.imageId).toBeNull();
    expect(a.public).toBe(false);
  });
  it('chooses the editable URL schema from an empty-string union', () => {
    expect(
      concrete({
        anyOf: [
          { type: 'string', const: '' },
          { type: 'string', format: 'uri' },
        ],
      }),
    ).toMatchObject({ format: 'uri' });
  });
  it('exposes each requested editor section without overlapping persisted field ownership', () => {
    expect(editorSections).toHaveLength(13);
    const fields = editorSections.flatMap((s) => [
      ...s.company.map((k) => `company.${k}`),
      ...s.details.map((k) => `details.${k}`),
    ]);
    expect(new Set(fields).size).toBe(fields.length);
    expect(fields).toContain('details.publicSections');
    expect(fields).toContain('details.recruitmentProcess');
    expect(fields).toContain('details.technologyIds');
  });
});
