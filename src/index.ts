import {
    VRConfig,
    Viewport,
    Viewports,
    JobStatus,
    JobSummary,
    JobProgress,
    PageResult,
    ProjectConfig,
    ProjectPath,
    ProjectScan,
    JobAiSummary,
    RegionVerdict,
    ResultVerdict,
    VerdictDecision,
    RegressionbotSummaryItem,
    RunContext,
    IntentAssessment,
    BaselinePolicy,
    ApprovalMode,
    JobApproval,
    PreCaptureFlow,
    PreCaptureStep,
    PreCaptureTarget,
    SecretSummary,
    FlowFailure,
    IgnoreRule,
    IgnoreRuleStructuralFallback,
    IgnoreRuleWarning,
    ResultIgnoredSummary,
    ProjectSchedule,
    ProjectConfigUpdate,
    ProjectUpdateResult,
    EnvGate,
    SummaryStatus,
    ApproveResult,
    ApproveWhere,
    Change,
    ChangeType,
    StyleDelta,
    ChangeBox,
    UsageBlock,
    QuotaExceededBody,
    GateReason,
    AssessmentStatus,
    ResultAssessment,
    RunCoverage,
    ChangeCluster,
    ChangeClusterPage,
    PathCoverage,
    ReleaseNote,
    ExpectedAddition,
    AddReleaseResponse,
    CancelJobResponse
} from './types';
import {
    sanitizeFilename,
    sanitizeUrlToPath,
    warnIfInsecure,
    validateProtocol,
    handleApiError,
    fetchWithTimeout
} from './security';

export { sanitizeFilename, sanitizeUrlToPath, Viewports };
export type {
    PageResult,
    JobProgress,
    JobStatus,
    JobSummary,
    Viewport,
    VRConfig,
    ProjectConfig,
    ProjectPath,
    ProjectScan,
    JobAiSummary,
    RegionVerdict,
    ResultVerdict,
    VerdictDecision,
    RegressionbotSummaryItem,
    RunContext,
    IntentAssessment,
    BaselinePolicy,
    ApprovalMode,
    JobApproval,
    PreCaptureFlow,
    PreCaptureStep,
    PreCaptureTarget,
    SecretSummary,
    FlowFailure,
    IgnoreRule,
    IgnoreRuleStructuralFallback,
    IgnoreRuleWarning,
    ResultIgnoredSummary,
    ProjectSchedule,
    ProjectConfigUpdate,
    ProjectUpdateResult,
    EnvGate,
    SummaryStatus,
    ApproveResult,
    ApproveWhere,
    Change,
    ChangeType,
    StyleDelta,
    ChangeBox,
    UsageBlock,
    QuotaExceededBody,
    GateReason,
    AssessmentStatus,
    ResultAssessment,
    RunCoverage,
    ChangeCluster,
    ChangeClusterPage,
    PathCoverage,
    ReleaseNote,
    ExpectedAddition,
    AddReleaseResponse,
    CancelJobResponse
};

export class RegressionBot {
    private apiKey: string;
    private apiUrl: string;

    constructor(apiKey?: string, apiUrl?: string) {
        this.apiKey = apiKey || process.env.REGRESSIONBOT_API_KEY || "";
        this.apiUrl = apiUrl || process.env.REGRESSIONBOT_API_URL || "https://api.regressionbot.com";
        
        if (!this.apiKey) {
            console.warn("Warning: No API Key provided. Set REGRESSIONBOT_API_KEY environment variable or pass it to the constructor.");
        }
        
        if (this.apiUrl.endsWith('/')) {
            this.apiUrl = this.apiUrl.slice(0, -1);
        }

        // 🛡️ SECURITY: Warn about unencrypted data transmission
        warnIfInsecure(this.apiUrl);
        validateProtocol(this.apiUrl, 'API URL');
    }

    /**
     * Set the candidate URL/Origin to test.
     */
    public test(origin: string): JobBuilder {
        return new JobBuilder(this, origin);
    }

    /**
     * Get a handle to an existing job.
     */
    public job(jobId: string): JobHandle {
        return new JobHandle(this, jobId);
    }

    /**
     * Get configuration details for a saved project.
     */
    public async getProject(projectName: string): Promise<ProjectConfig> {
        return this._request(`/project/${encodeURIComponent(projectName)}`);
    }

    /**
     * List all saved projects for the authenticated organization.
     */
    public async listProjects(): Promise<ProjectConfig[]> {
        return this._request<ProjectConfig[]>('/projects');
    }

