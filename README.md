# RegressionBot SDK

The official SDK for [RegressionBot.com](https://regressionbot.com) — the simplest way to automate visual regression testing.

RegressionBot is a declarative visual regression testing platform that helps you catch UI changes before they reach production. This SDK provides a fluent, chainable API to define your test scope, run visual tests, and manage baselines programmatically.

[![RegressionBot Docs](https://img.shields.io/badge/docs-regressionbot.com-4be277?style=for-the-badge&labelColor=0b0f14)](https://regressionbot.com/docs)

---


## Why RegressionBot?

Unlike traditional visual diffing libraries, RegressionBot is designed for modern, automated development loops and agentic pipelines:

- **Highly Accurate Regressions (Less Noise)**: Leveraging advanced pixel-matching algorithms and element masking (using CSS selectors or the automatic `data-vr-mask` attribute), RegressionBot minimizes false positives caused by dynamic data, layout shifting, or third-party widgets.
- **Plain-English Summaries**: No more manual screenshot comparisons. RegressionBot translates visual diffs into concise, plain-English descriptions of what changed, so you know exactly what was modified at a glance.
- **Agentic Workflow Ready**: Built from the ground up to support autonomous coding agents (like Gemini or Claude) and automated developer loops. Through standard API endpoints, CLI commands, and Model Context Protocol (MCP) integrations, agents can trigger tests, read plain-English results, and approve baseline changes programmatically without human intervention.


## Features

- **Fluent Manifest Builder**: Chainable methods to define your test scope.
- **Matrix Testing**: Test multiple devices and viewports in a single job.
- **Auto-Discovery**: Scan sitemaps with glob patterns and limits.
- **RegressionBot Summaries**: Plain-English change descriptions for every regression, generated on-demand via the API.
- **Intent-Aware Verdicts**: Describe what a run is meant to change, and every regression comes back judged as intentional, a bug, or noise.
- **Scheduled Checks**: Run a saved project unattended, daily or weekly — and at a set UTC hour.
- **Project-Based Baselines**: Save and reuse test configurations; share visual history across environments.
- **Auto-Approval**: Automatically promote screenshots to baselines on jobs that pass your criteria.
- **Zero Infrastructure**: No browser maintenance or server provisioning — RegressionBot handles it all.

## Installation

```bash
npm install @regressionbot/sdk
```

## Migration from 1.x

### Unreleased

Needs the current API release. On an older API these fields are absent.

- **A `Change`'s `overlap` and `lowContrast`** — a sentence naming the two elements that now
  overlap, or the text that is now hard to read against its background. Quote either one before
  the style values. Absent does not prove nothing overlaps or that text is readable: elements
  added in this run, fixed/sticky elements, icons and text over an image or gradient are not
  checked.
- **`getStatus()` and `getSummary()` return `approvalUpdatesBaseline` and `errorPageNote`** — the
  types were missing two fields the API has returned for a while: whether approving a changed page
  would replace a stored baseline (false for a preview, a low-fidelity run, or a run with no
  baseline version), and a note for when pages on both sides answered with an error status.

### 2.19.0

Needs the current API release. On an older API `priceQuotes` is absent.

- **A result's `priceQuotes`** — with `priceChanged`, the prices that changed, such as `$9 → $19` or
  `added $49` (at most three). Absent when only words changed on a pricing page.

### 2.18.0

Needs the current API release. On an older API the new fields are absent and `approvalMode` is
rejected.

- **`updateProject()` accepts `approvalMode: 'track'`** and **`ProjectConfig`** returns it with
  `approvalModeChangedAt` and `approvalModeChangedBy` — a rolling project on a live site can approve
  every change and flag the ones the intent did not expect. Needs `baselinePolicy: 'rolling'` and no
  `baseOrigin`. `'auto'` (the default) approves only what the intent expects.
- **`getStatus()` and `getSummary()` return `approval`** — `{ mode, approved, held, flagged }` in
  pages. Gate on `intentAssessment.decision`, not the status: with `track` a run can be `APPROVED`
  with a `fail`.
- **A result's `priceChanged` and the `price_change` gate reason** — a price, a plan's number or a
  pricing page changed. On a run with an intent such a page always waits for a person.

### 2.17.0

Needs the current API release. On an older API the new fields are absent, and `expectedAdditions`,
`pullRequest` and the two new methods are ignored or rejected.

- **`job.cancel()` stops a run that is still going** — comparisons for pages not yet started go
  back to your plan. The run ends `FAILED` and `getStatus()` carries `cancelledAt`.
- **`addReleaseNote(project, { text, commit?, deployedAt? })`** — tell a scheduled project what a
  production deploy changed, so its next scheduled run can clear those changes. Starts no run.
- **`updateProject()` accepts `expectedAdditions`** and **`ProjectConfig`** returns it with
  `releaseNotes` — pages expected to gain content between scheduled runs, and the open release
  notes.
- **`runContext.pullRequest`** — send the same value on every push of a pull request, and a change
  already approved or judged in an earlier run keeps its decision. A verdict then carries
  `carriedFrom`, and on a scheduled run `clearedBy` names the release notes or expected additions
  that cleared a page.
- **A result's `testHttpStatus` and `baseHttpStatus`** (also on `newPages` entries) — the HTTP status
  each side answered with, so a styled error page can be told from a real 200. The CLI prints it.
- **A change's `attributes.tag` and `lostMainHeading`** — an element whose only edit is its HTML tag,
  and whether that left the page with no `h1`. `hasMoney` is also set on new content cut short.
- **`getStatus()` returns `notJudged`, `cancelledAt`, `runSummary` and `runSummaryPoints`** — why a
  run with no intent judged nothing, when it was cancelled, and the run's AI summary while polling.
  A result's `changeGroup: 'metadata'` now includes a page where only a link's address changed.

### 2.16.0

Needs the current API release. On an older API the new fields are absent.

- **A result's `triagedVia` says how a page was decided** — `page` when it was approved or rejected
  on its own, `bulk` when it was approved with the whole job or through `where`, `auto` when a
  preview run was approved automatically.
- **`approve()` on a whole job returns `rejectedUrlsCount`** — the pages left alone because someone
  had already rejected them; their baselines did not move.

### 2.15.0

Needs the current API release. On an older API the new fields are absent, and `allowTagManagers`,
`alertRecipients`, `resubscribeAlertRecipients` and `allowedPreviewHosts` are ignored or rejected.

- **`updateProject()` accepts `allowTagManagers`** — load Google Tag Manager during capture while
  analytics beacons stay blocked. Changing it resets baselines. `runProject()` accepts it too, and
  `JobBuilder` has `.allowTagManagers()`; on a saved project the value must match the saved one.
- **`updateProject()` accepts `alertRecipients`** — up to 10 addresses that get the project's alert
  emails instead of the organization's owners. Pass `null` or `[]` to go back to the owners.
  `resubscribeAlertRecipients` turns alerts back on for addresses that unsubscribed. Neither resets
  baselines.
- **`updateProject()` accepts `allowedPreviewHosts`** — extra HTTPS preview hosts (or single-app
  wildcards such as `*.d123abc.amplifyapp.com`) allowed to receive the stored `testAuth` or
  `preCapture`. Pass `null` or `[]` to clear. Needs an org admin.
- **`getProject()` and `updateProject()` return `allowTagManagers`, `allowedPreviewHosts`,
  `alertRecipients`, `unsubscribedAlertRecipients` and `ignoreRules`** — `ignoreRules` are the
  per-page areas filtered out after the diff (`IgnoreRule`); they are managed from the dashboard.
- **Results carry `ignoredSummary` and `ignoredAreasCount`**, and `JobStatus` and `JobSummary` carry
  a run-wide `ignoredAreasCount` — what a page's ignore rules dropped (`ResultIgnoredSummary`).
- **A result's `status` can be `FLOW_FAILED`** when the pre-capture flow failed before the page could
  be captured, and a `FlowFailure` `code` can be `ORIGIN_MISMATCH`.
- **`JobStatus` carries `errorCount` and `runContext`** — the failed-page count and the intent the
  run was given.

### 2.14.0

Needs an API release with pre-capture flows. On an older API the new fields are never sent.

- **`updateProject()` accepts `preCapture`** — the steps to run before each page is captured,
  such as signing in (`PreCaptureFlow`). Pass `null` to remove it. Secrets a flow types are
  referenced as `{{secret.NAME}}` and set through a one-time link, never through the SDK.
- **`getProject()` and `updateProject()` return `preCapture`, `flowVersion` and `secrets`** —
  the stored flow, its version, and the names and update times of its secrets (never values).
- **`JobStatus` and `JobSummary` carry `flowVersion` and `flowFailure`** — the flow version a run
  used and, when the flow is why the run failed, a `code` and the 1-based `stepIndex`.

### 2.13.0

Needs an API release that accepts `triggeredBy` on a project run. On an older API the field is
ignored.

- **`runProject()` accepts `triggeredBy: 'deploy'`** — set it from a deploy pipeline that runs
  the project after a release. When the run ends in review or fail, or is not_judged with changed
  pages, the organization's owners get the normal run email; a pass or a run with no changes
  sends none.

### 2.12.0

Needs an API release past 2.11.0 for these fields to be populated. On an older API they are
simply absent.

- **A `Change`'s `region`** — the innermost landmark the element sits in (`footer`, `header`,
  `nav`, `aside` or `main`). Absent when none.
- **A `Change`'s `hasMoney` and `hasInteractive`**, on a `move`: whether the element's current
  text carries money or a price, and whether its subtree holds a link, button or form control —
  how a moved pricing row or list item is told from plain layout, since a move has no
  before/after text of its own.
- **`ChangeType` can now be `'schema-skip'`**: a JSON-LD block was too large or unparseable and
  was not compared.
- **`ResultVerdict.coversIntentId`** — the id of the standing intent that covers an intentional
  change (for example `'standing'` or `'expected-changes'`). Always present on a verdict: null
  when no standing intent covered the page.
- **`intentAssessment.reasons`** can now include `'not_compared'` (most or all base routes
  returned 404/410, so the worker skipped comparison) and `'schema_not_compared'` (a JSON-LD
  block was too large or unparseable). `intentAssessment.schemaNotCompared` names each block
  skipped for the latter.

### 2.11.0

Needs an API release past 2.10.1 for these fields to be populated. On an older API they are
simply absent.

- **`intentAssessment.reasons`** can now include `'intended_change_not_found'`. An intent
  that expects a visible change (`expectedChanges`, or text that is not an explicit "no
  visual change") must now actually be seen: zero diffs and all-noise runs no longer pass
  when the intent expected a change. `intentAssessment.missingExpectedChanges` lists each
  `expectedChanges` item not found, or the intent's own words when it listed none.
- **`intentAssessment.reasons`** can now include `'partial_coverage'`: the checked pages were
  clean but the run covered only part of the site, so a would-be pass became a `review`.
- **`JobSummary.pathCoverage`** (`PathCoverage`) — which paths the run checked, from where
  (`'paths'` / `'sitemap'` / `'fallback'`), and whether that was partial. A run given no paths
  now defaults to the project's sitemap (or `testOrigin/sitemap.xml`, up to 100 pages) instead
  of silently checking only `/`; `pathCoverage.partial` and the `'partial_coverage'` reason
  above say when it couldn't cover everything asked.

### 2.10.1

Documentation only; no change to any type's shape or any method.

- **`ResultAssessment.reason` can be `deferred`**: the verdict pass ran short of time for that page
  and will retry it.
- **`autoApprove` with a `runContext`**: auto-approve fires only if every changed page has an AI
  verdict (a page skipped under `aiSummaryThreshold` counts as having none); otherwise the run is
  held for review.

### 2.10.0

Needs the current production API for these fields to be populated. On an older API they are simply absent.

- **`approve()`'s `warning` can now be `'PREVIEW_RUN'`.** A job whose origin differs from its
  project's `testOrigin` (a PR preview) has the decision recorded (`triageStatus`, `triagedBy`)
  but copies nothing to the shared baseline; `note` explains why.
- **`intentAssessment.reasons`** (`GateReason[]`) — every condition behind `decision`, worst
  first, empty on a clean pass. Tells a `review` caused by a page that needs a person apart
  from one caused by pages that failed or were never assessed.
- **`intentAssessment.coverage`** (`RunCoverage`) — what the run compared and how much of it
  the verdict covers, including a reason → count breakdown for every unassessed page.
- **A regression's `assessment`** (`ResultAssessment`) — where that page stands with the
  verdict, including why it has none (`status`, `reason`). Present only on a regression from
  `getSummary()`, never on a match and never on a result from `getStatus()`.
- **`isNewPage`**, on a result — true when the base answered 404/410 while the head loaded: a
  new page, not a failure and not a regression.
- **`JobSummary.newPageCount`** and **`JobSummary.newPages`** — the same new-page pages,
  counted and listed, the way `newBaselineCount`/`newBaselines` already are.
- **`JobSummary.changeClusters`** (`ChangeCluster[]`) — an edit that repeats on two or more
  changed pages, listed once with every page it reaches. Empty when no edit repeats;
  `regressions[].changes` stays the full per-page record.
- **`usage`** (`UsageBlock`), on `JobStatus`, `JobSummary`, and now also on the `JobHandle`
  returned by `.run()` and `runProject()` — comparisons charged to the run and where the
  month's meter stands. `.run()`/`runProject()` previously discarded every field but `jobId`.
- **`QuotaExceededBody`** — the shape of the 402 a run gets when it does not fit the plan's
  allowance, exported for callers that want to parse the thrown error's message themselves.
  `run()`/`runProject()` still just throw a plain `Error`; no error-handling behaviour change.

### 2.9.0

- **`approve()`'s `warning` can now be `'BASELINE_OUTDATED'`**, alongside `'NO_BASELINE'`. A
  job-level approve returns it when some pages were skipped because another job updated their
  baseline first; `conflictedUrls` lists them and `message` says how many advanced. The API has
  always returned this; the type only knew `'NO_BASELINE'`.

### 2.8.0

- **`JobSummary.runSummaryPoints`** (`string[] | null`) — the run summary as a list, one
  short sentence per change, at most four, the change on the most pages first. This is what
  the scheduled-run email and the dashboard's run view show. Null exactly when `runSummary`
  is. A run summarized before this field existed has one point, its paragraph.
- **`JobSummary.runSummary`** is now one paragraph rather than two or three sentences; its
  doc comment is updated to match. No type change.

### 2.7.0

Needs API 2.10.0 or later for `fidelity`/`scopeNote` to be populated. On an older API these
fields are simply absent.

- **`fidelity`**, on a project (`ProjectConfig`, `ProjectConfigUpdate`), a run's options
  (`runProject()`, `JobBuilder.fidelity()`) and a result (`PageResult`, `JobStatus`,
  `JobSummary`). `'low'` is a fast content-only check against another live site — no
  screenshot, no stored baseline — [about 3-7s a page instead of up to 50s](https://regressionbot.com/docs/workflows/quick-check).
  `'high'` (the default) is today's full capture. Omitted on a run, the project's own
  fidelity is used.
- **`scopeNote`**, on `JobStatus` and `JobSummary`: on a low-fidelity run, what it compared
  and what it did not look at. Quote it with a quiet result.

### 2.6.0

- **`ProjectConfig.startFailureAlertedAt`** — when the owners were last told a scheduled run
  could not be started, so a lapsed plan isn't mailed about it again every hour.
- **`approve()`, `approvePage()` and `rejectPage()` type `warning`, `note` and (one page only)
  `baselineAdvanced` and the echoed `url`/`variantName`.** The API has always sent these when
  there was no stored baseline to advance into; only the type was missing them.
- **`JobStatus.intentProvided` is no longer optional.** The API always computes it; this was a
  type-accuracy fix, not a behavior change.
- **`generateAiSummary()` and `JobAiSummary` are now marked `@deprecated`.** There is no
  production endpoint behind `POST /job/{jobId}/ai-summary` — the AI-summary Lambda is invoked
  only internally by the run pipeline, so this call has always thrown a 404. Summaries are
  generated automatically and asynchronously; read them from `getSummary()`.

2.0.0 re-types the SDK against what the API actually returns, taken from the
orchestrator's implementation rather than from a spec that had drifted in both
directions. Most of the breakage is caught by the compiler. One is not:

```typescript
// 1.x — updateProject() returned the raw { message, project } envelope,
// so every field read off it was undefined at runtime
const project = await rb.updateProject('site', { schedule: 'daily' });
project.project.schedule;  // this is where the value actually was

// 2.0 — the envelope is unwrapped for you
const project = await rb.updateProject('site', { schedule: 'daily' });
project.schedule;          // 'daily'
```

The rest surface as type errors:

- **`PageResult.diffCount` is gone.** No endpoint ever returned it — both
  `getJobStatus` and `getJobSummary` strip it. `PageResult` gains the fields they
  do return: `status`, `changed`, `isNewBaseline`, `errorMessage`,
  `elementsChanged`, `domAssistSkipReason` and `verdict`. Image URLs are typed
  nullable, which they always were.
- **`updateProject()` takes `ProjectConfigUpdate`, not `Partial<ProjectConfig>`.**
  The read and write shapes genuinely differ: a gate credential is written as an
  `EnvGate` and read back only as `{ configured: true }`.
- **`ProjectConfig.orgId` is gone** — the API stopped returning it.
- **`summaryStatus` can be `FAILED`**, which the old union omitted. `error`,
  `progress`, `results`, `createdAt` and `intentAssessment` are always returned.
- **`approve()` gains `conflictedUrls`**, returned when another job updated a
  baseline first.

New in 2.0 and requiring a current API: `.customCss()` and `.withContext()` on
the builder, intent-aware verdicts, environment gates, baseline policies, and
scheduling. `scheduleHourUtc` needs API 2.7.0 or later — on an older API the
field is accepted and ignored, and the schedule stays anchored to its first run.

### 2.5.1

- **`ProjectConfig.aiPromptInstructions` and `aiSummaryThreshold` are now marked
  `@deprecated`.** The API itself has deprecated both — DOM-engine results (2026-09-28 on)
  never read `aiPromptInstructions`, and are summarised whenever they changed regardless of
  `aiSummaryThreshold`. Both are still typed and still round-trip; only the doc comments
  changed.

### 2.5.0

- **`updateProject()` now returns `baselinesInvalidated`.** The API has always sent it
  back alongside the updated project; the 2.0 unwrap kept the project and dropped it, so
  a caller had to re-derive whether a patch invalidated baselines from which fields they
  sent. Read it directly instead — true only when this patch discarded baselines that
  existed, never on a create.

### 2.4.0

Needs API 2.9.0 or later. On an older API the new fields are simply absent.

- **`'hourly'` is gone from `ProjectSchedule`.** The API stopped accepting it on
  2026-08-20 and rejects it outright, so code that sends it already fails at runtime;
  now it fails at compile time instead. Use `'daily'` (with `scheduleHourUtc`) or
  `'weekly'`. Kept as a minor release because no working call can depend on it.
- **Environment labels.** `environment` and `baseEnvironment` on a project
  (`updateProject`, `getProject`) and on each run's status and summary, so a run reads
  "staging vs production" instead of a bare URL. A label only: never resets baselines.
- **A standing `intent` on a project**, which scheduled runs are judged against.
- **`runSummary`** on the job summary: a short AI reading of the whole run.
- **`changeGroup`** on each regression (`structural`, `edited`, `metadata`,
  `cosmetic`), the same grouping the digest email uses.
- **New change detail:** `attribute-edit` and `font-failed` change types, and `label`,
  `attributes` and `valueOnly` on a change.
- **`project`, `origin`, `baseOrigin`, `totalUrls` and `completedCount`** on the job status.
- **Deprecated:** `visualMatchScore`, `overallScore`, `domAssistSkipReason`,
  `elementsChanged` and a summary item's `verdict`. All still typed; none measure what
  their names say under the DOM engine.

### 2.3.0

Needs API 2.9.0 or later. On an older API the verdict fields are simply absent, with
one exception called out below.

- **`RESOLVED` is a terminal status, and `waitForCompletion` now stops on it.** A run
  reaches `APPROVED` only when every page carrying a diff was approved; decide them all
  and reject one and it lands on `RESOLVED` instead. The old terminal check knew
  `COMPLETED` and `APPROVED` only, so a triaged run with a single rejection polled until
  the caller gave up. API 2.9.0 made that the common way such a run ends.
- **`approvePage(url, variantName, note?)` and `rejectPage(...)`** decide one page and
  leave the rest of the job alone. The optional `note` records what the verdict missed,
  and is worth sending when you are overruling it. Both refuse a url without a
  `variantName`: the API gates its per-page path on having both, and a half-identified
  page falls through to approving the whole job.
- **`approve(where)` throws if it reaches an API that does not support the filter.**
  This is the exception. An older API reads `jobId`, ignores the rest of the body, and
  approves EVERY page — including the ones the verdict called bugs — while answering
  like a success. `skippedUrlsCount` is the tell: the filter path always reports it,
  even as 0, and no other path reports it at all. The error says plainly that the
  baselines have already moved, because by then they have.
- **Verdict and triage fields typed.** On a regression: `basis`, `coveredBy`,
  `reasoning` and a deprecated `judgedAt`. On a page a person decided: `triageStatus`,
  `triagedAt`, `triagedBy`, `triagedVerdict` and `triageNote`. On the job:
  `intentAssessment.decision` and `intentProvided`.
- **`comparisonMode`** on the job status says whether the run compared two live origins
  or one origin against a stored baseline.

### 2.2.1

- **A builder run with no `check()` or `scan()` no longer invents a home path.** It
  used to send `paths: [{ path: '/', label: 'Home' }]`, which the API compared to the
  saved project and rejected whenever the project stored anything other than exactly
  `/`. Now `paths` is omitted, and the API fills it from the saved project. Needs an
  API that fills omitted run params from the stored project (shipped alongside this
  release); on an older API a scope-less run captures the home page only.

### 2.2.0

- **Six metadata `ChangeType`s added** (`meta-edit`, `meta-insert`, `meta-delete`,
  `schema-edit`, `schema-insert`, `schema-delete`), plus `PageResult.metadataChanged`
  and `Change.collapsed`. The API already returned the first two; the types never
  declared them. None carry a `box`.
- **`downloadResults()` no longer saves a plain screenshot as a diff.** A page that
  changed with no changed pixels has `diffUrl === currentUrl`; the diff download is
  skipped for it, and `--full` still saves the capture as `_current_`.

### 2.0.1 — never published separately; included in 2.1.0

Upgrading from 2.0.0 goes straight to 2.1.0, so read this section as well as the
next one.

- **The builder no longer invents defaults.** It used to send `concurrency: 10`
  on every run, plus an empty `devices` list. The API compares every parameter it
  receives against the saved project config and rejects the run on a mismatch, so
  a project storing any other concurrency — including none, which is every project
  created outside the SDK — failed with *"Params differ from stored config"* and
  there was no way to unset the field. Call `.concurrency(n)` only when you mean
  it; unset now means the API's default of 4, not 10.
- **CLI: `--concurrency` now rejects a missing or non-numeric value** instead of
  coercing it. `--concurrency` with no value used to run at 1, and a
  non-numeric one used to run at 10; both now fail with a message. Passing a
  valid `1`–`20` is unchanged. Misuse exits **2**, so CI can tell a bad flag
  from a run that worked and found regressions — both of which used to exit 1.
- **`PageResult.maskUrl` is gone.** It was never on the public contract: both
  endpoints emit it to internal callers only, so code reading it was already
  getting `undefined` and nothing changes at runtime. It was listed here in
  2.0.0 by mistake. There is no public replacement — the mask is a transparent
  overlay built for the dashboard, and `diffUrl` is the annotated diff image you
  want instead.
- **`PageResult.changed` added**, with `contentChanged` alongside it. This is the
  rule the API uses to split `regressions` from `matches`. Read it instead of
  testing `diffPercentage === 0` — a text edit that moves no pixels is a
  regression at 0.00%.

### 2.1.0

- **`--fail-on unintended`** on the CLI: exit 1 only on changes judged a bug or
  needing review, so expected changes keep CI green. Comes with
  `--change-description`, `--expected-changes`, `--pr-title` and `--commit` to
  describe the run. Default behaviour is unchanged.
- **`--flag=value` is now accepted** for every flag. Required when the value starts
  with `--`, such as a CSS custom property: `--custom-css="--brand: #fff"` used to
  drop its value silently.
- The run command now reports capture errors even when there are also regressions.
  They used to be hidden behind the regression branch.

## Usage

### Basic Example

```typescript
import { RegressionBot } from '@regressionbot/sdk';

const rb = new RegressionBot(); // uses REGRESSIONBOT_API_KEY env var

const job = await rb
  .test('https://preview.myapp.com')
  .forProject('my-app-web')
  .run();

const status = await job.waitForCompletion();
const summary = await job.getSummary();
console.log(`Stability Score: ${summary.overallScore}/100`);

// Download only diff images
await job.downloadResults();

// Download all images (baseline, current, diff)
await job.downloadResults({ full: true });
```

### Full Matrix Example

```typescript
import { RegressionBot } from '@regressionbot/sdk';

const rb = new RegressionBot(process.env.API_KEY);

const job = await rb
  .test(process.env.VERCEL_PREVIEW_URL)   // The Candidate (Test Origin)
  .against('https://production-app.com')    // The Source of Truth (Base Origin)
  .forProject('marketing-site-v2')          // Context: Links to Baselines & History

  // Matrix Configuration: Run all checks on both Desktop and Mobile
  .on(['Desktop Chrome', 'iPhone 13'])

  // Sitemap: Explicitly provide a sitemap location (optional)
  .sitemap('https://production-app.com/sitemap_index.xml')

  // Scope: Explicitly check critical paths
  .check('/', 'Homepage')
  .check('/pricing', 'Pricing Table')

  // Discovery: Auto-discover up to 20 blog posts
  .scan('/blog/**', { limit: 20 })
  
  // Concurrency: pages captured in parallel, 1-20. Omit it to take the default of 4 —
  // the load lands on the site being captured, not on RegressionBot.
  .concurrency(8)

  // Masking: Automatic and manual masking
  .mask(['.ads', '#modal']) // Manual selectors
  // Tip: Adding 'data-vr-mask' to your HTML elements masks them automatically!

  // Custom CSS: Injected before every screenshot (max 4096 chars)
  .customCss('#chat-widget { display: none !important; }')

  // Intent: What this run is testing, so changes can be judged against it
  .withContext({ changeDescription: 'Restyle the pricing table' })

  // Execute: Compiles manifest and triggers the API
  .run();

const result = await job.waitForCompletion();
const summary = await job.getSummary();

console.log(`Job ${job.jobId} finished. Overall Score: ${summary.overallScore}`);
```

### RegressionBot Summaries

RegressionBot can generate plain-English descriptions of what changed for each regression. Summaries are generated asynchronously after job completion.

```typescript
// Wait for the job and its RegressionBot summaries to both finish
const status = await job.waitForCompletion(2000, undefined, { waitForSummaries: true });
const summary = await job.getSummary();

if (summary.regressions.length > 0) {
  console.log(`\n${summary.regressions.length} regressions found:`);
  for (const regression of summary.regressions) {
    for (const item of regression.regressionbotSummary ?? []) {
      // `label` is the region letter (A, B, C…), or '' for a whole-page change
      console.log(`[${item.label}] ${item.text}`);
    }
  }
}
```

`generateAiSummary()` is deprecated and does not work against the current API — there is no
on-demand endpoint. Summaries are always generated automatically; wait for them with
`{ waitForSummaries: true }` as above.

### Reading exactly what changed

`changes` is computed by diffing the two documents, so unlike the prose summary it is
measured rather than described — you can quote it directly.

```typescript
for (const r of summary.regressions) {
  for (const c of r.changes ?? []) {
    switch (c.type) {
      case 'text-edit':
        console.log(`${c.element}: "${c.before}" → "${c.after}"`);
        break;
      case 'style-only':
        for (const [prop, [from, to]] of Object.entries(c.style ?? {})) {
          console.log(`${c.element}: ${prop} ${from} → ${to}`);
        }
        break;
      default:
        console.log(`${c.type} on ${c.element}`);
    }
  }
}
```

Two things to know before you rely on it:

- **It can be truncated.** At most 40 changes per page, and fewer if they would exceed the
  API's 8 KB budget for the field. Treat it as the most significant changes, not a
  guaranteed-complete list.
- **`changes` absent is not "nothing changed".** It means the document comparison could not
  run on that page — check `domAssistSkipReason`.

Each change also carries a `type` beyond the ones above — `attribute-edit` for a reader-facing
attribute (`href`, `alt`, `aria-label`, …; see `c.attributes`) and `font-failed` for a web font
that didn't load. A change with no words of its own (`style-only`, `attribute-edit`,
`image-change`) may carry a short `label` naming the element instead, and a date-only edit
("Sep 17" → "Sep 23") is reported with `valueOnly: 'date'` without counting as a change.

Every regression also carries a `changeGroup` — `structural`, `edited`, `metadata`,
`cosmetic`, or (on older results) `unmeasured`/`date` — the same grouping the digest email
uses, so you can filter a run down to one kind of change without re-deriving the rule.

`box` gives you the location in the capture, in CSS pixels from the top-left of the
full-page image, so it indexes straight into `currentUrl` if you want to crop:

```typescript
const aboveTheFold = r.changes?.filter(c => c.box && c.box.y < 800) ?? [];
```

### Intent-Aware Verdicts

Tell RegressionBot what a run is meant to change, and every regression comes back judged
against that intent — `intentional`, `bug`, `noise`, or `needs_review`.

```typescript
const job = await rb
  .test(process.env.VERCEL_PREVIEW_URL)
  .forProject('marketing-site-v2')
  .withContext({
    changeDescription: 'Restyle the pricing table',
    gitCommitSha: process.env.GITHUB_SHA,
    prTitle: process.env.PR_TITLE,
    expectedChanges: ['Pricing table background is now dark'],
    scope: ['components/PricingTable.tsx'],
  })
  .run();

await job.waitForCompletion(2000, undefined, { waitForSummaries: true });
const summary = await job.getSummary();

// Whole-job roll-up: does everything that changed line up with the stated intent?
console.log(summary.intentAssessment?.summary);
console.log(`Bugs: ${summary.intentAssessment?.bugCount}`);
// What's behind a `review` or `fail`, worst first (needs API 2.10.0+): summary.intentAssessment?.reasons
// If an expectedChanges item never showed up, reasons includes 'intended_change_not_found'
// and summary.intentAssessment?.missingExpectedChanges names which ones.

// Per-result verdict, plus the per-region verdicts behind it
for (const r of summary.regressions) {
  console.log(`${r.url}: ${r.verdict?.decision} (${r.verdict?.avgConfidence})`);
}

// Fail CI only on changes that were not intended
const bugs = summary.regressions.filter(r => r.verdict?.decision === 'bug');
if (bugs.length > 0) process.exit(1);
```

`runProject()` takes the same context, so a run from a saved project can be
intent-aware too:

```typescript
const job = await rb.runProject('marketing-site-v2', {
  runContext: { changeDescription: 'Restyle the pricing table' },
});
```

### Hiding Dynamic Content

`.mask()` hides elements by selector. `.customCss()` injects arbitrary CSS before each
screenshot when masking isn't enough — collapsing an animation, pinning a carousel, or
neutralising a third-party widget. Max 4096 characters.

```typescript
const job = await rb
  .test('https://preview.myapp.com')
  .forProject('my-app-web')
  .customCss(`
    #chat-widget { display: none !important; }
    * { animation: none !important; transition: none !important; }
  `)
  .run();
```

### Progress Tracking

`waitForCompletion` returns on `COMPLETED`, `APPROVED` or `RESOLVED`, and throws on
`FAILED`. `APPROVED` means every page carrying a diff was approved; `RESOLVED` means
they were all decided and at least one was rejected.

Pass a callback to receive status updates while the job runs:

```typescript
const status = await job.waitForCompletion(3000, (s) => {
  console.log(`[${s.status}] ${s.progress?.completed}/${s.progress?.total} pages checked`);
});
```

### Auto-Approval

Set `.autoApprove()` to automatically promote screenshots to baselines when the job completes. Useful for scheduled health checks or first-run baseline seeding. When the run carries a `runContext`, auto-approve fires only if every changed page has an AI verdict (a page skipped under `aiSummaryThreshold` counts as having none); otherwise the run is held for review.

```typescript
const job = await rb
  .test('https://production-app.com')
  .forProject('health-check')
  .scan('/**', { limit: 50 })
  .autoApprove()
  .run();
```

You can also approve an existing job's results programmatically:

```typescript
const result = await job.approve();
console.log(`Approved ${result.approvedUrlsCount} URLs.`);
```

When the run carried an intent (`.withContext()`), approve only the pages the
verdict cleared and leave the flagged ones for a person:

```typescript
const summary = await job.getSummary();
if (summary.intentAssessment.decision !== 'pass') {
  const result = await job.approve({ decision: ['intentional', 'noise'] });
  console.log(`Approved ${result.approvedUrlsCount}, ${result.skippedUrlsCount} left for review.`);
}
```

`intentAssessment.decision` is `pass`, `review`, `fail`, or `not_judged` when the
run carried no intent. Each regression's `verdict` carries `reasoning`, `basis`
(`measured` or `described`) and, for `intentional`, the words of the intent it
`coveredBy`. Both need API 2.9.0 or later.

To decide one page at a time, name the page and the device:

```typescript
await job.rejectPage('https://example.com/pricing', 'Desktop Chrome', 'the nav lost a link');
await job.approvePage('https://example.com/pricing', 'iPhone 12');
```

The third argument is a note, and it is worth sending when you are overruling the
verdict — approving a page it called a bug, or rejecting one it cleared. What you
write is stored on that page as `triageNote`, beside `triageStatus`, `triagedAt`,
`triagedBy` and the `triagedVerdict` you overruled.

### Saved Projects

Projects let you save a test configuration in the RegressionBot dashboard and trigger runs against it without re-specifying every option.

```typescript
// List all saved projects for your organization
const projects = await rb.listProjects();
console.log(projects.map(p => p.name));

// Fetch a specific project's configuration
const project = await rb.getProject('marketing-site-v2');
console.log(project);

// Trigger a run from a saved project. Any capture field you pass is checked
// against the saved config and rejected if it differs; leave it out to use
// the saved value. Change the config with updateProject().
const job = await rb.runProject('marketing-site-v2');

const status = await job.waitForCompletion();
const summary = await job.getSummary();
console.log(`Score: ${summary.overallScore}/100`);
```

### Environment Gates

If an origin sits behind basic auth, a bypass header, or a session cookie, store the
credential on the project. It is encrypted at rest and never returned — reads report
only `{ configured: true }`.

```typescript
await rb.updateProject('marketing-site-v2', {
  testAuth: { basic: { username: 'preview', password: process.env.PREVIEW_PASSWORD! } },
  // or: { headers: { 'x-vercel-protection-bypass': token } }
  // or: { cookies: [{ name: 'session', value: token }] }
});

const project = await rb.getProject('marketing-site-v2');
console.log(project.testAuth); // { configured: true }

// Clear it
await rb.updateProject('marketing-site-v2', { testAuth: null });
```

Setting or clearing a gate credential invalidates the stored baselines, since it changes
what the capture can reach.

### Scheduled Checks

A project can run unattended on a fixed cadence. Scheduling requires
`baselinePolicy: 'rolling'` on a managed project — on the default `approved` policy an
unapproved change would be re-reported on every subsequent run, so the API rejects the
combination. Live-vs-live projects store no baseline and are exempt.

```typescript
// Turn on a daily unattended check
await rb.updateProject('marketing-site-v2', {
  baselinePolicy: 'rolling',
  schedule: 'daily',   // 'daily' | 'weekly'
});

// Or pin it to a UTC hour — this one runs at 03:00 UTC every day
await rb.updateProject('marketing-site-v2', {
  baselinePolicy: 'rolling',
  schedule: 'daily',
  scheduleHourUtc: 3,  // 0–23, UTC
});

// Turn it back off (this clears scheduleHourUtc too)
await rb.updateProject('marketing-site-v2', { schedule: null });

// Read back when the scheduler last fired — the next run is due one interval after this
const project = await rb.getProject('marketing-site-v2');
console.log(project.schedule, project.scheduleHourUtc, project.lastScheduledRunAt);
```

Without `scheduleHourUtc` the first run starts at the next hourly sweep and the cadence
anchors to it. With it, the first run waits for that hour as well. Hours only, since the
scheduler sweeps once an hour, and UTC only. It is rejected on a project with no schedule
to apply it to. Clearing the schedule clears the hour with it, and a missed slot waits
for the next one rather than catching up.

Setting a schedule, its hour, or a baseline policy does **not** invalidate
baselines — only changes that affect what a capture looks like (`testOrigin`,
`baseOrigin`, `sitemapUrl`, `paths`, `scans`, `devices`, `masks`, `customCss`) do that.
Billing is per comparison, so cost scales with frequency.

A scheduled run has no PR or commit to draw an intent from, so give the project a standing
`intent` instead — every scheduled run is judged against it:

```typescript
await rb.updateProject('marketing-site-v2', {
  intent: 'Content is edited in the CMS daily; navigation, pricing and layout must not change.',
});
```

Without one, a scheduled run's `intentAssessment.decision` reads `not_judged`. Runs started
by a caller keep their own `runContext` and are never judged against the project's `intent`.
Pass `null` or an empty string to remove it. Does not invalidate baselines.

### Environment Labels

Label which environment a project's origins are — `environment` for `testOrigin`,
`baseEnvironment` for `baseOrigin` on a live-vs-live project — so runs, emails and the
dashboard read "staging vs production" instead of a bare URL:

```typescript
await rb.updateProject('marketing-site-v2', { environment: 'staging' });

const project = await rb.getProject('marketing-site-v2');
console.log(project.environment); // 'staging'
```

A label only: 1–24 letters, digits, spaces or hyphens, stored lower-case. It never resets
baselines and never changes a run. Pass `null` or an empty string to remove it.

### Reconnecting to an Existing Job

If you have a job ID from a previous run (e.g., stored in CI state), you can attach to it without re-running the test:

```typescript
const job = rb.job('job_abc123');
const summary = await job.getSummary();
```

## CLI Usage

The `regressionbot` CLI is the easiest way to interact with the [RegressionBot API](https://regressionbot.com) from your terminal or CI scripts.

### Authentication

The CLI looks for the following environment variables:
- `REGRESSIONBOT_API_KEY`: Your project API key.
- `REGRESSIONBOT_API_URL`: (Optional) Override the default API endpoint.

### Commands

#### 1. Quick Check
Test a single URL against its established baseline.
```bash
npx @regressionbot/sdk https://example.com --project my-site --on "Desktop Chrome, iPhone 12"
```

#### 2. Sitemap Scan
Test an entire site using glob patterns.
```bash
npx @regressionbot/sdk https://example.com --project my-project --scan "/**" --exclude "/admin/**" --concurrency 20
```

Use `--mask` to hide elements by selector, or `--custom-css` to inject CSS before every
screenshot:
```bash
npx @regressionbot/sdk https://example.com --project my-site --custom-css "#chat-widget { display: none !important; }"
```

Any flag also accepts `--flag=value`. You need that form when the value itself starts with
`--`, such as a CSS custom property — otherwise it looks like the next flag and is dropped:
```bash
npx @regressionbot/sdk https://example.com --project my-site --custom-css="--brand-bg: #fff"
```

#### 3. Failing CI only on unintended changes

By default any regression exits 1. Describe what the run is meant to change and
`--fail-on unintended` will keep the build green for changes that match, failing only on
what looks like a bug:

```bash
npx @regressionbot/sdk https://preview.example.com \
  --project my-site \
  --change-description "Restyle the pricing table" \
  --expected-changes "Pricing table is now dark,Buttons are rounded" \
  --commit "$GITHUB_SHA" \
  --fail-on unintended
```

A change with no verdict always fails the build — if the run carried no intent, or the
summary pass hasn't finished, nothing judged it, and treating that as expected would turn a
missing verdict into a silent pass. So `--fail-on unintended` without
`--change-description` behaves like `--fail-on any`, and warns that it will.

#### 4. Job Summary
Get detailed results and diff URLs for a completed job.
```bash
npx @regressionbot/sdk summary <jobId>
```

Add the `--download` flag to save the diff images locally:
```bash
npx @regressionbot/sdk summary <jobId> --download
```

Use the `--download-full` flag to save baseline, current, and diff images:
```bash
npx @regressionbot/sdk summary <jobId> --download-full
```

#### 5. Approve Changes
Promote the current screenshots of a job to be the new baselines.
```bash
npx @regressionbot/sdk approve <jobId>
```

When the run carried an intent, `--decision` approves only the pages whose verdict is in
the list and leaves the rest pending:
```bash
npx @regressionbot/sdk approve <jobId> --decision intentional,noise
```

It prints how many changed pages were left for a person. Treat a number above zero as a
build that is not done: those are the pages the verdict did not clear, plus any it never
assessed. An unknown value stops the command rather than being sent, because an API that
does not understand the filter approves the whole job instead.

## Examples & Integrations

Check out the [examples/](./examples/) directory for real-world integration guides:
- [GitHub Actions](./examples/actions/regressionbot/): Self-contained composite action for CI.
- [Preview vs Production](./examples/workflows/workflow-preview-vs-prod.yml): Compare staging URLs to live sites.
- [AWS Amplify](./examples/workflows/platform-amplify.yml): Wait for builds and test dynamically.
- [Scheduled Health Checks](./examples/workflows/daily-health-check.yml): Monitor production visuals daily.

Visit [RegressionBot.com](https://regressionbot.com) for more documentation, pricing, and to create your account.

---

Made with ❤️ by [RegressionBot](https://regressionbot.com). Report issues on [GitHub](https://github.com/RegressionBot/regressionbot-sdk/issues).
