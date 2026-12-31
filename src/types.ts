export interface ProjectPath {
    path: string;
    label?: string;
}

export interface ProjectScan {
    pattern: string;
    options?: {
        limit?: number;
        exclude?: string[];
    };
}

/**
 * Credentials for reaching an origin behind an environment gate — basic auth,
 * a bypass header, or a session cookie. Write-only: the API never returns these,
 * only a `{ configured: true }` presence flag.
 */
export interface EnvGate {
    basic?: { username: string; password: string };
    headers?: Record<string, string>;
    cookies?: Array<{ name: string; value: string }>;
}

/** How a project's baseline advances between runs. Absent means `approved`. */
export type BaselinePolicy = 'approved' | 'rolling';

/**
 * What a rolling project approves by itself. `auto` (the default; the API leaves it absent):
 * the pages judged as matching the intent. `track`: every change, with the ones the verdict did
 * not clear flagged. Pricing changes and pages that answer 4xx or 5xx always wait for a person.
 */
export type ApprovalMode = 'auto' | 'track';

/**
 * How a rolling project's own approval of a run went, counted in pages. Absent until it has
 * happened, and on runs it does not apply to. Separate from `intentAssessment.decision`: with
 * `track` a run can be `APPROVED` while its decision is `fail`, so gate on the decision.
 */
export interface JobApproval {
    mode: ApprovalMode;
    /** Changed pages approved, by the run or by a person. */
    approved: number;
    /** Changed pages still waiting for a person. */
    held: number;
    /** Pages approved although their change did not match the intent. Only with `track`. */
    flagged: number;
}

/** Frequency at which a project runs unattended. */
export type ProjectSchedule = 'daily' | 'weekly';

/** Where a pre-capture step acts: a CSS selector or visible text. Max 300 characters. */
export type PreCaptureTarget = { css: string } | { text: string };

/**
 * One step of a pre-capture flow. `goto` is https only and must stay on the project's origins
 * or the flow's `allowedHosts`. A `type` step's `text` is a literal or exactly one
 * `{{secret.NAME}}` reference; a literal typed into a password-like field is rejected.
 */
export type PreCaptureStep =
    | { action: 'goto'; url: string }
    | { action: 'click'; target: PreCaptureTarget }
    | { action: 'type'; target: PreCaptureTarget; text: string }
    | { action: 'press'; key: string; target?: PreCaptureTarget }
    | { action: 'wait'; target: PreCaptureTarget }
    | { action: 'wait'; ms: number }
    | { action: 'scroll'; target?: PreCaptureTarget; y?: number };

/** Steps run before each page is captured, such as signing in. Up to 20 steps; the first is a `goto`. */
export interface PreCaptureFlow {
    steps: PreCaptureStep[];
    /** Per-step timeout in milliseconds. Default 10000, max 15000. */
    stepTimeoutMs?: number;
    /** Whole-flow budget in milliseconds. Default 90000, max 150000. */
    totalBudgetMs?: number;
    /** Extra exact hostnames the flow may visit, such as an identity provider. https only, no wildcards, max 10. */
    allowedHosts?: string[];
}

/** A stored pre-capture secret as the API lists it. The value is never returned. */
export interface SecretSummary {
    name: string;
    updatedAt: string;
}

/** Why a run's pre-capture flow failed. The message is the job's `error`. */
export interface FlowFailure {
    code: 'STEP_FAILED' | 'FLOW_BUDGET' | 'SECRET_UNAVAILABLE' | 'SECRET_ECHOED' | 'DOMAIN_BLOCKED' | 'SIGNIN_DETECTED' | 'FLOWS_DISABLED' | 'ORIGIN_MISMATCH';
    /** 1-based step number, when a step failed. */
    stepIndex?: number;
}

/** How to find an ignored element again if its `selector` stops matching. */
export interface IgnoreRuleStructuralFallback {
    id?: string;
    testId?: string;
    tagName: string;
    classes?: string[];
    landmark?: string;
}

/** A non-blocking warning on an ignore rule. */
export interface IgnoreRuleWarning {
    /** `expanded`: the ignored area grew more than 2.5x. `gained_money` / `gained_interactive`: it now holds a price, or a button or link. */
    kind: 'expanded' | 'gained_money' | 'gained_interactive';
    message: string;
    at: string;
}

/**
 * A saved per-page ignore rule: an area of one page whose changes are filtered out after the
 * diff. Rules never invalidate baselines. Read-only here; they are managed from the dashboard.
 */
export interface IgnoreRule {
    id: string;
    /** Normalized pathname, e.g. `/pricing` or `/`. */
    path: string;
    /** Verified CSS selector scoped to a single area on the page. */
    selector: string;
    /** Plain-English label. */
    label: string;
    structuralFallback: IgnoreRuleStructuralFallback;
    hadMoneyOrInteractive?: boolean;
    createdBy: string;
    createdAt: string;
    lastMatchedAt?: string;
    /** Consecutive runs where the rule matched no element on its page. */
    consecutiveMisses?: number;
    /** Area in CSS px² recorded when created or first matched. */
    baselineArea?: number;
    lastWarning?: IgnoreRuleWarning;
}

/** What a page's ignore rules did on one result. */
export interface ResultIgnoredSummary {
    /** Rules evaluated on this page. */
    activeRules: number;
    /** Changes dropped because they fell inside an ignored area. */
    ignoredChanges: number;
    matchedRuleIds: string[];
    unmatchedRuleIds: string[];
    warnings?: Array<{ ruleId: string; kind: IgnoreRuleWarning['kind']; message: string }>;
    ruleStats?: Record<string, { area: number; hasMoney: boolean; hasInteractive: boolean }>;
}

/**
 * A saved project as the API returns it.
 *
 * This is a read shape. To change a project, pass {@link ProjectConfigUpdate}
 * to updateProject() — the two differ, because gate credentials are written as
 * an {@link EnvGate} but read back only as a presence flag.
 */
/** What a production deploy changed, so the next scheduled run can clear those changes. */
export interface ReleaseNote {
    id: string;
    /** What the release changed. Shortened to 200 characters in responses. */
    text: string;
    commit?: string;
    deployedAt: string;
    receivedAt: string;
}

/** A page expected to gain content between scheduled runs. */
export interface ExpectedAddition {
    /** One page, exactly. Max 300 characters. Pricing, legal, security and account pages are refused. */
    path: string;
    /** What is expected there, 3-200 characters. */
    what: string;
}

/** What `addReleaseNote()` returns. */
export interface AddReleaseResponse {
    message: string;
    release: ReleaseNote;
    openReleaseCount: number;
}

