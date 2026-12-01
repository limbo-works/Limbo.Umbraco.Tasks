import { html, css, nothing } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement, umbConfirmModal } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT } from "@umbraco-cms/backoffice/notification";
import { LimboTasksService } from "@limbo-tasks/elements/service";
import { getStatusInfo, formatDate, formatDuration, getErrorMessage, getExecutionUrl, safeHTML } from "@limbo-tasks/elements/utils";

import "@limbo-tasks/elements/task-result";

export class LimboTaskExecutionModalElement extends UmbModalBaseElement {

    static properties = {
        _execution: { state: true },
        _loading: { state: true },
        _error: { state: true },
        _deleting: { state: true },
        _copyMessage: { state: true },
        _copyFailed: { state: true }
    };

    #service = new LimboTasksService(this);
    #controller;
    #notificationContext;

    constructor() {
        super();
        this._execution = null;
        this._loading = true;
        this._error = null;
        this._deleting = false;
        this._copyMessage = "";
        this._copyFailed = false;
        this.consumeContext(UMB_NOTIFICATION_CONTEXT, context => this.#notificationContext = context);
    }

    updated(changedProperties) {
        super.updated(changedProperties);
        if (this.data && !this.#controller) this.#load();
    }

    disconnectedCallback() {
        this.#controller?.abort();
        this.#controller = undefined;
        super.disconnectedCallback();
    }

    async #load() {
        this.#controller?.abort();
        const controller = new AbortController();
        this.#controller = controller;
        this._loading = true;
        this._error = null;
        this._execution = null;
        try {
            if (!this.data.key) throw new Error("No execution key was specified.");
            const execution = await this.#service.getResult(this.data.key, controller.signal);
            if (!execution) throw new Error("The requested execution was not found.");
            if (!controller.signal.aborted) this._execution = execution;
        } catch (error) {
            if (!controller.signal.aborted) this._error = getErrorMessage(error);
        } finally {
            if (this.#controller === controller) this._loading = false;
        }
    }

    async #copyLink() {
        const url = this.data?.url ?? getExecutionUrl(this.data.key);
        try {
            await navigator.clipboard.writeText(url);
            this._copyFailed = false;
            this._copyMessage = "";
            this.#notificationContext?.peek("positive", {
                data: { message: "Link copied to clipboard." }
            });
        } catch {
            this._copyFailed = true;
            this._copyMessage = "Could not copy the link. Copy it manually below.";
        }
    }

    async #deleteExecution() {
        const execution = this._execution;
        if (!execution || this._deleting) return;
        this._deleting = true;
        try {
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
            await this.#service.deleteResult(execution.key);
            this.value = { deleted: true };
            this._submitModal();
        } catch (error) {
            this._error = getErrorMessage(error);
        } finally {
            this._deleting = false;
        }
    }

    render() {
        return html`
            <umb-body-layout headline="Execution details">
                <div class="execution-content">
                    ${this._error ? this.#renderError(this._error, () => this.#load()) : nothing}
                    ${this._loading ? html`<div class="loading"><uui-loader></uui-loader></div>` : nothing}
                    ${this._execution && !this._loading ? this.#renderExecutionDetails(this._execution) : nothing}
                </div>
                <uui-button slot="actions" look="secondary" label="Close" ?disabled=${this._deleting} @click=${() => this._rejectModal()}>Close</uui-button>
            </umb-body-layout>
        `;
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
                ${this.#renderMetadata("Start time", formatDate(execution.startTime))}
                ${this.#renderMetadata("Create date", formatDate(execution.createDate))}
                ${this.#renderMetadata("Duration", formatDuration(execution.result?.duration)) }
                ${this.#renderMetadata("Execution key", html`<code>${execution.key}</code>`)}

            </dl>

            <!--
            <div class="execution-key">
                <small>Execution key</small>
                <div>
                    <code>${execution.key}</code>
                </div>
            </div>
            -->

            <div class="execution-actions">

                <uui-button look="outline" label="Copy link" @click=${this.#copyLink}>
                    <uui-icon name="icon-link"></uui-icon>
                    Copy link
                </uui-button>

                <uui-button
                    look="outline"
                    color="danger"
                    label="Delete result"
                    ?disabled=${this._deleting}
                    @click=${this.#deleteExecution}>

                    <uui-icon name="icon-trash"></uui-icon>
                    Delete result

                </uui-button>

            </div>

            <div class="copy-feedback" role="status">${this._copyMessage}</div>
            ${this._copyFailed ? html`<input class="copy-url" aria-label="Execution link" readonly .value=${this.data?.url ?? getExecutionUrl(execution.key)} @focus=${event => event.target.select()}>` : nothing}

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

    static styles = css`
        :host { display: block; height: 100%; color: var(--uui-color-text); }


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
            flex-wrap: wrap;
            gap: 8px;
            margin-bottom: 20px;
        }

        .copy-feedback:not(:empty), .copy-url {
            margin-bottom: 12px;
        }

        .copy-url {
            width: 100%;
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
    `;

}

customElements.define("limbo-task-execution-modal", LimboTaskExecutionModalElement);
export default LimboTaskExecutionModalElement;
