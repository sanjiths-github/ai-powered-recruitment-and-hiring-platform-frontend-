// Validate the backend-published input contract before submitting a section.
import { z } from 'zod';
import type { Schema } from './company-api';
export function editorValidation(s: Schema): z.ZodType {
  if (s.anyOf?.length) {
    const variants = s.anyOf.map(editorValidation);
    return z.union(variants as [z.ZodType, z.ZodType, ...z.ZodType[]]);
  }
  if (s.const !== undefined) return z.literal(s.const as string);
  if (s.enum?.length) return z.enum(s.enum as [string, ...string[]]);
  if (s.type === 'null') return z.null();
  if (s.type === 'object')
    return z
      .object(
        Object.fromEntries(
          Object.entries(s.properties ?? {}).map(([key, value]) => [
            key,
            (s.required ?? []).includes(key)
              ? editorValidation(value)
              : editorValidation(value).optional(),
          ]),
        ),
      )
      .strict();
  if (s.type === 'array') {
    let result = z.array(editorValidation(s.items ?? {}));
    if (s.maxItems !== undefined) result = result.max(s.maxItems);
    return result;
  }
  if (s.type === 'boolean') return z.boolean();
  if (s.type === 'number' || s.type === 'integer') {
    let result = z.number();
    if (s.type === 'integer') result = result.int();
    if (s.minimum !== undefined) result = result.min(s.minimum);
    if (s.maximum !== undefined) result = result.max(s.maximum);
    return result;
  }
  let result = z.string();
  if (s.minLength !== undefined) result = result.min(s.minLength);
  if (s.maxLength !== undefined) result = result.max(s.maxLength);
  if (s.format === 'email') result = result.email();
  if (s.format === 'uuid') result = result.uuid();
  if (s.format === 'uri')
    result = result
      .url()
      .refine((value) => /^https?:\/\//i.test(value), 'Use an HTTP or HTTPS URL.') as z.ZodString;
  return result;
}
