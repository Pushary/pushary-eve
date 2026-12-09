import { defineExtension } from "eve/extension";
import { z } from "zod";

const fallbackAfterSeconds = z.number().int().min(60).max(86_400).optional();
const fallbackTeam = z.union([
  z.object({ targetKind: z.literal("role"), targetRole: z.enum(["owner", "admin", "member"]) }).strict(),
  z.object({ targetKind: z.literal("member"), targetUserId: z.string().min(1) }).strict(),
]);

export default defineExtension({
  config: z.object({
    /** Your Pushary API key. Falls back to `process.env.PUSHARY_API_KEY`. */
    apiKey: z.string().optional(),
    /** The enrolled end-user who answers. Defaults to the session principal. */
    externalId: z.string().optional(),
    /** Shown on the approval so the human knows which agent is asking. */
    agentName: z.string().optional(),
    /** How long each ask blocks before returning. Serverless-safe by default. */
    timeoutMs: z.number().int().positive().optional(),
    /** Override the API base URL (tests / self-host). */
    baseUrl: z.string().url().optional(),
    /** Also ask this backup person if the end user has not answered: one end user, or a team role or member. */
    fallback: z
      .union([
        z.object({ externalId: z.string().min(1), afterSeconds: fallbackAfterSeconds }).strict(),
        z.object({ team: fallbackTeam, afterSeconds: fallbackAfterSeconds }).strict(),
      ])
      .optional(),
  }),
});