/** What `JobHandle.cancel()` returns. */
export interface CancelJobResponse {
    jobId: string;
    status: 'FAILED';
    cancelledAt: string;
    message: string;
    /** Comparisons given back to your plan: pages neither finished nor being checked when the run was cancelled. */
    comparisonsReturned: number;
}

export interface ProjectConfig {
    name: string;
    testOrigin: string;
    baseOrigin?: string;
    sitemapUrl?: string;
    paths?: ProjectPath[];
    scans?: ProjectScan[];
    devices: string[];
    masks?: string[];
    /** CSS injected before screenshotting, to hide dynamic widgets. Max 4096 characters. */
    customCss?: string;
    /** `true` when capture loads Google Tag Manager (googletagmanager.com) while analytics beacons stay blocked. Absent means false. */
    allowTagManagers?: boolean;
    /** `low` when the project captures in low fidelity by default. Absent means high. */
    fidelity?: 'low';
    /** Presence flag only — the stored credential is never returned. */
    testAuth?: { configured: true };
    /** Presence flag only — the stored credential is never returned. */
    baseAuth?: { configured: true };
    /**
     * Extra HTTPS preview hostnames (or single-app wildcards such as `*.d123abc.amplifyapp.com`)
     * authorized to receive this project's `testAuth` credentials or `preCapture` flow.
     */
    allowedPreviewHosts?: string[];
    /** Pages captured in parallel, 1–20. Absent means the API's default of 4. */
    concurrency?: number;
    /** @deprecated Fed only the screenshot-reading AI, which DOM-engine results (2026-09-28 on) never reach. No longer in the dashboard. */
    aiPromptInstructions?: string;
    /** @deprecated DOM-engine results (2026-09-28 on) are summarised whenever they changed, so this floor only affects older results. */
    aiSummaryThreshold?: number;
    /**
     * `approved` (default): a person accepts a run and its captures become the baseline.
     * `rolling`: each completed managed run advances the pages whose changes match the intent,
     * and the rest wait for a person (see `approvalMode`).
     */
    baselinePolicy?: BaselinePolicy;
    /** `track` when this project approves changes without asking. Absent means `auto`. */
    approvalMode?: ApprovalMode;
    /** When `approvalMode` last changed. */
    approvalModeChangedAt?: string;
    /** Who last changed `approvalMode`: an email address, or the id of an API key. */
    approvalModeChangedBy?: string;
    /** Set when the project runs unattended. Absent means it only runs when triggered. */
    schedule?: ProjectSchedule;
    /**
     * The UTC hour, 0–23, at which a `daily` or `weekly` project runs — `3` is 03:00 UTC.
     * Absent means the slot anchors to whenever the first sweep picked the project up.
     */
    scheduleHourUtc?: number;
    /**
     * The API key recorded when the schedule was set; every scheduled run is attributed
     * to it. Absent if the schedule was set without an API key, in which case AI
     * summaries are skipped for those runs.
     */
    scheduleKeyId?: string;
    /**
     * When the owners were last told this project's scheduled run could not be started.
     * Keeps a lapsed plan from mailing them once an hour.
     */
    startFailureAlertedAt?: string;
    /** When the scheduler last started a run. The next run is due one interval after this. */
    lastScheduledRunAt?: string;
    /** The standing intent scheduled runs are judged against. Without this, open release notes or expected additions, scheduled runs are not judged. */
    intent?: string;
    /** Open release notes, newest first, text shortened to 200 characters. The next scheduled run is judged against them. Absent when there are none. */
    releaseNotes?: ReleaseNote[];
    /** Pages expected to gain content between scheduled runs. Absent when unset. */
    expectedAdditions?: ExpectedAddition[];
    /**
     * Which environment `testOrigin` is: "production", "staging", "preview", "development",
     * or the team's own word. A label only, shown in emails, the dashboard and MCP; never
     * resets baselines. Absent when unset.
     */
    environment?: string;
    /** Live-vs-live projects only: which environment `baseOrigin` is. */
    baseEnvironment?: string;
    /**
     * Email recipients for this project's alerts (up to 10). Absent means alerts go to the
     * organization's owners.
     */
    alertRecipients?: string[];
    /** Addresses that opted out of this project's alerts, as normalized email → ISO timestamp. Absent when none have. */
    unsubscribedAlertRecipients?: Record<string, string>;
    /** Per-page post-diff ignore rules. At most 5 per page and 20 per project. Absent when none. */
    ignoreRules?: IgnoreRule[];
    /** Steps run before each page is captured. Absent when the project has no flow. */
    preCapture?: PreCaptureFlow;
    /** Identifies the stored flow; changes when a step changes. Absent when the project has no flow. */
    flowVersion?: string;
    /** The names and update times of the project's pre-capture secrets. Values are write-only and never returned. */
    secrets?: SecretSummary[];
    createdAt: string;
    updatedAt: string;
    lastRunAt?: string;
    lastJobId?: string;
    baselineVersion?: string;
    baselineInvalidatedAt?: string;
}

/**
 * What updateProject() returns: the saved config plus whether this patch
 * discarded the stored baselines, so a caller does not have to re-derive that
 * from which fields they sent. Never true on a create.
 */
export interface ProjectUpdateResult extends ProjectConfig {
    baselinesInvalidated: boolean;
}

/**
 * The fields updateProject() accepts.
 *
 * Changing anything that decides what a capture looks like — testOrigin,
 * baseOrigin, sitemapUrl, paths, scans, devices, masks, customCss, or a gate
 * credential — invalidates the stored baselines, and the next run re-captures
 * them instead of comparing. Everything else leaves baselines alone.
 * Re-sending an identical value is not a change.
 */
