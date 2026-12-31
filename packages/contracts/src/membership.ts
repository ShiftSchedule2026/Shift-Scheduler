import { z } from 'zod';
import { idSchema, listResponseSchema } from './common.js';
import { accessRoleSchema } from './company.js';

/**
 * Body of `GET /v1/me/memberships`: the companies the signed-in person can open, which are their
 * active memberships. Empty for someone no employer has added yet. All of them come in one answer,
 * so `nextCursor` is always null. The call needs no `X-Company-Id`.
 */
export const myMembershipsResponseSchema = listResponseSchema(
  z.object({
    /** What later calls send as `X-Company-Id`. */
    companyId: idSchema,
    companyName: z.string(),
    /** For display only, such as `K7QX3M`. */
    companyCode: z.string(),
    accessRole: accessRoleSchema,
    /** The person's own name, as this company knows them. */
    givenName: z.string(),
    familyName: z.string(),
  }),
);
export type MyMembershipsResponse = z.infer<typeof myMembershipsResponseSchema>;