    /**
     * Trigger a new job run using a saved project configuration.
     *
     * Capture fields passed here are not overrides: the API compares each one to the
     * saved config and rejects the run if it differs. Omit a field to use the saved
     * value; change the saved value with updateProject().
     */
    public async runProject(
        projectName: string,
        options: {
            testOrigin?: string;
            url?: string;
            sitemapUrl?: string;
            baseOrigin?: string;
            devices?: string[];
            paths?: Array<{ path: string; label?: string }>;
            scans?: Array<{ pattern: string; options?: any }>;
            masks?: string[];
            /** CSS injected before screenshotting. Max 4096 characters. */
            customCss?: string;
            /** Load Google Tag Manager during capture while analytics beacons stay blocked. Must match the saved project value. */
            allowTagManagers?: boolean;
            concurrency?: number;
            /** Automatically promote all captures to baselines. When the run carries an intent (`runContext`), auto-approve fires only if every changed page has an AI verdict (a page skipped under `aiSummaryThreshold` counts as having none); otherwise the run is held for review. */
            autoApprove?: boolean;
            /** What this run is testing, used to judge whether changes were intended. */
            runContext?: RunContext;
            /**
             * `high` (default): today's capture, with screenshots. `low`: a fast content
             * check — no screenshot, only content changes count, needs `baseOrigin`, and
             * stores no baseline. Omitted, the project's fidelity is used.
             */
            fidelity?: 'low' | 'high';
            /**
             * Set to `deploy` from a deploy pipeline that runs the project after a release. When the
             * run ends in review or fail, or is not_judged with changed pages, the organization's
             * owners get the normal run email; a pass or a run with no changes sends none. The only
             * accepted value is `deploy`; the API ignores anything else.
             */
            triggeredBy?: 'deploy';
        } = {}
    ): Promise<JobHandle> {
        const res = await this._request<{ jobId: string; usage?: UsageBlock }>(
            `/project/${encodeURIComponent(projectName)}/run`,
            'POST',
            options
        );
        return new JobHandle(this, res.jobId, res.usage);
    }

    /**
     * Tell a scheduled project what a production deploy changed, so its next scheduled run can
     * clear those changes instead of holding them for a person. Send it after the deploy has
     * succeeded. It starts no run and uses no comparisons. Sending the same commit and text
     * again changes nothing. A project keeps the newest 20 notes.
     */
    public async addReleaseNote(
        projectName: string,
        note: {
            /** What the release changed, such as the pull request's title and description. The first 4,000 characters are kept. */
            text: string;
            /** Commit hash, 7-40 hex characters. */
            commit?: string;
            /** When it went live, within the last 30 days. Defaults to now. */
            deployedAt?: string;
        }
    ): Promise<AddReleaseResponse> {
        return this._request<AddReleaseResponse>(
            `/project/${encodeURIComponent(projectName)}/releases`,
            'POST',
            note
        );
    }

    /**
     * Update the configuration settings for a named project.
     *
     * Changing anything that decides what a capture looks like invalidates the
     * stored baselines — see {@link ProjectConfigUpdate}.
     */
    public async updateProject(
        projectName: string,
        config: ProjectConfigUpdate
    ): Promise<ProjectUpdateResult> {
        // The API wraps the updated project in { message, baselinesInvalidated, project }.
        const res = await this._request<{ message: string; baselinesInvalidated: boolean; project: ProjectConfig }>(
            `/project/${encodeURIComponent(projectName)}`,
            'PUT',
            config
        );
        return { ...res.project, baselinesInvalidated: res.baselinesInvalidated };
    }