export interface ProjectConfigUpdate {
    testOrigin?: string;
    baseOrigin?: string;
    sitemapUrl?: string;
    paths?: ProjectPath[];
    scans?: ProjectScan[];
    devices?: string[];
    masks?: string[];
    /** Max 4096 characters. */
    customCss?: string;
    /**
     * Load Google Tag Manager (googletagmanager.com) during capture while analytics beacons
     * stay blocked. `false` clears it. Changing it invalidates the stored baselines.
     */
    allowTagManagers?: boolean;
    /**
     * The fidelity this project's runs capture at unless a run says otherwise. `high`
     * (default) clears it. `low` needs the project's `baseOrigin`. Low fidelity stores no
     * baseline, so changing it invalidates nothing.
     */
    fidelity?: 'low' | 'high';
    /** Credentials for the test origin's environment gate. Pass null to clear. */
    testAuth?: EnvGate | null;
    /** Credentials for the base origin's environment gate. Pass null to clear. */
    baseAuth?: EnvGate | null;
    /**
     * Extra HTTPS preview hostnames (or single-app wildcards such as `*.d123abc.amplifyapp.com`)
     * authorized to receive the stored `testAuth` credentials or `preCapture` flow. Pass null or
     * an empty array to clear. Does not invalidate baselines.
     */
    allowedPreviewHosts?: string[] | null;
    /**
     * Who gets this project's alert emails: any valid addresses, up to 10, trimmed, lower-cased
     * and de-duplicated. Pass null or an empty array to fall back to the organization's owners.
     * Does not invalidate baselines.
     */
    alertRecipients?: string[] | null;
    /**
     * Pages expected to gain content between scheduled runs, up to 20. New content on such a page,
     * and its own entry in a menu there, can be cleared without a person; a removal, an edit to
     * older content, a price or a form still needs one. Replaces the whole list; pass null or an
     * empty array to clear. Does not invalidate baselines.
     */
    expectedAdditions?: ExpectedAddition[] | null;
    /** Addresses to turn alerts back on for after they unsubscribed (see `ProjectConfig.unsubscribedAlertRecipients`). */
    resubscribeAlertRecipients?: string[];
    /**
     * Pages captured in parallel, 1–20. Rejected outside that range. Leave it unset to
     * take the API's default of 4 — the load lands on the site being captured.
     */
    concurrency?: number;
    /** @deprecated Fed only the screenshot-reading AI, which DOM-engine results (2026-09-28 on) never reach. No longer in the dashboard. Max 1000 characters. */
    aiPromptInstructions?: string;
    /** @deprecated DOM-engine results (2026-09-28 on) are summarised whenever they changed, so this floor only affects older results. */
    aiSummaryThreshold?: number;
    baselinePolicy?: BaselinePolicy;
    /**
     * What to do when a watched live site changes. `auto` (default): approve the changes the
     * intent expects and ask a person about the rest. `track`: approve changes without asking, and
     * email about the ones that weren't expected. Both always ask a person about pricing changes
     * and pages that return an error (4xx or 5xx). Needs `baselinePolicy: 'rolling'` and no
     * `baseOrigin`, else 400. A dashboard member gets 403. Goes back to `auto` when the project
     * stops being rolling. Does not invalidate baselines.
     */
    approvalMode?: ApprovalMode;
    /**
     * Run this project unattended at this frequency. Requires `baselinePolicy: 'rolling'`
     * on a managed project — the API rejects the combination without it, because on the
     * approved policy an unapproved change is re-reported on every subsequent run.
     * Live-vs-live projects store no baseline and are exempt. Pass null to remove.
     *
     * Without `scheduleHourUtc` the first run starts at the next hourly sweep and the
     * cadence anchors to it.
     */
    schedule?: ProjectSchedule | null;
    /**
     * Pin a `daily` or `weekly` schedule to this UTC hour, 0–23 — `3` means 03:00 UTC.
     * The first run waits for the hour too, rather than firing immediately and settling
     * into the hour from the following day. Hours only, because the scheduler sweeps once
     * an hour; UTC only, because RegressionBot has no timezone to convert from.
     *
     * Rejected if the project has no schedule to apply it to — either one already set, or
     * one sent in the same update. Clearing the schedule with
     * `schedule: null` clears this too, so re-enabling later cannot resurrect an hour
     * nobody asked for on that run. Pass null to clear it on its own.
     *
     * A missed slot waits for the next one rather than catching up.
     */
    scheduleHourUtc?: number | null;
    /**
     * The API key the scheduled runs are attributed to. Ignored when the request itself
     * carries an API key — that key is recorded instead. Required, and checked against the
     * organisation's keys, when a schedule is set by a caller holding no key (the dashboard).
     */
    scheduleKeyId?: string;
    /**
     * A standing intent for scheduled runs, which have no PR to draw one from. Say what the
     * pages are expected to do between checks and what must not change; every scheduled run
     * is judged against it. Without one a scheduled run reports
     * `intentAssessment.decision: 'not_judged'`. Runs started by a caller are never judged
     * against it. Trimmed; pass null or an empty string to remove. Does not invalidate
     * baselines. Max 1000 characters.
     */
    intent?: string | null;
    /**
     * Which environment `testOrigin` is: production, staging, preview, development, or your
     * own word (1-24 letters, digits, spaces, hyphens; stored lower-case). A label only:
     * never resets baselines and never changes a run. Pass null or an empty string to remove.
     */
    environment?: string | null;
    /** Live-vs-live projects only, which environment `baseOrigin` is. Same rules as `environment`. */
    baseEnvironment?: string | null;
    /**
     * Steps to run before each page is captured, such as signing in. Pass null to remove.
     * Needs an org admin and a stage where flows are enabled. Changing a step resets baselines;
     * re-sending the same flow does not. Secrets are set through a one-time link, never here.
     */
    preCapture?: PreCaptureFlow | null;
}

export interface VRConfig {
    apiKey?: string;
    apiUrl?: string;
}

export interface Viewport {
    width: number;
    height: number;
}

export const Viewports = {
    DESKTOP: { width: 1920, height: 1080 },
    LAPTOP: { width: 1366, height: 768 },
    TABLET: { width: 768, height: 1024 },
    MOBILE: { width: 375, height: 667 }
} as const;

export type VerdictDecision = 'intentional' | 'bug' | 'noise' | 'needs_review';

/** How one labelled region of a diff was judged against the run's stated intent. */
export interface RegionVerdict {
    decision: VerdictDecision;
    /** 0–1. */
    confidence: number;
    reasoning: string;
}

/**
 * How one page's change measures against the intent the run was given. Present only when the
 * job carried a {@link RunContext}. A verdict is a recommendation: {@link Job.approve} and
 * rejecting remain the only actions that move a baseline.
 */
export interface ResultVerdict {
    decision: VerdictDecision;
    /** The confidence in the decision, 0–1. */
    minConfidence: number;
    /** One sentence saying why. */
    reasoning?: string;
    /**
     * For `intentional` only: the words of the intent, quoted verbatim, that name this change.
     * An intentional verdict whose quoted words are not in the intent is downgraded to
     * `needs_review` before it is stored.
     */
    coveredBy?: string;
    /**
     * The id of the standing intent that covers this change (for example `standing` or
     * `expected-changes`), on an intentional verdict that one covers. Always present on a
     * verdict: null when no standing intent covered the page.
     */
    coversIntentId?: string | null;
    /**
     * On an intentional verdict from a scheduled run: the release notes and expected additions
     * that cleared the page's changes. Absent when neither did.
     */
    clearedBy?: Array<{
        kind: 'release' | 'addition';
        /** The release note's id, for kind `release`. */
        id?: string;
        /** The release's commit, when its note gave one. */
        commit?: string;
        /** When the release went live, for kind `release`. */
        deployedAt?: string;
        /** The page the addition was expected on, for kind `addition`. */
        path?: string;
        /** What was expected there, for kind `addition`. */
        what?: string;
    }>;
    /**
     * Present when this exact change was already decided in an earlier run of the same preview
     * (see `RunContext.pullRequest`), so it was not judged again. Rejecting the page ends it.
     */
    carriedFrom?: {
        /** The run where it was decided. */
        jobId: string;
        /** `approval` when someone approved it there; `verdict` when it was judged there. */
        by: 'approval' | 'verdict';
        at: string;
    };
    /** When the decision was made. */
    judgedAt?: string;
    /** @deprecated Equal to `minConfidence`. Kept for older clients. */
    avgConfidence: number;
    /** @deprecated Always empty. Kept for older clients. */
    regions: Record<string, RegionVerdict>;
    /**
     * What the judgement was made from.
     *
     * `measured` — the exact edits from the document diff were in front of the model.
     * `described` — only a generated sentence about the change was, because the DOM engine
     * could not run on that page. Absent on the vision path, which reads the images.
     *
     * Worth more than the confidence numbers when deciding how much weight to give a
     * verdict: a `described` one was reached without seeing what actually changed.
     */
    basis?: 'measured' | 'described';
}

