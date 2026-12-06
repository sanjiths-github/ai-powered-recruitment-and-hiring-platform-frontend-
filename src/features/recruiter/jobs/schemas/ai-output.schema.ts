import { z } from 'zod';
const skill = z.object({ skillId: z.string().uuid(), name: z.string(), evidence: z.string() });
export const aiJobOutputSchema = z
  .object({
    jobTitle: z.string().max(200).optional(),
    description: z.string().max(15000).optional(),
    text: z.string().max(10000).optional(),
    skills: z.array(skill).optional(),
    requiredSkills: z.array(skill).optional(),
    preferredSkills: z.array(skill).optional(),
    questions: z.array(z.string().min(5).max(500)).max(10).optional(),
    suggestions: z
      .array(
        z.union([
          z.string(),
          z.object({ skillId: z.string().uuid().nullable(), name: z.string(), reason: z.string() }),
        ]),
      )
      .optional(),
    suggestedSkills: z.array(z.string()).optional(),
    missingFields: z.array(z.string()).optional(),
    reviewRequired: z.literal(true),
  })
  .passthrough();
