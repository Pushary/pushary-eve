# @pushary/eve

Phone approvals for [Eve](https://eve.dev) agents. Your agent asks, your user taps Approve or Deny.

[Full walkthrough: Human-in-the-loop for Eve](https://pushary.com/human-in-the-loop-eve?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme)

[![CI](https://github.com/Pushary/pushary-eve/actions/workflows/ci.yml/badge.svg)](https://github.com/Pushary/pushary-eve/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@pushary/eve)](https://www.npmjs.com/package/@pushary/eve)
[![license](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)

## What you need

- A Pushary Partner plan, from $99 a month. [Start the trial](https://pushary.com/sign-up?from=agent&plan=partner&utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=partner-start).
- An API key from [Partner onboarding](https://pushary.com/onboarding/partner?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=partner-start), set as `PUSHARY_API_KEY`.
- Your users install the free Pushary app ([iPhone](https://apps.apple.com/us/app/pushary/id6785677563), [Android](https://play.google.com/store/apps/details?id=com.pushary.app)). They never sign up or pay.
- No phone at hand? Test with a [sandbox key](https://pushary.com/docs/agents/embed-testing?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=guide#api-sandbox) in place of the live one. Any plan or trial can make one. A simulator answers right away, with yes or the first option, and nobody gets a notification. There is no customer to connect first, and `pusharyConnectPhone` is refused with this key. [The channel](#the-channel) needs a live key: its answers come by signed webhook, and a sandbox key can't read the signing secret.

## What your customer gets

1. They open your connect link once. It shows your product's name and logo and connects their phone.
2. When your Eve agent parks on an approval or a question, a push notification titled with your product name arrives, such as **Acme needs your approval**. With the channel, the turn waits without holding compute, for hours if needed.
3. They approve or decline, pick an option or type an answer. A decline, an expired question or no answer at all keeps the tool from running.

**Miss the push and Pushary calls them.** With a full-access key, turn on calls and confirm your brand name in your Pushary dashboard under **Calls**. A yes-or-no approval your customer leaves unanswered then rings their phone: "Hi Sam, this is Pushary calling for Acme." They answer out loud, and your code gets the answer as if they had tapped it. They opt in first: they turn calls on in the Pushary app and confirm their number on a free test call. A key bound to one customer never places a call. The call rings 2 minutes after the decision opens unless you set another delay. Outside the customer's calling hours (8 to 21 by default) it waits for the next window if the decision is still open then, and past their daily call limit it does not ring. With about 20 seconds of ringing and up to 3 minutes of talk, the decision must stay open, and your code must still take the answer, for at least 6 minutes after it opens. With the channel the turn is parked, so it waits that long. Partner Launch, Growth and Scale include 30, 300 and 1,000 call minutes a month, metered past that up to a monthly spend cap you set. Calls start once your Partner plan is paid. [How calls work](https://github.com/Pushary/pushary-server#ring-the-end-user-when-nobody-answers)

Pushary hosts the phone delivery, the decision record and the [audit log](https://pushary.com/docs/agents/audit-log?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme). Eve keeps the parked turn. Your app keeps its own sign-in, the session principal and the tools themselves.

## Quick start

```bash
npm i @pushary/eve
```

Eve discovers tools by file. Drop in two one-line files:

```ts
// agent/tools/ask-human.ts
import { pusharyAskHuman } from '@pushary/eve'
export default pusharyAskHuman()
```

```ts
// agent/tools/connect-phone.ts
import { pusharyConnectPhone } from '@pushary/eve'
export default pusharyConnectPhone()
```

That is it. The agent now has `ask-human` (approve, choose or type an answer on a phone, and wait for it) and `connect-phone` (returns the connect link).

Two calls is the whole integration: `pusharyConnectPhone()` returns a link the end-user opens once to connect their phone, and `pusharyAskHuman()` asks that person and waits for the answer. No answer means no.

Eve's own approval docs: [Multi-tenant approvals](https://eve.dev/docs/patterns/multi-tenant-approvals).

## Gating a tool the model cannot skip

`pusharyAskHuman()` is a tool the model chooses to call. That is right for "go ask
someone about this", and wrong for "this must not happen without a yes", because a
model that does not want to be interrupted can decline to call it.

For an enforced gate, use `pusharyApproval()` in Eve's own per-tool `approval:`
field. Eve evaluates it before `execute` runs, so there is no path around it:

```ts
// agent/tools/issue-refund.ts
import { defineTool } from 'eve/tools'
import { z } from 'zod'
import { pusharyApproval } from '@pushary/eve'

export default defineTool({
  description: 'Refund an order',
  inputSchema: z.object({ amount: z.number(), customer: z.string() }),
  approval: pusharyApproval(),
  execute: async ({ amount }) => refund(amount),
})
```

Eve names a tool by its file path, so there is no `name` field; this one registers
as `issue_refund`.

It sits alongside Eve's built-in `always()`, `never()` and `once()`, which decide
statically. This one asks a person and waits for the answer.

Fail-closed: a denial, an expiry, or nobody answering all come back denied and the
tool does not run. The decision is keyed on session, call and tool, so a replayed
turn resolves to the same decision instead of asking twice.

For a multi-tenant product, the person who answers is the signed-in user of the
session. That is the default, and you can spell it out:

```ts
approval: pusharyApproval({ externalId: (ctx) => ctx.session.auth.current?.principalId })
```

Never take the end-user from `ctx.toolInput`. The model writes the tool input, so a
prompt injection could send the approval to a different customer. If your id for the
user lives somewhere else, look it up on your server from the session.

`pusharyApproval<TInput>()` is generic over your tool's input, so `ctx.toolInput` is
typed inside a `question` builder.

## In a scheduled run

It is 2 AM and the agent needs a yes. A markdown schedule has no channel, so with Eve's own `always()` the approval opens, nobody can answer it, and the session ends as failed. `pusharyApproval()` asks on a phone instead. The run waits, the tool runs on a yes, and a no or no answer keeps it from running.

Name the person, because a scheduled run has no signed-in user. They must have connected their phone first, or every run is refused. And give them longer than the default 55 seconds:

```ts
approval: pusharyApproval({
  externalId: 'release-lead',
  timeoutMs: 180_000,
  expiresInSeconds: 180,
})
```

Set both times the same, so the question closes when the run stops waiting. The run stays open that whole time, so keep `timeoutMs` under the time limit of your host. For a phone call after a missed push, allow at least 6 minutes and run inside that person's calling hours.

## The channel

The tools above are for asking on purpose. The channel covers everything Eve already pauses on: any tool gated with `approval` from `eve/tools/approval`, and the built-in `ask_question`. Eve renders those as buttons in Slack. This renders them on a phone.

```ts
// agent/channels/pushary.ts
import { pusharyChannel } from '@pushary/eve'
export default pusharyChannel()
```

```bash
PUSHARY_API_KEY=pk_...sk_...
PUSHARY_WEBHOOK_SECRET=whsec_...          # decisions.getWebhookSecret()
PUSHARY_CALLBACK_ORIGIN=https://your-agent.vercel.app
```

Eve emits `interaction.opened` for each approval or question and parks the turn durably. The channel opens a Pushary decision carrying a signed callback URL, and nothing is held open while it waits, so an approval can sit for hours at zero idle compute. When the human taps, `POST /pushary/answer` verifies the webhook signature and the per-request routing signature, then answers the parked interaction by its `interactionId`. A sign-in stays with the channel that started the session, because it finishes in a browser, so a tool that needs a sign-in cannot finish in a session started through `/pushary/message`. The answer is sent to Eve as the person who raised the request, the identity Eve checks before it accepts a response. That holds even when someone else tapped: with `externalId` set to a manager, Eve records the requester as the responder, so a tool's `approval.response` policy, `ctx.approval.responder` and any token lookup see the requester. Do not use those to enforce that a second person approved. Pushary's own record names who really answered. The channel checks the timestamped `Pushary-Signature` header and refuses a callback signed more than 300 seconds from now or signed without a timestamp. A signed answer is tied to its request by the callback URL and not by the answer itself, so someone who captured a signed callback and held the URL of another open request could replay it there within those 300 seconds. Keep callback traffic and logs private, as you would the webhook secret.

Three more routes put the rest of the session on the phone:

| Route | Does |
| --- | --- |
| `POST /pushary/message` | Send a follow-up, starting a session if there is none |
| `POST /pushary/stop` | `cancel()` the in-flight turn, leaving history intact |
| `POST /pushary/reset` | `end()` the session so the next message starts clean |

These three routes do not authenticate the caller, and `/pushary/message` takes `externalId` from the request body. Put them behind your own auth before exposing them. Tools that need approval still go to the end-user's phone.

Options are matched back by label and then by id, so an approval resolves to Eve's `approve` or `deny` and a select resolves to the option that was tapped. Each decision carries an idempotency key derived from the session and request id, so a replayed step never asks the same person twice. A stale answer, one whose session already moved on, returns `410` rather than failing the webhook.

## Who answers

By default each tool asks the **session principal**, so run user-scoped auth and each end-user is their own principal. To bind a fixed end-user (single-user agents, jobs), pass one:

```ts
export default pusharyAskHuman({ externalId: 'user_123' })
```

If there is no principal and no configured `externalId`, the tool throws a clear error instead of asking the wrong person.

## Behavior that matters

- **Fail-closed.** A declined, expired, or unanswered `confirm` is reported to the model as "not approved, do not proceed." Approval only happens on an explicit yes. If the agent was already stopped in Pushary when it asks, the ask tool and the approval gate tell the model to stop. A stop that lands while a question is open reads as not approved. The channel cannot: eve logs an error from its handler and leaves the interaction open, and gives the handler no way to end it. No answer will arrive for that interaction, and a gated tool does not run. To end a session started through `/pushary/message`, call `POST /pushary/reset`.
- **Serverless-safe.** Each ask blocks up to 55 seconds by default (`timeoutMs`). The decision stays answerable for its full lifetime.

## Config

`pusharyAskHuman(config?)` / `pusharyConnectPhone(config?)` accept `{ apiKey?, externalId?, agentName?, timeoutMs?, baseUrl?, fallback? }`. `fallback` also asks a backup person if the end user has not answered, for example `{ externalId: 'manager_1', afterSeconds: 600 }`. `apiKey` defaults to `process.env.PUSHARY_API_KEY`.

## Under the hood

Thin binding over the shared adapter kernel in [`@pushary/server`](https://www.npmjs.com/package/@pushary/server) (`@pushary/server/adapters`), which every Pushary framework adapter is built on. The tools use `enroll` + `decisions.ask`; the channel uses `decisions.create` with a signed callback URL; `pusharyApproval()` uses the kernel's fail-closed gate. Requires eve 1.0 (`eve@>=1.0.0-0`, release candidates included) and Node.js 24 or later. For eve 0.x, stay on `@pushary/eve@0.3`. See the [adapters guide](https://pushary.com/docs/agents/adapters?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme).

MIT

## Example

A runnable example is in [`examples/`](examples).

## Links

- [Human in the loop for Eve](https://pushary.com/human-in-the-loop-eve?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme): what your customer sees, with the full example.
- [Eve section of the adapters guide](https://pushary.com/docs/agents/adapters?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme#eve) in the Pushary docs.
- [Partner plan](https://pushary.com/partners?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme), from $99 a month. All plans are on the [pricing page](https://pushary.com/pricing?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme).
- [Browser demo](https://pushary.com/try?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme) of one approval.
- Other adapters: [Vercel AI SDK](https://github.com/Pushary/pushary-ai-sdk), [Mastra](https://github.com/Pushary/pushary-mastra), [durable workflows](https://github.com/Pushary/pushary-durable).