/**
 * The kinds of change the document diff reports.
 *
 * `move` and `move-with-edit` are distinguished because an element that only shifted is
 * usually a knock-on effect, while one that shifted *and* changed is usually the cause.
 * `sticky-reposition` is a move of a positioned element, and `reflow-displacement` is
 * content pushed by a change elsewhere — both are consequences, not edits.
 */
export type ChangeType =
    | 'text-edit'
    | 'insert'
    | 'delete'
    | 'style-only'
    | 'image-change'
    | 'move'
    | 'move-with-edit'
    | 'sticky-reposition'
    | 'reflow-displacement'
    /** A reader-facing attribute changed (a link target, alt text, an aria-label). See `Change.attributes`. */
    | 'attribute-edit'
    /** A web font failed to load for this capture. */
    | 'font-failed'
    /**
     * The six metadata types: the page's head or its structured data changed while nothing
     * visible moved — a title edited, a canonical rewritten, a JSON-LD block dropped. They
     * carry no `box`, because they paint nothing; `element` names the field instead
     * (`title`, `meta[description]`, `link[rel=canonical]`, `ld+json[FAQPage]`).
     */
    | 'meta-edit'
    | 'meta-insert'
    | 'meta-delete'
    | 'schema-edit'
    | 'schema-insert'
    | 'schema-delete'
    /** A JSON-LD block was too large or unparseable and was not compared. */
    | 'schema-skip';

/** One changed CSS property, as `[from, to]`. */
export type StyleDelta = [from: string, to: string];

/** A rectangle in the capture, in CSS pixels. See {@link Change.box}. */
export interface ChangeBox {
    x: number;
    y: number;
    w: number;
    h: number;
}

/**
 * One change on a page, computed by diffing the two documents rather than described by a
 * model. This is the exact answer to "what changed" — read it before the prose summary.
 */
export interface Change {
    type: ChangeType;
    /**
     * Tag name only, lowercase, e.g. `div` — not a CSS selector and not unique on the page.
     * For a metadata type, the field that changed instead.
     */
    element: string;
    /** Innermost landmark the element sits in: footer, header, nav, aside or main. Absent when none. */
    region?: string;
    /**
     * The text before the edit. Absent on an insert.
     *
     * Clipped to 200 characters. A long passage with one edit deep inside it is quoted from
     * where the two sides diverge, with a leading `…`, so `before` and `after` always show
     * the words that changed rather than a shared opening that hides them.
     */
    before?: string;
    /** The text after the edit. Absent on a delete. Clipped the same way as `before`. */
    after?: string;
    /**
     * On a change with no words of its own (`style-only`, `attribute-edit`, `image-change`):
     * what a reader calls the element, its text or an image's alt text, up to 40 characters
     * ("Apply now"). Absent on a large element such as a section, whose text would not name
     * it, and when the page's changes left no room in the field's size budget: a label never
     * displaces a change.
     */
    label?: string;
    /** On a move, or on new content whose text is cut short here: true when the element's
     *  text carries money or a price, however long the text. A move has no before/after, so
     *  this is how a moved plan card or pricing row is told from layout. */
    hasMoney?: boolean;
    /** On a move: true when the element's subtree holds a link, button or form control
     *  (a, button, input, select, textarea), so a moved list item or wrapper around one
     *  is told from layout. */
    hasInteractive?: boolean;
    /**
     * Present when this change put one element over another: a sentence naming both, e.g.
     * `The text "Free delivery" now overlaps the button "Add to cart".` Quote it before the
     * style values. Absent does not prove that nothing overlaps: elements added in this run,
     * and fixed or sticky ones, are not checked.
     */
    overlap?: string;
    /**
     * Present when this color change took text from readable to under 3 to 1 contrast: a
     * sentence naming the text, e.g. `The text "Buy now" is now hard to read against its
     * background (contrast 1.1 to 1, was 8.2 to 1).` Quote it before the style values. Absent
     * does not prove that text is readable: icons, and text over an image or gradient, are
     * not checked.
     */
    lowContrast?: string;
    /** Changed computed styles, keyed by CSS property name. */
    style?: Record<string, StyleDelta>;
    /**
     * On an `attribute-edit`: each changed reader-facing attribute (href, alt, title,
     * aria-label, placeholder, role, type, value) as name to [before, after]. A same-origin
     * link is compared as its path, so a preview's own host is not a change. The key `tag`, on
     * its own, means only the element's HTML tag changed (`h1` to `p`): same words, place,
     * size and styles.
     */
    attributes?: Record<string, StyleDelta>;
    /** True on a tag change that left the page with no `h1`. Such a page is held for a person; any other tag change alone is not. */
    lostMainHeading?: boolean;
    /**
     * Present as `"date"` when every changed word belongs to a date or time ("Sep 17" to
     * "Sep 23", "3 hours ago"). The edit is reported but does not count toward the page
     * having changed, so a page can list one and still read unchanged. Numbers, prices and
     * percentages are never labelled this way.
     */
    valueOnly?: 'date';
    /**
     * Where it sits in the current capture.
     *
     * CSS pixels, which equal image pixels here because captures pin `deviceScaleFactor`
     * to 1, and measured from the top-left of the **full-page** capture rather than the
     * viewport — so it indexes straight into `currentUrl` with no scroll offset to add.
     *
     * Absent on a delete, and absent whenever the element's position cannot be trusted:
     * an out-of-flow element reports a viewport-relative rect that would point at empty
     * space in a full-page image, so the box is omitted rather than sent wrong. Always
     * absent on the metadata types and on a {@link Change.collapsed} change, which paint
     * nothing. A filter written as `c.box && c.box.y < N` silently drops all of those.
     */
    box?: ChangeBox;
    /**
     * Present and true when the element sits inside a closed `<details>`. The browser lays
     * such content out but never paints it, so the change is real and in the document while
     * nothing in either capture shows it — an edited FAQ answer nobody expanded. Say
     * "inside a collapsed section" when reporting it; a reader sent to the screenshot will
     * not find it there.
     */
    collapsed?: boolean;
    /**
     * Where it was in the baseline, in the same coordinate space, present only when it
     * differs from `box` in position or size. Subtract for the move vector
     * (`box.x - boxBefore.x`); compare `w`/`h` for a resize.
     */
    boxBefore?: ChangeBox;
}

