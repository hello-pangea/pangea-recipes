import { z } from 'zod';
import { recipeBookRequestSchema } from '../../recipe-book-requests/contracts/recipe-book-request.ts';

export const recipeBookRoleSchema = z.enum(['owner', 'editor', 'viewer']);

export type RecipeBookRole = z.infer<typeof recipeBookRoleSchema>;

export const recipeBookSchema = z
  .object({
    id: z.uuidv4(),
    createdAt: z.coerce.date(),
    name: z.string(),
    description: z.string().nullable(),
    access: z.enum(['public', 'private']),
    recipeIds: z.array(z.uuidv4()),
    members: z.array(
      z.object({
        userId: z.uuidv4(),
        name: z.string(),
        role: recipeBookRoleSchema,
      }),
    ),
    /** Pending invites; only editors and owners see them. */
    invites: z.array(
      z.object({
        inviteeEmail: z.email(),
        role: recipeBookRoleSchema,
      }),
    ),
    /** Open join requests; only editors and owners see them. */
    requests: z.array(recipeBookRequestSchema),
  })
  .meta({
    id: 'RecipeBook',
  });

export type RecipeBook = z.infer<typeof recipeBookSchema>;
