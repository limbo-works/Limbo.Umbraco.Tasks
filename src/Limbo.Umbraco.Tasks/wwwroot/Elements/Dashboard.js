import { html, css, nothing } from "@umbraco-cms/backoffice/external/lit";
import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { umbConfirmModal, umbOpenModal, UmbModalToken } from "@umbraco-cms/backoffice/modal";

import { LimboTasksService } from "@limbo-tasks/elements/service";
import { taskStatuses, getStatusInfo, formatDate, formatDuration, getErrorMessage, executionQueryParameter, packageQueryParameter, taskQueryParameter, getExecutionUrl, safeHTML } from "@limbo-tasks/elements/utils";

import "@limbo-tasks/elements/task-result";
import "@limbo-tasks/elements/package-info-modal";
import "@limbo-tasks/elements/task-info-modal";

const relativeTimeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
const handledInfoDeepLinks = new Set();

function formatRelativeTime(value) {

    if (!value) return "—";

    const date = new Date(value);
    const timestamp = date.getTime();

    if (Number.isNaN(timestamp)) return "—";

    const seconds = (timestamp - Date.now()) / 1000;
    const absoluteSeconds = Math.abs(seconds);

    if (absoluteSeconds < 60) {
        return relativeTimeFormatter.format(Math.round(seconds), "second");
    }

    if (absoluteSeconds < 3600) {
        return relativeTimeFormatter.format(Math.round(seconds / 60), "minute");
    }

    if (absoluteSeconds < 86400) {
        return relativeTimeFormatter.format(Math.round(seconds / 3600), "hour");
    }

    if (absoluteSeconds < 604800) {
        return relativeTimeFormatter.format(Math.round(seconds / 86400), "day");
    }

    if (absoluteSeconds < 2592000) {
        return relativeTimeFormatter.format(Math.round(seconds / 604800), "week");
    }

    if (absoluteSeconds < 31536000) {
        return relativeTimeFormatter.format(Math.round(seconds / 2592000), "month");
    }

    return relativeTimeFormatter.format(Math.round(seconds / 31536000), "year");

}

const executionModal = new UmbModalToken("Limbo.Umbraco.Tasks.ExecutionModal", {
    modal: { type: "sidebar", size: "large" }
});

const packageInfoModal = new UmbModalToken("Limbo.Umbraco.Tasks.PackageInfoModal", {
    modal: { type: "sidebar", size: "medium" }
});

const taskInfoModal = new UmbModalToken("Limbo.Umbraco.Tasks.TaskInfoModal", {
    modal: { type: "sidebar", size: "small" }
});

export class LimboTasksDashboardElement extends UmbLitElement {

    static properties = {

        showExecutionInModal: { type: Boolean, attribute: "show-execution-in-modal" },

        _packages: { state: true },
        _packageAlias: { state: true },
        _taskAlias: { state: true },

        _results: { state: true },
        _execution: { state: true },
        _selectedKey: { state: true },

        _search: { state: true },
        _status: { state: true },
        _from: { state: true },
        _to: { state: true },

        _skip: { state: true },
        _take: { state: true },
        _total: { state: true },

        _loadingPackages: { state: true },
        _loadingResults: { state: true },
        _loadingExecution: { state: true },
        _deleting: { state: true },

        _packagesError: { state: true },
        _resultsError: { state: true },
        _executionError: { state: true }

    };

    #service = new LimboTasksService(this);

    #packagesController;
    #resultsController;
    #executionController;

    #initialized = false;
    #deepLinkKey;
    #deepLinkModal;
    #infoModalOpen = false;

    constructor() {

        super();

        this.showExecutionInModal = true;

        this._packages = [];
        this._packageAlias = null;
        this._taskAlias = null;

        this._results = [];
        this._execution = null;
        this._selectedKey = null;

        this._search = "";
        this._status = "";
        this._from = "";
        this._to = "";

        this._skip = 0;
        this._take = 25;
        this._total = 0;

        this._loadingPackages = false;
        this._loadingResults = false;
        this._loadingExecution = false;
        this._deleting = false;

        this._packagesError = null;
        this._resultsError = null;
        this._executionError = null;

    }

    connectedCallback() {

        super.connectedCallback();

        if (!this.#initialized) {
            this.#initialized = true;
            this.#initialize();
        }

    }