export interface RegressionbotSummaryItem {
    /** Region letter (A, B, C…), or an empty string for a whole-page change. */
    label: string;
    /** Single-sentence description of what changed in that region. */
    text: string;
    /** @deprecated Never set on current results. To be removed after 2026-10-28. */
    verdict?: RegionVerdict;
}

/**
 * Result for a single URL + device comparison.
 *
 * Returned by getStatus() and, split across `regressions`/`matches`, by
 * getSummary(). Both endpoints pre-sign the image URLs; a URL is null when
 * that image does not exist for this result (no baseline yet, no diff, …).
 */
export interface PageResult {
    url: string;
    /** Whether the capture and comparison succeeded. `FLOW_FAILED`: the project's pre-capture flow failed before this page could be captured. */
    status: 'SUCCESS' | 'ERROR' | 'FLOW_FAILED';
    /**
     * `low` on a low-fidelity result: no screenshot was taken, and only content changes
     * count. `currentUrl` and `baselineUrl` are pictures drawn from the page copies on a
     * changed page, and null otherwise. Absent means high.
     */
    fidelity?: 'low';
    /** Device variant tested (e.g. "Desktop Chrome", "iPhone 12"). */
    variantName: string;
    /**
     * Whether this page is considered changed. Read this rather than deriving it from
     * `diffPercentage` — it is the same rule the API uses to split `regressions` from
     * `matches`, and a text edit that moved no pixels is changed at 0.00%.
     *
     * Required, not optional: both endpoints compute it on every result rather than
     * copying it from storage, so it cannot be missing from a response. The SDK targets
     * the hosted API at api.regressionbot.com, so there is no older deployment that
     * could omit it.
     */
    changed: boolean;
    /**
     * Set when the document diff found a content change. Present only when true, and the
     * reason a page can be `changed` at a `diffPercentage` of 0.
     */
    contentChanged?: true;
    /**
     * Present and true when the head or structured data changed while nothing visible
     * moved. There is nothing to see in the images for these; read `changes`. Absent on a
     * page whose baseline predates metadata capture, which is silence rather than "no".
     */
    metadataChanged?: true;
    /**
     * Present when a price, a plan's number or the content of a pricing page changed. On a run
     * with an intent such a page always waits for a person, whatever its verdict.
     */
    priceChanged?: true;
    /**
     * With `priceChanged`: the prices that changed, e.g. `$9 → $19` or `added $49`. At most
     * three; absent when only words changed on a pricing page.
     */
    priceQuotes?: string[];
    /**
     * Which group this page's change belongs to — `structural`, `edited`, `metadata`,
     * `unmeasured`, `date` or `cosmetic` — so a caller can filter a run to one kind of
     * change without re-deriving the rule. The same value the digest email groups on.
     * Present only on a page that counts as a change. `metadata` includes a page where
     * only a link's address changed. `unmeasured` and `date` occur only on results from before
     * 2026-09-28.
     */
    changeGroup?: 'structural' | 'edited' | 'metadata' | 'unmeasured' | 'date' | 'cosmetic';
    /**
     * Percentage of pixels that differed from the baseline. Not a change test on its own:
     * 0 does not mean identical — see `changed`.
     */
    diffPercentage: number;
    /**
     * @deprecated Deprecated 2026-09-29. 100 minus `diffPercentage`; it no longer measures
     * how alike two pictures look. Kept for existing callers. Read `changed` and `changes`.
     */
    visualMatchScore: number;
    /** True when this capture became a baseline because none existed to compare against. */
    isNewBaseline: boolean;
    /**
     * True when the base answered 404/410 while the head loaded: a new page, not a failure and
     * not a regression. Absent otherwise. Needs API 2.10.0 or later.
     */
    isNewPage?: boolean;
    /**
     * HTTP status the page under test answered with. A site can serve a styled error page that
     * looks loaded: this is how to tell. Absent on results from before 2026-12-23.
     */
    testHttpStatus?: number;
    /** HTTP status the base answered with. Only on a run with a `baseOrigin`. */
    baseHttpStatus?: number;
    /** Why the capture or comparison failed. Present when status is ERROR. */
    errorMessage?: string;
    /** Plain-English description of what visually changed, generated by RegressionBot. */
    regressionbotSummary?: RegressionbotSummaryItem[];
    /**
     * Whether the change was judged intentional, a bug, or noise. Only produced when
     * the run carried a {@link RunContext}, and only once summaryStatus is COMPLETE.
     */
    verdict?: ResultVerdict;
    /**
     * Where this page stands with the verdict, including why it has none: `failed` with
     * `reason: 'timeout'` is a different thing from `not_judged` or `pending`. Present only on
     * a regression from `getSummary()` — never on a match, and never on a result from
     * `getStatus()`. Needs API 2.10.0 or later.
     */
    assessment?: ResultAssessment;
    /** A person's Approve or Reject on this page, written by {@link Job.approve} or the dashboard. */
    triageStatus?: 'PENDING' | 'APPROVING' | 'APPROVED' | 'REJECTED';
    triagedAt?: string;
    triagedBy?: string;
    /** The verdict's decision at the moment of the click; null when the page had none. */
    triagedVerdict?: VerdictDecision | null;
    /**
     * How the decision was made. `page`: this page was decided itself. `bulk`: it was approved with
     * the whole job or through `where`, so nobody may have looked at it. `auto`: a preview run was
     * approved automatically. Absent on decisions made before 2026-12-21.
     */
    triagedVia?: 'page' | 'bulk' | 'auto';
    /** Optional, from the person, when their action disagreed with the verdict. */
    triageNote?: string;
    /**
     * The exact edits the engine computed from the two documents — element, text before,
     * text after, changed styles. Absent when the DOM comparison could not run on the page,
     * which is not the same as nothing having changed.
     *
     * Prefer this over `regressionbotSummary`: it is measured rather than described, so it
     * carries no confidence and can be quoted directly.
     *
     * Truncated on a busy page: at most 40 changes, and fewer if they would exceed the
     * API's 8 KB budget for this field. Treat the list as the most significant changes,
     * not necessarily all of them.
     */
    changes?: Change[];
    /** @deprecated Dropped 2026-09-28; already never set before that. Use `changes` instead. */
    elementsChanged?: string[];
    /**
     * @deprecated Only on results from before 2026-09-28, when the pixel engine compared a
     * page without its DOM. To be removed after 2026-10-28, when the last of those expire.
     * The result is a plain pixel diff with no semantic change types, so treat its
     * classifications as absent rather than as "nothing structural changed".
     */
    domAssistSkipReason?: string;
    /** Pre-signed URL for the stored baseline screenshot. */
    baselineUrl: string | null;
    /** Pre-signed URL for the newly captured screenshot. */
    currentUrl: string | null;
    /**
     * The page's inspect link. Fetched, it returns the side-by-side annotated diff image;
     * opened in a browser it goes to the inspect view. Null for an unchanged page.
     *
     * A page that changed with no changed pixels — a text edit inside a collapsed section,
     * a metadata change — has no diff image, so this is the current capture's link instead
     * and equals `currentUrl`. It still opens the inspect view with the document diff.
     */
    diffUrl: string | null;
    /** What this page's ignore rules did. Absent when the page has no rules. */
    ignoredSummary?: ResultIgnoredSummary;
    /** Number of active ignore rules evaluated on this page. */
    ignoredAreasCount?: number;
}

