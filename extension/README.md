# @pushary/eve-extension

Phone approvals for [Eve](https://eve.dev) agents, as an Eve extension. Your agent asks, your user taps Approve or Deny.

[Full walkthrough: Human-in-the-loop for Eve](https://pushary.com/human-in-the-loop-eve?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme)

## What you need

- A Pushary Partner plan, from $99 a month. [Start the trial](https://pushary.com/sign-up?from=agent&plan=partner&utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=partner-start).
- An API key from [Partner onboarding](https://pushary.com/onboarding/partner?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=partner-start), set as `PUSHARY_API_KEY`.
- Your users install the free Pushary app ([iPhone](https://apps.apple.com/us/app/pushary/id6785677563), [Android](https://play.google.com/store/apps/details?id=com.pushary.app)). They never sign up or pay.
- No phone at hand? Test with a [sandbox key](https://pushary.com/docs/agents/embed-testing?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=guide#api-sandbox) in place of the live one. Any plan or trial can make one. A simulator answers right away, with yes or the first option, and nobody gets a notification. There is no customer to connect first, and `pushary__connect_phone` is refused with this key.

## What your customer gets

They open your connect link once, and it connects their phone. When the agent calls `pushary__ask_human`, a push notification titled with your product name arrives, such as **Acme needs your approval**. They approve or decline, pick an option or type an answer, and the tool returns it. No answer means no.

**Miss the push and Pushary calls them.** With a full-access key, turn on calls and confirm your brand name in your Pushary dashboard under **Calls**. A yes-or-no approval your customer leaves unanswered then rings their phone: "Hi Sam, this is Pushary calling for Acme." They answer out loud, and your code gets the answer as if they had tapped it. They opt in first: they turn calls on in the Pushary app and confirm their number on a free test call. A key bound to one customer never places a call. The call rings 2 minutes after the decision opens unless you set another delay. Outside the customer's calling hours (8 to 21 by default) it waits for the next window if the decision is still open then, and past their daily call limit it does not ring. With about 20 seconds of ringing and up to 3 minutes of talk, the decision must stay open, and your code must still take the answer, for at least 6 minutes after it opens. The tool blocks for 55 seconds by default, so raise `timeoutMs` to that, or use the channel in `@pushary/eve`, which can wait for hours. Partner Launch, Growth and Scale include 30, 300 and 1,000 call minutes a month, metered past that up to a monthly spend cap you set. Calls start once your Partner plan is paid. [How calls work](https://github.com/Pushary/pushary-server#ring-the-end-user-when-nobody-answers)

Pushary hosts the phone delivery and the decision record. Eve and your app keep the session, its sign-in and the tools.

## Quick start

```bash
npm i @pushary/eve-extension
```

It needs `eve` 1.0 or a 1.0 release candidate, and Node.js 24 or later.

Mount it under `agent/extensions/`:

```ts
// agent/extensions/pushary.ts
import pushary from '@pushary/eve-extension'

export default pushary({})
```

The filename supplies the namespace, so the agent gains `pushary__ask_human` (approve, choose or type an answer on a phone, and wait for it) and `pushary__connect_phone` (returns the connect link). On iPhone, yes or no can be answered from the lock screen.

Eve's own approval docs: [Multi-tenant approvals](https://eve.dev/docs/patterns/multi-tenant-approvals).

## Config

```ts
export default pushary({
  externalId: 'user_123',
  agentName: 'Billing agent',
  timeoutMs: 55_000,
})
```

| Option | Does |
| --- | --- |
| `apiKey` | Falls back to `process.env.PUSHARY_API_KEY` |
| `externalId` | Bind a fixed end-user. Defaults to the session principal |
| `agentName` | Shown on the approval so the human knows who is asking |
| `fallback` | Also ask a backup person if the end user has not answered: `{ externalId, afterSeconds }` or `{ team: { targetKind: 'role', targetRole: 'admin' }, afterSeconds }` |
| `timeoutMs` | How long each ask blocks. Serverless-safe by default |
| `baseUrl` | Override the API base URL (tests / self-host) |

## Which one do I want

- **This extension**, or the plain tools in [`@pushary/eve`](https://www.npmjs.com/package/@pushary/eve), for asking a human on purpose.
- **`pusharyChannel()`** in [`@pushary/eve`](https://www.npmjs.com/package/@pushary/eve) for everything Eve already pauses on: tools gated with `approval`, and the built-in `ask_question`. Eve renders those as buttons in Slack; the channel renders them on a phone.

They compose. Mount both if you want the agent to be able to ask directly *and* to have every gated tool call reach a phone.

## Links

- [Eve section of the adapters guide](https://pushary.com/docs/agents/adapters?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme#eve) in the Pushary docs.
- [Partner plan](https://pushary.com/partners?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme), from $99 a month. All plans are on the [pricing page](https://pushary.com/pricing?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme).
- [Browser demo](https://pushary.com/try?utm_source=github&utm_medium=oss-adapter&utm_campaign=pushary-eve&utm_content=readme) of one approval.
- Other adapters: [Vercel AI SDK](https://github.com/Pushary/pushary-ai-sdk), [Mastra](https://github.com/Pushary/pushary-mastra).

MIT