    disconnectedCallback() {

        this.#packagesController?.abort();
        this.#resultsController?.abort();
        this.#executionController?.abort();

        this.#initialized = false;

        super.disconnectedCallback();

    }

    async #initialize() {
        await Promise.all([
            this.#loadPackages(),
            this.#loadResults()
        ]);

        await this.#openDeepLink();
    }

    async #loadPackages() {

        this.#packagesController?.abort();

        const controller = new AbortController();

        this.#packagesController = controller;

        this._loadingPackages = true;
        this._packagesError = null;

        try {

            const packages = await this.#service.getPackages(controller.signal);

            if (controller.signal.aborted) return;

            this._packages = packages;

        } catch (error) {

            if (controller.signal.aborted) return;

            this._packagesError = getErrorMessage(error);

        } finally {

            if (this.#packagesController === controller) {
                this._loadingPackages = false;
            }

        }

    }

    async #loadResults(preferredKey = this._selectedKey) {

        this.#resultsController?.abort();
        this.#executionController?.abort();

        const controller = new AbortController();

        this.#resultsController = controller;

        this._loadingResults = true;
        this._loadingExecution = false;
        this._resultsError = null;
        this._executionError = null;

        this._execution = null;
        this._selectedKey = null;

        try {

            const page = await this.#service.getResults({
                packageAlias: this._packageAlias,
                taskAlias: this._taskAlias,
                status: this._status || undefined,
                from: this.#getFromDate(),
                to: this.#getToDate(),
                skip: this._skip,
                take: this._take
            }, controller.signal);

            if (controller.signal.aborted) return;

            this._results = page.items;
            this._total = page.total;

            // Handle an empty page following deletion.
            if (this._results.length === 0 && this._skip > 0 && this._skip >= this._total) {

                this._skip = Math.max(0, Math.floor((this._total - 1) / this._take) * this._take);

                return this.#loadResults(preferredKey);

            }

            // Restore the previous selection if possible.
            const selected = this._results.find(x => x.key === preferredKey)
                ?? this._results[0];

            if (selected && !this.showExecutionInModal) {
                await this.#loadExecution(selected.key);
            }

        } catch (error) {

            if (controller.signal.aborted) return;

            this._results = [];
            this._total = 0;
            this._resultsError = getErrorMessage(error);

        } finally {

            if (this.#resultsController === controller) {
                this._loadingResults = false;
            }

        }

    }

    async #openExecution(key, forceModal = false) {

        if (!forceModal && !this.showExecutionInModal) return this.#loadExecution(key);

        let result;
        try {
            result = await umbOpenModal(this, executionModal, { data: { key, url: getExecutionUrl(key) } });
        } catch {
            // Closing the modal rejects its promise.
            return;
        }

        if (result?.deleted && this.isConnected) await this.#loadResults(null);

    }

    async #openPackageInfo(pkg) {

        if (this.#infoModalOpen) return;

        this.#infoModalOpen = true;
        this.#deepLinkModal = `${pkg.alias}:`;
        handledInfoDeepLinks.add(this.#deepLinkModal);

        try {
            const modal = umbOpenModal(this, packageInfoModal, { data: pkg });
            await modal;
        } catch {
            // Closing the modal rejects its promise.
        } finally {
            this.#clearModalQuery(pkg.alias);
            this.#infoModalOpen = false;
        }

    }

    async #openTaskInfo(pkg, task) {

        if (this.#infoModalOpen) return;

        this.#infoModalOpen = true;
        this.#deepLinkModal = `${pkg.alias}:${task.alias}`;
        handledInfoDeepLinks.add(this.#deepLinkModal);

        try {
            const modal = umbOpenModal(this, taskInfoModal, {
                data: {
                    ...task,
                    packageName: pkg.name,
                    packageAlias: pkg.alias
                }
            });
            await modal;
        } catch {
            // Closing the modal rejects its promise.
        } finally {
            this.#clearModalQuery(pkg.alias, task.alias);
            this.#infoModalOpen = false;
        }

    }

    #clearModalQuery(packageAlias, taskAlias = null) {

        const url = new URL(window.location.href);

        if (url.searchParams.get(packageQueryParameter) !== packageAlias) return;
        if (taskAlias === null && url.searchParams.has(taskQueryParameter)) return;
        if (taskAlias !== null && url.searchParams.get(taskQueryParameter) !== taskAlias) return;

        url.searchParams.delete(packageQueryParameter);
        url.searchParams.delete(taskQueryParameter);
        window.history.replaceState({}, "", url.href);

    }

    async #openDeepLink() {

        if (this.#infoModalOpen) return;

        const url = new URL(window.location.href);
        const key = url.searchParams.get(executionQueryParameter);

        // Open independently of the current filters and result page.
        if (key !== null && this.#deepLinkKey !== key) {
            this.#deepLinkKey = key;
            await this.#openExecution(key, true);
            return;
        }

        const packageAlias = url.searchParams.get(packageQueryParameter);
        const taskAlias = url.searchParams.get(taskQueryParameter);
        const modalKey = `${packageAlias ?? ""}:${taskAlias ?? ""}`;

        if ((!packageAlias && !taskAlias) || this.#deepLinkModal === modalKey || handledInfoDeepLinks.has(modalKey)) return;

        const pkg = this._packages.find(item => item.alias === packageAlias)
            ?? this._packages.find(item => taskAlias && item.tasks?.some(task => task.alias === taskAlias));

        if (!pkg) return;

        if (taskAlias) {
            const task = pkg.tasks?.find(item => item.alias === taskAlias);
            if (!task) return;

            this.#deepLinkModal = modalKey;
            handledInfoDeepLinks.add(modalKey);
            await this.#openTaskInfo(pkg, task);
            return;
        }

        this.#deepLinkModal = modalKey;
        handledInfoDeepLinks.add(modalKey);
        await this.#openPackageInfo(pkg);
    }

    async #loadExecution(key) {

        this.#executionController?.abort();

        const controller = new AbortController();

        this.#executionController = controller;

        this._selectedKey = key;
        this._execution = null;
        this._executionError = null;
        this._loadingExecution = true;

        try {

            const execution = await this.#service.getResult(key, controller.signal);

            if (controller.signal.aborted) return;

            this._execution = execution;

        } catch (error) {

            if (controller.signal.aborted) return;

            this._executionError = getErrorMessage(error);

        } finally {

            if (this.#executionController === controller) {
                this._loadingExecution = false;
            }

        }

    }

    #select(packageAlias = null, taskAlias = null) {

        if (this._packageAlias === packageAlias && this._taskAlias === taskAlias) return;

        this._packageAlias = packageAlias;
        this._taskAlias = taskAlias;

        this._skip = 0;
        this._results = [];
        this._total = 0;

        this.#loadResults(null);

    }

    #setFilter(property, value) {

        this[property] = value;
        this._skip = 0;

        this.#loadResults(null);

    }

    #clearFilters() {

        this._status = "";
        this._from = "";
        this._to = "";
        this._skip = 0;

        this.#loadResults(null);

    }

    #getFromDate() {

        if (!this._from) return undefined;

        return new Date(`${this._from}T00:00:00`).toISOString();

    }

    #getToDate() {

        if (!this._to) return undefined;

        return new Date(`${this._to}T23:59:59.999`).toISOString();

    }

    #previousPage() {

        if (this._skip === 0) return;

        this._skip = Math.max(0, this._skip - this._take);

        this.#loadResults(null);

    }

    #nextPage() {

        if (this._skip + this._take >= this._total) return;

        this._skip += this._take;

        this.#loadResults(null);

    }

    async #refresh() {

        await Promise.all([
            this.#loadPackages(),
            this.#loadResults()
        ]);

        await this.#openDeepLink();

    }

    async #deleteExecution() {

        const execution = this._execution;

        if (!execution || this._deleting) return;

        try {

            await umbConfirmModal(this, {
                headline: "Delete task result",
                content: `Are you sure you want to delete this execution of "${execution.taskName}"? This action cannot be undone.`,
                confirmLabel: "Delete",
                color: "danger"
            });

        } catch {
            return;
        }

        this._deleting = true;

        try {

            await this.#service.deleteResult(execution.key);

            await this.#loadResults(null);

        } catch (error) {

            this._executionError = getErrorMessage(error);

        } finally {

            this._deleting = false;

        }

    }

    get #taskCount() {
        return this._packages.reduce((total, pkg) => total + (pkg.tasks?.length ?? 0), 0);
    }

    get #filteredPackages() {

        const search = this._search.trim().toLowerCase();

        if (!search) return this._packages;

        return this._packages.map(pkg => {

            const packageMatches = [
                pkg.alias,
                pkg.name
            ].some(value => value?.toLowerCase().includes(search));

            if (packageMatches) return pkg;

            const tasks = (pkg.tasks ?? []).filter(task => [
                task.alias,
                task.name
            ].some(value => value?.toLowerCase().includes(search)));

            return { ...pkg, tasks };

        }).filter(pkg => pkg.tasks?.length > 0);

    }

    get #selectionName() {

        if (!this._packageAlias) return "All executions";

        const pkg = this._packages.find(x => x.alias === this._packageAlias);

        if (!this._taskAlias) {
            return pkg?.name ?? this._packageAlias;
        }

        const task = pkg?.tasks?.find(x => x.alias === this._taskAlias);

        return task?.name ?? this._taskAlias;

    }

    #renderStatus(status) {

        const info = getStatusInfo(status);

        return html`
            <uui-tag look="secondary" color=${info.color}>
                <uui-icon name=${info.icon}></uui-icon>
                ${info.label}
            </uui-tag>
        `;

    }

    #renderError(message, retry) {

        return html`
            <div class="error">
                <uui-icon name="icon-alert"></uui-icon>
                <div>${message}</div>
                ${retry ? html`
                    <uui-button look="secondary" label="Retry" @click=${retry}>
                        Retry
                    </uui-button>
                ` : nothing}
            </div>
        `;

    }

    #renderDate(value) {

        return html`
            <span class="date-value">
                ${formatDate(value)}
                <small>(${formatRelativeTime(value)})</small>
            </span>
        `;

    }

    #renderHeader() {

        return html`
            <header class="dashboard-header">

                <div>
                    <h1>Tasks</h1>
                    <p>Inspect task executions across registered packages and solutions.</p>
                </div>

                <uui-button
                    look="secondary"
                    label="Refresh"
                    ?disabled=${this._loadingPackages || this._loadingResults}
                    @click=${this.#refresh}>
                    <uui-icon name="icon-refresh"></uui-icon>
                    Refresh
                </uui-button>

            </header>

            <div class="statistics">

                <div class="statistic">
                    <span>Registered packages</span>
                    <strong>${this._packages.length}</strong>
                </div>

                <div class="statistic">
                    <span>Registered tasks</span>
                    <strong>${this.#taskCount}</strong>
                </div>

                <div class="statistic">
                    <span>Matching executions</span>
                    <strong>${this._total.toLocaleString()}</strong>
                </div>

            </div>
        `;

    }

    #renderPackages() {

        return html`
            <section class="panel packages-panel">

                <header class="panel-header">
                    <h2>Packages &amp; tasks</h2>
                </header>

                <div class="panel-toolbar">

                    <uui-input
                        type="search"
                        label="Search packages and tasks"
                        placeholder="Search..."
                        .value=${this._search}
                        @input=${event => this._search = event.target.value}>
                    </uui-input>

                </div>

                <div class="panel-content package-list">

                    ${this._packagesError ? this.#renderError(this._packagesError, () => this.#loadPackages()) : nothing}

                    <button
                        class="navigation-item all-executions"
                        ?data-selected=${!this._packageAlias}
                        @click=${() => this.#select()}>

                        <uui-icon name="icon-list"></uui-icon>

                        <span>All executions</span>

                    </button>

                    ${this._loadingPackages ? html`
                        <div class="loading">
                            <uui-loader></uui-loader>
                        </div>
                    ` : this.#filteredPackages.map(pkg => this.#renderPackage(pkg))}

                    ${!this._loadingPackages && this.#filteredPackages.length === 0 ? html`
                        <div class="empty">No matching packages.</div>
                    ` : nothing}

                </div>

            </section>
        `;

    }

    #renderPackage(pkg) {

        const selected = this._packageAlias === pkg.alias;

        return html`
            <div class="package">

                <div class="package-header">
                    <button
                        class="navigation-item package-item"
                        ?data-selected=${selected && !this._taskAlias}
                        title=${pkg.alias}
                        @click=${() => this.#select(pkg.alias)}>

                        <uui-icon name="icon-box"></uui-icon>

                        <div class="navigation-label">
                            <strong>${pkg.name}</strong>
                        </div>

                    </button>

                    <uui-button
                        class="package-info-button"
                        look="secondary"
                        compact
                        label="Package information"
                        @click=${event => {
                            event.preventDefault();
                            event.stopPropagation();
                            this.#openPackageInfo(pkg);
                        }}>
                        <uui-icon name="icon-info"></uui-icon>
                    </uui-button>
                </div>

                <div class="package-tasks">

                    ${(pkg.tasks ?? []).map(task => html`
                        <div class="task-header">
                            <button
                                class="navigation-item task-item"
                                ?data-selected=${selected && this._taskAlias === task.alias}
                                title=${task.alias}
                                @click=${() => this.#select(pkg.alias, task.alias)}>

                                <uui-icon name="icon-document"></uui-icon>

                                <div class="navigation-label">
                                    <span>${task.name}</span>
                                </div>

                            </button>

                            <uui-button
                                class="task-info-button"
                                look="secondary"
                                compact
                                label="Task information"
                                @click=${event => {
                                    event.preventDefault();
                                    event.stopPropagation();
                                    this.#openTaskInfo(pkg, task);
                                }}>
                                <uui-icon name="icon-info"></uui-icon>
                            </uui-button>
                        </div>
                    `)}

                </div>

            </div>
        `;

    }

    #renderFilters() {

        return html`
            <div class="filters">

                <label>
                    <span>Status</span>

                    <select
                        .value=${this._status}
                        @change=${event => this.#setFilter("_status", event.target.value)}>

                        <option value="">All statuses</option>

                        ${taskStatuses.map(status => html`
                            <option value=${status}>${status}</option>
                        `)}

                    </select>
                </label>

                <div class="date-filters">

                    <label>
                        <span>From</span>
                        <input
                            type="date"
                            .value=${this._from}
                            max=${this._to || nothing}
                            @change=${event => this.#setFilter("_from", event.target.value)}>
                    </label>

                    <label>
                        <span>To</span>
                        <input
                            type="date"
                            .value=${this._to}
                            min=${this._from || nothing}
                            @change=${event => this.#setFilter("_to", event.target.value)}>
                    </label>

                </div>

                ${this._status || this._from || this._to ? html`
                    <uui-button compact look="secondary" label="Clear filters" @click=${this.#clearFilters}>
                        Clear filters
                    </uui-button>
                ` : nothing}

            </div>
        `;

    }

    #renderResults() {

        return html`
            <section class="panel results-panel">

                <header class="panel-header">
                    <h2>Executions</h2>
                    <small>${this.#selectionName}</small>
                </header>

                ${this.#renderFilters()}

                <div class="panel-content results-list">

                    ${this._resultsError ? this.#renderError(this._resultsError, () => this.#loadResults()) : nothing}

                    ${this._loadingResults ? html`
                        <div class="loading">
                            <uui-loader></uui-loader>
                        </div>
                    ` : nothing}

                    ${!this._loadingResults && !this._resultsError && this._results.length === 0 ? html`
                        <div class="empty">
                            <uui-icon name="icon-time"></uui-icon>
                            <strong>No executions found</strong>
                            <span>Try changing the selected task or filters.</span>
                        </div>
                    ` : nothing}

                    ${!this._loadingResults ? this._results.map(result => this.#renderResult(result)) : nothing}

                </div>

                ${this.#renderPagination()}

            </section>
        `;

    }

    #renderResult(result) {

        return html`
            <button
                class="result-item"
                ?data-selected=${this._selectedKey === result.key}
                @click=${() => this.#openExecution(result.key)}>

                <div class="result-heading">
                    ${this.#renderStatus(result.status)}
                    <small>${formatDuration(result.duration)}</small>
                </div>

                <strong>${safeHTML(result.taskName ?? result.name, ["strong", "code", "u"])}</strong>

                ${!this._packageAlias ? html`
                    <small>${result.packageName ?? result.packageAlias}</small>
                ` : nothing}

                ${this.#renderDate(result.startTime ?? result.createDate)}

                <div class="result-metadata">

                    ${result.machineName ? html`
                        <span>
                            <uui-icon name="icon-server"></uui-icon>
                            ${result.machineName}
                        </span>
                    ` : nothing}

                    ${result.packageVersion ? html`
                        <span>v${result.packageVersion}</span>
                    ` : nothing}

                </div>

                ${result.message ? html`
                    <div class="result-message">${result.message}</div>
                ` : nothing}

            </button>
        `;

    }

    #renderPagination() {

        const from = this._total === 0 ? 0 : this._skip + 1;
        const to = Math.min(this._skip + this._take, this._total);

        return html`
            <footer class="pagination">

                <small>${from}–${to} of ${this._total.toLocaleString()}</small>

                <div class="pagination-actions">

                    <uui-button
                        compact
                        look="secondary"
                        label="Previous page"
                        ?disabled=${this._skip === 0 || this._loadingResults}
                        @click=${this.#previousPage}>
                        <uui-icon name="icon-navigation-left"></uui-icon>
                    </uui-button>

                    <uui-button
                        compact
                        look="secondary"
                        label="Next page"
                        ?disabled=${this._skip + this._take >= this._total || this._loadingResults}
                        @click=${this.#nextPage}>
                        <uui-icon name="icon-navigation-right"></uui-icon>
                    </uui-button>

                </div>

            </footer>
        `;

    }

    #renderExecution() {

        const execution = this._execution;

        return html`
            <section class="panel execution-panel">

                <header class="panel-header">
                    <h2>Execution details</h2>
                </header>

                <div class="panel-content execution-content">

                    ${this._executionError ? this.#renderError(
            this._executionError,
            this._selectedKey ? () => this.#loadExecution(this._selectedKey) : null
        ) : nothing}

                    ${this._loadingExecution ? html`
                        <div class="loading">
                            <uui-loader></uui-loader>
                        </div>
                    ` : nothing}

                    ${!execution && !this._loadingExecution && !this._executionError ? html`
                        <div class="empty">
                            <uui-icon name="icon-document"></uui-icon>
                            <strong>No execution selected</strong>
                            <span>Select an execution to inspect its result.</span>
                        </div>
                    ` : nothing}

                    ${execution ? this.#renderExecutionDetails(execution) : nothing}

                </div>

            </section>
        `;

    }

    #renderExecutionDetails(execution) {

        return html`
            <div class="execution-heading">

                <div>
                    <h2>${safeHTML(execution.taskName, ["strong", "code", "u"])}</h2>
                    <small>${execution.packageAlias} / ${execution.taskAlias}</small>
                </div>

                ${this.#renderStatus(execution.result?.status)}

            </div>

            <dl class="execution-metadata">

                ${this.#renderMetadata("Package", execution.packageName)}
                ${this.#renderMetadata("Package version", execution.packageVersion)}
                ${this.#renderMetadata("Machine name", execution.machineName)}
                ${this.#renderMetadata("Application ID", execution.applicationId)}
                ${this.#renderMetadata("Start time", this.#renderDate(execution.startTime))}
                ${this.#renderMetadata("Create date", this.#renderDate(execution.createDate))}
                ${this.#renderMetadata("Duration", formatDuration(execution.result?.duration))}

            </dl>

            <div class="execution-key">

                <small>Execution key</small>

                <div>
                    <code>${execution.key}</code>
                </div>

            </div>

            <div class="execution-actions">

                <uui-button
                    look="secondary"
                    color="danger"
                    label="Delete result"
                    ?disabled=${this._deleting}
                    @click=${this.#deleteExecution}>

                    <uui-icon name="icon-trash"></uui-icon>
                    Delete result

                </uui-button>

            </div>

            <div class="task-result">

                <h3>Task result</h3>

                <limbo-task-result
                    .result=${execution.result}
                    .expandDepth=${2}>
                </limbo-task-result>

            </div>
        `;

    }

    #renderMetadata(label, value) {

        return html`
            <div>
                <dt>${label}</dt>
                <dd>${value ?? "—"}</dd>
            </div>
        `;

    }

    render() {

        return html`
            ${this.#renderHeader()}

            <div class=${this.showExecutionInModal ? "dashboard-layout modal-layout" : "dashboard-layout"}>
                ${this.#renderPackages()}
                ${this.#renderResults()}
                ${this.showExecutionInModal ? nothing : this.#renderExecution()}
            </div>
        `;

    }

    static styles = css`

        :host {
            display: block;
            padding: var(--uui-size-layout-1);
            color: var(--uui-color-text);
        }

        * {
            box-sizing: border-box;
        }

        h1, h2, h3, p {
            margin: 0;
        }

        h1 {
            font-size: 26px;
        }

        h2 {
            font-size: 16px;
        }

        h3 {
            font-size: 15px;
        }

        small {
            color: var(--uui-color-text-alt);
            font-size: 12px;
        }

        .dashboard-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 16px;
            margin-bottom: 20px;
        }

        .dashboard-header p {
            color: var(--uui-color-text-alt);
            margin-top: 5px;
        }

        .statistics {
            display: grid;
            grid-template-columns: repeat(3, minmax(0, 1fr));
            gap: 12px;
            margin-bottom: 20px;
        }

        .statistic {
            display: flex;
            flex-direction: column;
            gap: 8px;
            padding: 16px;
            background: var(--uui-color-surface);
            border: 1px solid var(--uui-color-border);
            border-radius: 4px;
        }

        .statistic span {
            color: var(--uui-color-text-alt);
            font-size: 12px;
        }

        .statistic strong {
            font-size: 28px;
            line-height: 1.2;
        }

        .dashboard-layout {
            display: grid;
            grid-template-columns:
                minmax(200px, 0.85fr)
                minmax(260px, 1fr)
                minmax(350px, 1.8fr);
            gap: 12px;
            align-items: start;
        }

        .dashboard-layout.modal-layout {
            grid-template-columns: minmax(200px, 0.85fr) minmax(0, 2.8fr);
        }

        .panel {
            display: flex;
            flex-direction: column;
            min-width: 0;
            background: var(--uui-color-surface);
            border: 1px solid var(--uui-color-border);
            border-radius: 4px;
            overflow: hidden;
        }

        .panel-header {
            padding: 16px;
            border-bottom: 1px solid var(--uui-color-border);
        }

        .panel-header small {
            display: block;
            margin-top: 4px;
        }

        .results-panel .panel-header {
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .results-panel .panel-header small {
            display: inline;
            margin-top: 0;
        }

        .panel-toolbar {
            padding: 12px;
        }

        .panel-toolbar uui-input {
            width: 100%;
        }

        .panel-content {
            min-width: 0;
            padding: 12px;
        }

        .package-list,
        .results-list {
            display: flex;
            flex-direction: column;
            gap: 8px;
            max-height: 750px;
            overflow-y: auto;
        }

        .navigation-item,
        .result-item {
            display: flex;
            width: 100%;
            text-align: left;
            color: inherit;
            font: inherit;
            background: transparent;
            border: 1px solid transparent;
            border-radius: 4px;
            cursor: pointer;
            transition: background 120ms;
        }

        .navigation-item:hover,
        .result-item:hover {
            background: var(--uui-color-surface-alt);
        }

        .navigation-item:focus-visible,
        .result-item:focus-visible {
            outline: 2px solid var(--uui-color-focus);
            outline-offset: -2px;
        }

        .navigation-item[data-selected],
        .result-item[data-selected] {
            background: var(--uui-color-selected, #e7eaf2);
            color: var(--uui-color-selected-contrast, inherit);
            border-color: var(--uui-color-border-emphasis);
        }

        .navigation-item[data-selected] small,
        .result-item[data-selected] small {
            color: inherit;
            opacity: 0.8;
        }

        .navigation-item {
            align-items: flex-start;
            gap: 8px;
            padding: 10px;
        }

        .navigation-item uui-icon {
            flex-shrink: 0;
            margin-top: 2px;
        }

        .navigation-label {
            display: flex;
            flex-direction: column;
            gap: 3px;
            min-width: 0;
            overflow-wrap: anywhere;
        }

        .all-executions {
            font-weight: 600;
        }

        .package {
            border-top: 1px solid var(--uui-color-border);
            padding-top: 8px;
        }

        .package-header {
            display: flex;
            align-items: stretch;
            gap: 4px;
        }

        .package-item {
            flex: 1;
        }

        .package-info-button {
            flex: 0 0 auto;
            align-self: stretch;
        }

        .task-header {
            display: flex;
            align-items: stretch;
            gap: 4px;
        }

        .task-item {
            flex: 1;
        }

        .task-info-button {
            flex: 0 0 auto;
            align-self: stretch;
        }

        .package-tasks {
            margin-left: 14px;
            padding-left: 8px;
            border-left: 1px solid var(--uui-color-border);
        }

        .task-item {
            font-size: 13px;
        }

        .filters {
            display: flex;
            flex-direction: column;
            gap: 10px;
            padding: 12px;
            border-bottom: 1px solid var(--uui-color-border);
        }

        .filters label {
            display: flex;
            flex-direction: column;
            gap: 4px;
            min-width: 0;
        }

        .filters label > span {
            font-size: 12px;
            color: var(--uui-color-text-alt);
        }

        .filters select,
        .filters input {
            width: 100%;
            min-width: 0;
            min-height: 34px;
            padding: 6px 8px;
            font: inherit;
            color: var(--uui-color-text);
            background: var(--uui-color-surface);
            border: 1px solid var(--uui-color-border);
            border-radius: 3px;
        }

        .date-filters {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 8px;
        }

        .result-item {
            flex-direction: column;
            gap: 6px;
            padding: 12px;
            border-color: var(--uui-color-border);
        }

        .result-item > span {
            font-size: 12px;
        }

        .date-value {
            font-size: 12px;
        }

        .date-value small {
            margin-left: 4px;
        }

        .result-heading {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 8px;
            width: 100%;
        }

        .result-metadata {
            display: flex;
            flex-wrap: wrap;
            gap: 8px;
            font-size: 11px;
            opacity: 0.8;
        }

        .result-metadata span {
            display: inline-flex;
            align-items: center;
            gap: 4px;
        }

        .result-message {
            display: -webkit-box;
            -webkit-box-orient: vertical;
            -webkit-line-clamp: 2;
            overflow: hidden;
            font-size: 12px;
            opacity: 0.8;
        }

        .pagination {
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 8px;
            padding: 12px;
            border-top: 1px solid var(--uui-color-border);
        }

        .pagination-actions {
            display: flex;
            gap: 4px;
        }

        .execution-content {
            padding: 16px;
        }

        .execution-heading {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 12px;
            margin-bottom: 20px;
        }

        .execution-heading h2 {
            font-size: 20px;
            margin-bottom: 4px;
        }

        .execution-heading small {
            overflow-wrap: anywhere;
        }

        .execution-metadata {
            display: grid;
            grid-template-columns: repeat(2, minmax(0, 1fr));
            gap: 16px;
            margin: 0 0 20px;
        }

        .execution-metadata dt {
            color: var(--uui-color-text-alt);
            font-size: 12px;
            margin-bottom: 4px;
        }

        .execution-metadata dd {
            margin: 0;
            font-weight: 500;
            overflow-wrap: anywhere;
        }

        .execution-key {
            padding: 12px;
            background: var(--uui-color-surface-alt);
            border-radius: 4px;
            margin-bottom: 12px;
        }

        .execution-key code {
            font-size: 11px;
            overflow-wrap: anywhere;
        }

        .execution-actions {
            display: flex;
            justify-content: flex-end;
            margin-bottom: 20px;
        }

        .task-result {
            border-top: 1px solid var(--uui-color-border);
            padding-top: 16px;
            min-width: 0;
        }

        .task-result h3 {
            margin-bottom: 12px;
        }

        .loading {
            display: flex;
            justify-content: center;
            padding: 32px;
        }

        .empty {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            padding: 32px 12px;
            color: var(--uui-color-text-alt);
            text-align: center;
        }

        .empty uui-icon {
            font-size: 28px;
            opacity: 0.6;
        }

        .error {
            display: flex;
            flex-direction: column;
            align-items: flex-start;
            gap: 8px;
            padding: 12px;
            color: var(--uui-color-danger);
            border: 1px solid var(--uui-color-danger);
            border-radius: 4px;
            overflow-wrap: anywhere;
        }

        @media (max-width: 1250px) {

            .dashboard-layout {
                grid-template-columns:
                    minmax(200px, 1fr)
                    minmax(280px, 1.4fr);
            }

            .execution-panel {
                grid-column: 1 / -1;
            }

        }

        @media (max-width: 750px) {

            :host {
                padding: 12px;
            }

            .dashboard-layout,
            .dashboard-layout.modal-layout {
                grid-template-columns: minmax(0, 1fr);
            }

            .statistics {
                grid-template-columns: minmax(0, 1fr);
            }

            .execution-panel {
                grid-column: auto;
            }

            .execution-metadata {
                grid-template-columns: minmax(0, 1fr);
            }

        }

    `;

}

customElements.define("limbo-tasks-dashboard", LimboTasksDashboardElement);

export default LimboTasksDashboardElement;