export interface JobProgress {
    total: number;
    completed: number;
    percent: string;
}

/** Progress of the asynchronous AI summary pass. */
export type SummaryStatus = 'PENDING' | 'PROCESSING' | 'COMPLETE' | 'FAILED';

/**
 * What a run was charged and where the month stands. Comparisons are metered per UTC calendar
 * month, and a run costs its unique paths times its devices (a live-vs-live run is not
 * doubled). Present when the meter could be read. Needs API 2.10.0 or later.
 */
export interface UsageBlock {
    /** Comparisons charged to this run. 0 when the run was never metered. */
    charged: number;
    /** Comparisons used this month, or, on the free trial, used of the 500-comparison trial window. */
    usedThisPeriod: number;
    /** The plan's monthly limit, applied to this month's used count even after a mid-month plan change. */
    limit: number;
    /** First instant of the current UTC month. */
    periodStart: string;
    /** First instant of the next UTC month, when the meter resets. */
    periodEnd: string;
}

/**
 * The 402 body for a run that does not fit the allowance: no jobId is returned, nothing is
 * charged and nothing starts. `run()`/`runProject()` still throw a plain `Error` whose message
 * is this JSON; exported here for callers that want to parse it themselves.
 */
export interface QuotaExceededBody {
    error: string;
    used: number;
    limit: number;
    requested: number;
    periodEnd: string | null;
    window?: 'trial' | 'month';
}

export interface JobStatus {
    jobId: string;
    /** The project's pre-capture flow version when the run started. Absent when the project has no flow. */
    flowVersion?: string;
    /** Present when the run failed because its pre-capture flow did. */
    flowFailure?: FlowFailure;
    /** Present when the usage meter could be read. Needs API 2.10.0 or later. */
    usage?: UsageBlock;
    /** The project's environment when the run started. A label only. Absent when the project has none. */
    environment?: string;
    /** Live-vs-live runs only: the environment of the base origin. Absent otherwise. */
    baseEnvironment?: string;
    /**
     * Terminal states are COMPLETED, APPROVED, RESOLVED and FAILED. APPROVED means every page
     * carrying a diff was approved; RESOLVED means they were all decided and at least one was
     * rejected. RESOLVED was missing here, and waitForCompletion polled past it forever.
     */
    status: 'INITIALIZING' | 'PROCESSING' | 'FINISHING' | 'SUMMARIZING' | 'COMPLETED' | 'APPROVED' | 'RESOLVED' | 'FAILED';
    /**
     * PENDING means not yet started, COMPLETE that regressionbotSummary is populated
     * (or that nothing needed one). Poll until COMPLETE before reading summaries.
     */
    summaryStatus: SummaryStatus;
    error: string | null;
    /** Pages that failed to capture or compare, once counted. */
    errorCount?: number;
    progress: JobProgress;
    /** The project whose configuration this run used, when it had one. */
    project?: string;
    /** The origin that was captured as "current". */
    origin?: string;
    /** The second origin, captured as the comparison. Present only in live-vs-live mode. */
    baseOrigin?: string;
    executionTime: number;
    createdAt: string;
    /** Whether the run carried an intent. Without one no page gets a verdict. Always computed. */
    intentProvided: boolean;
    /** Only on a run with no intent: why no page was judged and what to do next. `url` is the project's standing intent field, when adding one is the next step. */
    notJudged?: { text: string; url?: string };
    /** When the run was cancelled. Its status is `FAILED`. Absent otherwise. */
    cancelledAt?: string;
    /** How a rolling project's own approval of this run went. Absent until it has happened. */
    approval?: JobApproval;
    /**
     * Whether approving a changed page would replace a stored baseline. False for a preview, a
     * low-fidelity run, or a run with no baseline version. Absent until the run finishes, when
     * nothing changed, or when the project could not be read.
     */
    approvalUpdatesBaseline?: boolean;
    /** Present when pages answered with an error status on both sides, so error pages were compared. Quote it with a quiet result. */
    errorPageNote?: string;
    /** The AI summary of the whole run, as on {@link JobSummary}. Null until the run finishes, and when none was written. */
    runSummary?: string | null;
    /** The same summary as a list, one short sentence per change. Null exactly when `runSummary` is. */
    runSummaryPoints?: string[] | null;
    /** Whether this run compared two live origins or one origin against a stored baseline. */
    comparisonMode?: 'live-vs-live' | 'managed';
    /** `low` on a low-fidelity run. Absent means high. */
    fidelity?: 'low';
    /** On a low-fidelity run: what it compared and what it did not look at. Quote it with a quiet result. */
    scopeNote?: string;
    /** Page-checks the run made, and how many finished. Mirrors `progress`. */
    totalUrls?: number;
    completedCount?: number;
    /** The intent this run was given, echoed back. Absent when it had none. */
    runContext?: RunContext;
    /** Ignored areas across the checked pages in this run, counted once each. */
    ignoredAreasCount?: number;
    /** Partial or complete results. Fills in as workers finish. */
    results: PageResult[];
}

