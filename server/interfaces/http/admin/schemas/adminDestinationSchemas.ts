import { z } from 'zod';

export const AdminDestinationParamsSchema = z
  .object({
    slug: z
      .string()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(60),
  })
  .strict();

export const AdminDestinationPhotoBodySchema = z
  .object({ imageUrl: z.string().url().max(2048) })
  .strict();