    // Internal fetch wrapper
    public async _request<T>(path: string, method: string = 'GET', body?: any): Promise<T> {
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${this.apiKey}`,
            'x-api-key': this.apiKey
        };

        const response = await fetchWithTimeout(`${this.apiUrl}${path}`, {
            method,
            headers,
            body: body ? JSON.stringify(body) : undefined,
            redirect: 'error'
        });

        if (!response.ok) {
            await handleApiError(response, this.apiKey);
        }

        return await response.json() as T;
    }
}

export class JobBuilder {
    private sdk: RegressionBot;
    private manifest: {
        testOrigin: string;
        sitemapUrl?: string;
        baseOrigin?: string;
        projectId?: string;
        variants: string[];
        checks: Array<{ path: string, label?: string }>;
        scans: Array<{ pattern: string, options?: any }>;
        /**
         * Left unset unless concurrency() is called. The API defaults to 4, and a value
         * sent here is compared against the stored project config — see run().
         */
        concurrency?: number;
        masks?: string[];
        customCss?: string;
        allowTagManagers?: boolean;
        /** Automatically promote all captures to baselines. When the run carries an intent (`runContext`), auto-approve fires only if every changed page has an AI verdict (a page skipped under `aiSummaryThreshold` counts as having none); otherwise the run is held for review. */
        autoApprove?: boolean;
        runContext?: RunContext;
        fidelity?: 'low' | 'high';
    };

    constructor(sdk: RegressionBot, testOrigin: string) {
        validateProtocol(testOrigin, 'testOrigin');
        this.sdk = sdk;
        this.manifest = {
            testOrigin: testOrigin.replace(/\/$/, ''),
            variants: [],
            checks: [],
            scans: []
        };
    }

    public against(origin: string): this {
        validateProtocol(origin, 'baseOrigin');
        this.manifest.baseOrigin = origin.replace(/\/$/, '');
        return this;
    }

    public sitemap(url: string): this {
        validateProtocol(url, 'sitemapUrl');
        this.manifest.sitemapUrl = url;
        return this;
    }

    public forProject(id: string): this {
        this.manifest.projectId = id;
        return this;
    }

    /**
     * Define the matrix: list of Playwright devices or viewport names.
     */
    public on(variants: string[]): this {
        this.manifest.variants.push(...variants);
        return this;
    }

    /**
     * Add a specific page to the test scope.
     */
    public check(path: string, label?: string): this {
        this.manifest.checks.push({ path, label });
        return this;
    }

    /**
     * Add a discovery rule to scan the sitemap.
     */
    public scan(pattern: string, options?: { limit?: number, exclude?: string[] }): this {
        this.manifest.scans.push({ pattern, options });
        return this;
    }

    /**
     * How many pages are captured in parallel, 1–20. Leave it unset to take the API's
     * default of 4 — the ceiling is the site being captured, not RegressionBot, so
     * raising it is a load decision about someone else's environment.
     */
    public concurrency(n: number): this {
        this.manifest.concurrency = n;
        return this;
    }

    /** Automatically promote all captures to baselines. When the run carries an intent (`runContext`), auto-approve fires only if every changed page has an AI verdict (a page skipped under `aiSummaryThreshold` counts as having none); otherwise the run is held for review. */
    public autoApprove(val: boolean = true): this {
        this.manifest.autoApprove = val;
        return this;
    }

    public mask(selectors: string[]): this {
        this.manifest.masks = selectors;
        return this;
    }

    /**
     * Inject custom CSS before each screenshot, e.g. to hide a dynamic widget:
     * `'#chat-widget { display: none !important; }'`. Max 4096 characters.
     */
    public customCss(css: string): this {
        this.manifest.customCss = css;
        return this;
    }

    /**
     * Load Google Tag Manager (googletagmanager.com) during capture while analytics beacons
     * stay blocked. For a saved project the value is compared against the project's, like
     * every capture field.
     */
    public allowTagManagers(val: boolean = true): this {
        this.manifest.allowTagManagers = val;
        return this;
    }

    /**
     * Describe what this run is testing — commit, PR, expected changes — so
     * RegressionBot can judge whether each change was intentional.
     * Merges with anything set by an earlier call.
     */
    public withContext(context: RunContext): this {
        this.manifest.runContext = { ...this.manifest.runContext, ...context };
        return this;
    }

    /**
     * `high` (default): today's capture, with screenshots. `low`: a fast content check —
     * no screenshot, only content changes count, needs `.against()`, and stores no
     * baseline. Left unset, the project's fidelity is used.
     */
    public fidelity(value: 'low' | 'high'): this {
        this.manifest.fidelity = value;
        return this;
    }

    /**
     * Compiles the manifest and triggers the API.
     */
    public async run(): Promise<JobHandle> {
        if (!this.manifest.projectId && !this.manifest.baseOrigin) {
            throw new Error('Project ID is required. Use .forProject("id") or provide an origin to compare against using .against()');
        }

        // Every field present here is compared against the saved project config, and a
        // value that differs fails the run rather than overriding it. So a field the
        // caller never set must stay absent: an empty `devices` or a `concurrency` this
        // builder picked on its own would be read as an opinion and diffed.
        const payload = {
            project: this.manifest.projectId,
            testOrigin: this.manifest.testOrigin,
            sitemapUrl: this.manifest.sitemapUrl,
            baseOrigin: this.manifest.baseOrigin,
            devices: this.manifest.variants.length > 0 ? this.manifest.variants : undefined,
            paths: this.manifest.checks.length > 0 ? this.manifest.checks : undefined,
            scans: this.manifest.scans.length > 0 ? this.manifest.scans : undefined,
            concurrency: this.manifest.concurrency,
            autoApprove: this.manifest.autoApprove,
            masks: this.manifest.masks,
            customCss: this.manifest.customCss,
            allowTagManagers: this.manifest.allowTagManagers,
            runContext: this.manifest.runContext,
            fidelity: this.manifest.fidelity
        };

        const res = await this.sdk._request<{ jobId: string; usage?: UsageBlock }>('/crawl', 'POST', payload);
        return new JobHandle(this.sdk, res.jobId, res.usage);
    }
}

export class JobHandle {
    private sdk: RegressionBot;
    public jobId: string;
    /** What starting this job cost, when the usage meter could be read. Needs API 2.10.0 or later. */
    public usage?: UsageBlock;

    constructor(sdk: RegressionBot, jobId: string, usage?: UsageBlock) {
        this.sdk = sdk;
        this.jobId = jobId;
        this.usage = usage;
    }

    public async getStatus(): Promise<JobStatus> {
        return this.sdk._request<JobStatus>(`/job/${encodeURIComponent(this.jobId)}`);
    }

    public async getSummary(): Promise<JobSummary> {
        return this.sdk._request<JobSummary>(`/job/${encodeURIComponent(this.jobId)}/summary`);
    }

    /**
     * Stop a run that is still going, for example one started for a commit that has since been
     * replaced. Comparisons for pages not yet started are returned to your plan. The run ends as
     * `FAILED` with a `cancelledAt` time and cannot be resumed. Safe to repeat; throws if the run
     * already finished.
     */
    public async cancel(): Promise<CancelJobResponse> {
        return this.sdk._request<CancelJobResponse>(`/job/${encodeURIComponent(this.jobId)}/cancel`, 'POST');
    }

    /**
     * Promote this job's captures to baselines. Pass `where` to approve only the pages whose
     * verdict is in the list — `{ decision: ['intentional', 'noise'] }` approves what the verdict
     * cleared and leaves the flagged pages for a person.
     */
    public async approve(where?: ApproveWhere): Promise<ApproveResult> {
        const result = await this.sdk._request<ApproveResult>('/approve', 'POST', {
            jobId: this.jobId,
            ...(where ? { where } : {}),
        });
        // An API that predates the filter reads `jobId` and ignores everything else, so a body
        // it does not understand approves EVERY page — including the ones the verdict called
        // bugs — and answers like a success. The tell is `skippedUrlsCount`: the filter path
        // always reports it, even as 0, and no other path reports it at all.
        //
        // Thrown after the fact because that is when it can be known, and the message has to
        // say so: the baselines have already moved, and someone has to look.
        if (where && result.skippedUrlsCount === undefined) {
            throw new Error(
                'approve(where) reached an API that does not support the filter, so EVERY page in '
                + `job ${this.jobId} was approved and its baselines have already moved. Check the `
                + 'job and re-reject anything that should not have been promoted. Upgrade the API '
                + 'to 2.9.0 or later, or decide the pages one at a time with approvePage and '
                + 'rejectPage.'
            );
        }
        return result;
    }

    /**
     * Approve one page's capture, leaving the rest of the job alone.
     *
     * `note` records what the verdict missed, and is worth sending when you are overruling it —
     * approving a page it called a bug, or rejecting one it cleared.
     */
    public async approvePage(url: string, variantName: string, note?: string): Promise<ApproveResult> {
        return this.decidePage('approve', url, variantName, note);
    }

    /** Reject one page, leaving its baseline where it is. See `approvePage` for `note`. */
    public async rejectPage(url: string, variantName: string, note?: string): Promise<ApproveResult> {
        return this.decidePage('reject', url, variantName, note);
    }

    private async decidePage(
        action: 'approve' | 'reject',
        url: string,
        variantName: string,
        note?: string
    ): Promise<ApproveResult> {
        // Both halves are required together: `url` without `variantName` matches nothing, and the
        // API answers that with a whole-job approval rather than an error.
        if (!url || !variantName) {
            throw new Error('approvePage and rejectPage need both a url and a variantName.');
        }
        return this.sdk._request<ApproveResult>('/approve', 'POST', {
            jobId: this.jobId,
            url,
            variantName,
            action,
            ...(note ? { note } : {}),
        });
    }

    /**
     * Generate AI summaries on-demand for all regressions in a completed job.
     *
     * @deprecated No production endpoint backs this — `POST /job/{jobId}/ai-summary` is not
     * attached to the API Gateway, so this throws a 404. RegressionBot summaries are generated
     * automatically and asynchronously; read them from `getSummary()` once the job completes.
     */
    public async generateAiSummary(): Promise<JobAiSummary> {
        return this.sdk._request<JobAiSummary>(`/job/${encodeURIComponent(this.jobId)}/ai-summary`, 'POST');
    }


    /**
     * Download images for the job locally.
     * @param options Download options.
     */
    public async downloadResults(options: { 
        full?: boolean, 
        baseDir?: string 
    } = {}): Promise<void> {
        const summary = await this.getSummary();
        const fs = require('fs');
        const path = require('path');
        const baseDir = options.baseDir || path.join(process.cwd(), 'regressions');
        const safeJobId = sanitizeFilename(this.jobId);
        const jobDir = path.join(baseDir, safeJobId);

        if (!fs.existsSync(jobDir)) fs.mkdirSync(jobDir, { recursive: true });

        const download = async (url: string, baseName: string) => {
            try {
                // 🛡️ SECURITY: Prevent SSRF and local file reads by enforcing HTTP(S) protocol
                validateProtocol(url, 'download URL');

                // 🛡️ SECURITY: Fetch with timeout
                const res = await fetchWithTimeout(url);
                
                if (!res.ok) {
                    console.warn(`Warning: Failed to download ${baseName} from ${url} (Status: ${res.status})`);
                    return;
                }
                
                // Determine file extension from Content-Type header
                const contentType = res.headers.get('content-type') || '';
                let ext = '.png'; // default fallback
                if (contentType.includes('image/jpeg') || contentType.includes('image/jpg')) {
                    ext = '.jpg';
                }

                const finalName = `${baseName}${ext}`;
                const buffer = Buffer.from(await res.arrayBuffer());
                const filePath = path.join(jobDir, finalName);
                fs.writeFileSync(filePath, buffer);
            } catch (err: any) {
                console.warn(`Warning: Failed to download ${baseName}: ${err.message}`);
            }
        };

        // Regressions
        for (const r of summary.regressions) {
            const nameBase = sanitizeUrlToPath(r.url);
            const safeVariant = sanitizeFilename(r.variantName);

            // A change with no changed pixels has no diff image: its diffUrl is the current
            // capture's link, so saving it under a _diff_ name would file the plain screenshot
            // as a diff. Nothing to save there; --full still writes it as _current_.
            if (r.diffUrl && r.diffUrl !== r.currentUrl) await download(r.diffUrl, `${nameBase}_diff_${safeVariant}`);
            if (options.full) {
                if (r.baselineUrl) await download(r.baselineUrl, `${nameBase}_baseline_${safeVariant}`);
                if (r.currentUrl) await download(r.currentUrl, `${nameBase}_current_${safeVariant}`);
            }
        }

        // Matches (Full only)
        if (options.full && summary.matches) {
            for (const m of summary.matches) {
                const nameBase = sanitizeUrlToPath(m.url);
                const safeVariant = sanitizeFilename(m.variantName);

                if (m.baselineUrl) await download(m.baselineUrl, `${nameBase}_baseline_${safeVariant}`);
                if (m.currentUrl) await download(m.currentUrl, `${nameBase}_current_${safeVariant}`);
            }
        }
    }

    /**
     * Poll until the job reaches a terminal state (COMPLETED, APPROVED, RESOLVED or FAILED).
     * @param intervalMs Polling interval in milliseconds. Defaults to 2000.
     * @param callback Optional callback invoked on each status poll.
     * @param options.waitForSummaries If true, keeps polling until AI summaries are fully populated before returning.
     */
    public async waitForCompletion(
        intervalMs: number = 2000,
        callback?: (status: JobStatus) => void,
        options?: { waitForSummaries?: boolean }
    ): Promise<JobStatus> {
        while (true) {
            const status = await this.getStatus();
            if (callback) callback(status);
            // RESOLVED is terminal too: every page carrying a diff was decided and at least one
            // was rejected. Omitting it polled until the caller's timeout on any run with a
            // rejection, which this release made the common way a triaged run ends.
            if (status.status === 'COMPLETED' || status.status === 'APPROVED' || status.status === 'RESOLVED') {
                if (options?.waitForSummaries) {
                    if (status.summaryStatus !== 'PENDING' && status.summaryStatus !== 'PROCESSING') {
                        return status;
                    }
                } else {
                    return status;
                }
            }
            if (status.status === 'FAILED') throw new Error(`Job Failed: ${status.error}`);
            await new Promise(resolve => setTimeout(resolve, intervalMs));
        }
    }
}