export interface JobSummary {
    jobId: string;
    /** The project's pre-capture flow version when the run started. Absent when the project has no flow. */
    flowVersion?: string;
    /** Present when the run failed because its pre-capture flow did. */
    flowFailure?: FlowFailure;
    /** Present when the usage meter could be read. Needs API 2.10.0 or later. */
    usage?: UsageBlock;
    /** The project's environment when the run started. A label only. Absent when the project has none. */
    environment?: string;
    /** Live-vs-live runs only: the environment of the base origin. Absent otherwise. */
    baseEnvironment?: string;
    /** `low` on a low-fidelity run. Absent means high. */
    fidelity?: 'low';
    /** On a low-fidelity run: what it compared and what it did not look at. Quote it with a quiet result. */
    scopeNote?: string;
    /** Present when pages answered with an error status on both sides, so error pages were compared. Quote it with a quiet result. */
    errorPageNote?: string;
    /** getSummary() throws until the job reaches one of these. */
    status: 'COMPLETED' | 'APPROVED' | 'RESOLVED' | 'FAILED';
    summaryStatus: SummaryStatus;
    error: string | null;
    totalUrls: number;
    completedCount: number;
    /**
     * @deprecated Deprecated 2026-09-29. 100 minus the average `diffPercentage` over the
     * job's pages, an errored page counting as 100: not a similarity score. Kept for
     * existing callers. Read `regressionCount` and each regression's `changes`.
     */
    overallScore: number;
    executionTime: number;
    regressionCount: number;
    matchCount: number;
    newBaselineCount: number;
    /**
     * Pages the base answered 404/410 for while the head loaded: new, nothing to compare. Not
     * counted as a regression or an error. Needs API 2.10.0 or later.
     */
    newPageCount: number;
    errorCount: number;
    /** Ignored areas across the checked pages in this run, counted once each. */
    ignoredAreasCount?: number;
    /** Pages where a visual regression was detected. */
    regressions: PageResult[];
    /** Pages that matched the baseline. */
    matches: PageResult[];
    /** Pages captured for the first time — no baseline existed to compare against. */
    newBaselines: Array<{ url: string; variantName: string }>;
    /**
     * Pages that exist only on the head (base answered 404/410 while the head loaded): new,
     * nothing to compare, not an error. Clients that ignore this field see those pages in no
     * list, as before they existed. Needs API 2.10.0 or later.
     */
    newPages: Array<{ url: string; variantName: string; note: string; testHttpStatus?: number; baseHttpStatus?: number }>;
    /** Pages that failed to capture or compare. */
    errors: Array<{ url: string; variantName: string; errorMessage: string }>;
    /**
     * An AI summary of the whole run as one paragraph, written once when the run finished
     * from the exact edits in `regressions`. Null when nothing changed or none could be
     * written. The changes are the record; this is a reading of them.
     */
    runSummary: string | null;
    /**
     * The same summary as a list: one short sentence per change, at most four, the change
     * on the most pages first. This is what opens the scheduled-run email and the
     * dashboard's run view. Null exactly when `runSummary` is. A run summarized before this
     * field existed has one point, its paragraph.
     */
    runSummaryPoints: string[] | null;
    /** Whole-job roll-up of how the changes line up with the run's stated intent. */
    intentAssessment: IntentAssessment;
    /** How a rolling project's own approval of this run went. Absent until it has happened. */
    approval?: JobApproval;
    /**
     * Whether approving a changed page would replace a stored baseline. False for a preview, a
     * low-fidelity run, or a run with no baseline version. Absent until the run finishes, when
     * nothing changed, or when the project could not be read.
     */
    approvalUpdatesBaseline?: boolean;
    /** The intent this run was given, echoed back. */
    runContext?: RunContext;
    /**
     * Edits that appear on two or more of the changed pages, each listed once with the pages
     * it reaches. Empty when no edit repeats. `regressions[].changes` stays the full per-page
     * record. Not yet in the API's published openapi.yaml schema; this doc comment is taken
     * from the API's own JSDoc instead. Needs API 2.10.0 or later.
     */
    changeClusters: ChangeCluster[];
    /**
     * Which paths the run checked, from where, and whether that was all it was asked to check.
     * Not yet in the API's published openapi.yaml schema; this doc comment is taken from the
     * API's own JSDoc instead.
     */
    pathCoverage?: PathCoverage;
}

/**
 * Which pages a run covered and why. `partial` is the part a caller must not miss: the run did
 * not look at the whole site, so a clean result is not "nothing else broke".
 */
export interface PathCoverage {
    /** `paths`: the caller listed them. `sitemap`: read from the sitemap. `fallback`: nothing
     * usable was given or found, so only "/". */
    source: 'paths' | 'sitemap' | 'fallback';
    checkedPaths: string[];
    /** Sitemap paths the scans matched before the scan limit; absent when no sitemap was read. */
    totalDiscovered?: number;
    truncatedByLimit: boolean;
    /** The run did not check the whole of what it was asked to (fallback, unreadable sitemap,
     * scan limit). */
    partial: boolean;
    reason?: string;
    sitemapUrl?: string;
}

export interface ChangeClusterPage {
    url: string;
    variantName: string;
    diffUrl: string | null;
}

/** The same edit repeated on two or more changed pages, listed once with every page it reaches. */
export interface ChangeCluster {
    /** Stable for the same edit: a hash of its element, type, before/after text and styles. */
    id: string;
    /** The shared edit, as it appears in each page's `changes` (without its per-page box). */
    change: Omit<Change, 'box'>;
    pageCount: number;
    pages: ChangeClusterPage[];
    /**
     * How the pages carrying this edit were judged, decision → count. A page's verdict covers
     * all its edits, so this is a count by page, not a verdict on the edit alone.
     */
    pageVerdicts: Record<string, number>;
}

/**
 * What a run is testing. Supplying it lets RegressionBot judge each change as
 * intentional, a bug, or noise, rather than just reporting that pixels moved.
 */
export interface RunContext {
    /** Short description of what this run is testing. */
    changeDescription?: string;
    gitCommitSha?: string;
    /** Git commit subject line. */
    gitCommitMessage?: string;
    prTitle?: string;
    /** Markdown. Truncated to 2000 characters by the API. */
    prDescription?: string;
    /**
     * The pull request this run checks, max 200 characters. Send the same value on every push: a
     * change that was approved, or judged intentional or noise, in an earlier run of the same
     * project and pull request keeps that decision while it stays exactly the same; anything
     * different is judged again. Without it, runs of the same testOrigin and baseOrigin are matched.
     */
    pullRequest?: string;
    /** Explicit list of expected visual changes. */
    expectedChanges?: string[];
    /** Files or component names changed. */
    scope?: string[];
}

