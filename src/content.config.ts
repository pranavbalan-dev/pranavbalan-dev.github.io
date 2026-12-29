import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z
    .strictObject({
      title: z.string(),
      summary: z.string(),
      status: z.string(),
      // Lower comes first.
      order: z.number().default(100),
      featured: z.boolean().default(false),
      // Required on purpose: forgetting it must not publish a repo link.
      private: z.boolean(),
      repo: z.url().optional(),
      // Set this to point the card somewhere else instead of creating a page.
      link: z.string().startsWith('/').optional(),
    })
    .refine((p) => !(p.private && p.repo), {
      message: 'A private project cannot have a repo link.',
      path: ['repo'],
    }),
});

export const collections = { projects };
