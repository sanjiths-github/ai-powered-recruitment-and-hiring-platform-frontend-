import { z } from 'zod';
// 1. Deterministic publication rules supplement the server-published field contract.
export const jobPublicationSchema = z
  .object({
    title: z.string().trim().min(3).max(180),
    categoryId: z.string().uuid(),
    description: z.string().trim().min(30).max(30000),
    requiredSkills: z.array(z.string().uuid()).min(1).max(50),
    preferredSkills: z.array(z.string().uuid()).max(50),
    deadline: z
      .string()
      .refine(
        (value) => Number.isFinite(Date.parse(value)) && Date.parse(value) > Date.now(),
        'Choose a future application deadline.',
      ),
    worldwide: z.boolean(),
    eligibleCountries: z.array(z.string().length(2)),
    salaryMin: z.number().nonnegative().nullable(),
    salaryMax: z.number().nonnegative().nullable(),
    currency: z.string().nullable(),
    salaryPeriod: z.string().nullable(),
    minimumExperience: z.number().min(0),
    workMode: z.string(),
    details: z.record(z.string(), z.unknown()),
  })
  .passthrough()
  .superRefine((v, ctx) => {
    if (v.salaryMin !== null && v.salaryMax !== null && v.salaryMax < v.salaryMin)
      ctx.addIssue({
        code: 'custom',
        path: ['salaryMax'],
        message: 'Maximum salary must be at least the minimum.',
      });
    if ((v.salaryMin !== null || v.salaryMax !== null) && (!v.currency || !v.salaryPeriod))
      ctx.addIssue({
        code: 'custom',
        path: ['currency'],
        message: 'Salary requires a currency and payment period.',
      });
    if (!v.worldwide && !v.eligibleCountries.length)
      ctx.addIssue({
        code: 'custom',
        path: ['eligibleCountries'],
        message: 'Choose eligible countries or explicitly enable worldwide hiring.',
      });
    if (v.requiredSkills.some((id) => v.preferredSkills.includes(id)))
      ctx.addIssue({
        code: 'custom',
        path: ['preferredSkills'],
        message: 'Required and preferred skills must be distinct.',
      });
    if (
      v.details.maximumExperience != null &&
      Number(v.details.maximumExperience) < v.minimumExperience
    )
      ctx.addIssue({
        code: 'custom',
        path: ['details', 'maximumExperience'],
        message: 'Maximum experience must be at least minimum experience.',
      });
    if (v.workMode !== 'REMOTE' && !v.details.officeId)
      ctx.addIssue({
        code: 'custom',
        path: ['details', 'officeId'],
        message: 'Choose a company office for hybrid or on-site work.',
      });
  });