export interface IntentAssessment {
    /**
     * The one field a CI step reads. `fail`: a page contradicts the intent. `review`: a page
     * needs a person, or was never assessed. `pass`: every changed page is accounted for.
     * `not_judged`: the run carried no intent, so nothing was assessed.
     */
    decision: 'pass' | 'review' | 'fail' | 'not_judged';
    /** False when the run carried no RunContext, in which case the counts are all zero. */
    intentProvided: boolean;
    bugCount: number;
    intentionalCount: number;
    noiseCount: number;
    needsReviewCount: number;
    /** True when every regression is accounted for by the stated intent. */
    allAccountedFor: boolean;
    /** One line summarising the job, safe to print straight into CI output. */
    summary: string;
    /**
     * Every condition behind `decision`, worst first; empty on a clean pass. Tells a review
     * caused by a page that needs a person from one caused by pages that failed or were never
     * assessed. `partial_coverage` means the checked pages were clean but the run covered only
     * part of the site (for example a sitemap that could not be read or hit the page cap), so a
     * would-be pass became a review. Needs API 2.10.0 or later.
     */
    reasons?: GateReason[];
    /**
     * Present when `reasons` has `intended_change_not_found`: each `expectedChanges` item the
     * run did not show, or the intent's own words when it listed none. The decision is
     * `review`, never `pass`.
     */
    missingExpectedChanges?: string[];
    /**
     * Present when `reasons` has `schema_not_compared`: each JSON-LD block that was too large
     * or unparseable and was not compared, named like `ld+json[3] too_large`. The decision is
     * `review`, never `pass`.
     */
    schemaNotCompared?: string[];
    /** What the run compared and how much of it the verdict covers. Needs API 2.10.0 or later. */
    coverage?: RunCoverage;
}

/** Every condition {@link IntentAssessment.decision} can be built from, worst first. */
export type GateReason =
    | 'no_intent'
    | 'nothing_compared'
    /** Most or all base routes returned 404/410, so the worker skipped comparison (SPA or a dead base). */
    | 'not_compared'
    /** A JSON-LD block was too large or unparseable, so schema was not compared. See
     *  {@link IntentAssessment.schemaNotCompared}. */
    | 'schema_not_compared'
    | 'bug'
    | 'needs_review'
    /** An intent expecting a visible change (`expectedChanges`, or text that is not an explicit
     * "no visual change") did not show it — zero diffs and all-noise runs included. See
     * {@link IntentAssessment.missingExpectedChanges}. */
    | 'intended_change_not_found'
    | 'assessment_in_progress'
    | 'assessment_incomplete'
    | 'device_disagreement'
    /** A price, a plan's number or a pricing page changed. It waits for a person even when it matches the intent. */
    | 'price_change'
    | 'comparison_failures'
    /** Not from the gate itself: added when a would-be pass is turned into a review because the
     * run covered only part of the site. See {@link JobSummary.pathCoverage}. */
    | 'partial_coverage';

/**
 * Where one changed page stands with the verdict.
 *
 * - assessed: it has a verdict.
 * - pending: the analysis is still running, so no verdict yet.
 * - failed: the verdict pass, or the summary before it, tried and failed (`reason` says how).
 * - skipped: deliberately not analysed (below the project's AI summary threshold).
 * - unassessed: the run finished and nothing tried to judge it.
 * - not_judged: the run carried no intent, so no page is judged.
 */
export type AssessmentStatus = 'assessed' | 'pending' | 'failed' | 'skipped' | 'unassessed' | 'not_judged';

/** Where one changed page stands with the verdict, including why it has none. */
export interface ResultAssessment {
    status: AssessmentStatus;
    /**
     * Why, when status is not `assessed`. One of no_intent, analysis_in_progress, timeout,
     * model_error, malformed_response, incomplete_response, capped, deferred, pass_error,
     * pass_interrupted, no_assessor, summary_failed, below_ai_threshold, not_analysed,
     * not_reached. `deferred` means the analysis ran short of time and will be retried.
     */
    reason?: string;
}

/** What one run compared and how much of it the verdict covers. */
export interface RunCoverage {
    comparisons: {
        /** Every result: compared, failed or first capture. */
        attempted: number;
        /** Compared against a baseline or the other origin: changed + matched. */
        compared: number;
        changed: number;
        matched: number;
        /** Pages that could not be captured or compared, `unreported` included. Never counted as a pass. */
        failed: number;
        /** Of `failed`, pages that never reported a result at all (left PROCESSING). */
        unreported: number;
        newBaselines: number;
        /** Pages the base answered 404/410 for while the head loaded: nothing to compare, not a failure. */
        newPages: number;
    };
    assessment: {
        /** Whether the run asked for verdicts (it carried an intent). */
        required: boolean;
        /** Changed pages, which are the ones a verdict is for. */
        eligible: number;
        assessed: number;
        pending: number;
        failed: number;
        skipped: number;
        unassessed: number;
        notJudged: number;
        /** Reason → count, for every page not assessed. */
        reasons: Record<string, number>;
    };
    /** Every changed page that needed a verdict has one, and no page failed. */
    complete: boolean;
}

/** Approve only the pages whose verdict is in the list. A job-level filter. */
export interface ApproveWhere {
    decision: VerdictDecision[];
}

export interface ApproveResult {
    message: string;
    jobId: string;
    approvedUrlsCount: number;
    /** With `where` only: changed pages left pending because their verdict was outside the list or absent. */
    skippedUrlsCount?: number;
    /** Whole job only: pages left alone because someone had already rejected them. Their baselines did not move. */
    rejectedUrlsCount?: number;
    /** Present when some captures could not be promoted. */
    failedCount?: number;
    /** Pages skipped because another job updated their baseline first. */
    conflictedUrls?: string[];
    /** One page only: what approvePage or rejectPage wrote on that page's result. */
    triageStatus?: 'APPROVED' | 'REJECTED';
    /** `'NO_BASELINE'`: there was no stored baseline to advance into — the decision was still recorded.
     * `'BASELINE_OUTDATED'`: job-level approve skipped some pages because another job updated their
     * baseline first; they are listed in `conflictedUrls`.
     * `'PREVIEW_RUN'`: the job's origin differs from its project's testOrigin (a PR preview) —
     * the decision was recorded but nothing was copied to the shared baseline. Needs API 2.10.0
     * or later. */
    warning?: 'NO_BASELINE' | 'BASELINE_OUTDATED' | 'PREVIEW_RUN';
    /** Explains `warning` when present. */
    note?: string;
    /** One page only, and only when `warning` is `'NO_BASELINE'`: always `false`. */
    baselineAdvanced?: boolean;
    /** One page only: echoes the page that was decided. */
    url?: string;
    /** One page only: echoes the page that was decided. */
    variantName?: string;
}

/** @deprecated No production endpoint backs this. The AI-summary Lambda is invoked only
 * internally by the run pipeline and is never attached to the API Gateway, so
 * `generateAiSummary()` gets a 404. RegressionBot summaries are generated automatically and
 * asynchronously — read them from `getSummary()` once the job completes. */
export interface JobAiSummary {
    message: string;
    jobId: string;
    summaries: Array<{
        url: string;
        variantName: string;
        regressionbotSummary: RegressionbotSummaryItem[];
    }>;
}
