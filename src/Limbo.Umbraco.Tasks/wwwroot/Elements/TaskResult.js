import { UmbLitElement } from "@umbraco-cms/backoffice/lit-element";
import { html, css, nothing, unsafeHTML } from "@umbraco-cms/backoffice/external/lit";
import { safeHTML } from "@limbo-tasks/elements/utils";

const statuses = {
    Pending: {
        icon: "icon-time",
        color: "default",
        label: "Pending"
    },
    Completed: {
        icon: "icon-check",
        color: "positive",
        label: "Completed"
    },
    Aborted: {
        icon: "icon-stop",
        color: "warning",
        label: "Aborted"
    },
    Failed: {
        icon: "icon-alert",
        color: "danger",
        label: "Failed"
    }
};

const actions = {
    NotModified: {
        color: "default",
        label: "Not modified"
    },
    Added: {
        color: "positive",
        label: "Added"
    },
    Updated: {
        color: "default",
        label: "Updated"
    },
    Deleted: {
        color: "danger",
        label: "Deleted"
    },
    Rejected: {
        color: "warning",
        label: "Rejected"
    }
};

export class LimboTaskResultElement extends UmbLitElement {

    static properties = {
        result: { attribute: false },
        expandDepth: { type: Number, attribute: "expand-depth" }
    };

    constructor() {
        super();

        this.result = null;
        this.expandDepth = 2;
    }

    render() {

        if (!this.result) {
            return html`
                <div class="empty">
                    No task result available.
                </div>
            `;
        }

        return html`
            <div class="toolbar">
                <strong>Task result</strong>
                <div class="toolbar-actions">
                    <uui-button
                        compact
                        look="secondary"
                        label="Expand all"
                        @click=${() => this.#toggleAll(true)}>
                    </uui-button>
                    <uui-button
                        compact
                        look="secondary"
                        label="Collapse all"
                        @click=${() => this.#toggleAll(false)}>
                    </uui-button>
                </div>
            </div>

            <div class="tree">
                ${this.#renderItem(this.result, 0)}
            </div>
        `;

    }

    #renderItem(item, depth) {

        const items = item.items ?? [];
        const expandable = items.length > 0 || !!item.exception;

        if (!expandable) {
            return html`
                <div class="task leaf">
                    ${this.#renderHeader(item)}
                </div>
            `;
        }

        return html`
            <details class="task branch" ?open=${depth < this.expandDepth}>
                <summary>
                    ${this.#renderHeader(item, true)}
                </summary>
                <div class="task-content">
                    ${item.exception ? this.#renderException(item.exception) : nothing}
                    ${items.length > 0 ? html`
                        <div class="children">
                            ${items.map(child => this.#renderItem(child, depth + 1))}
                        </div>
                    ` : nothing}
                </div>
            </details>
        `;

    }

    #renderHeader(item, expandable = false) {

        const status = statuses[item.status] ?? {
            icon: "icon-help",
            color: "default",
            label: item.status ?? "Unknown"
        };

        const duration = this.#formatDuration(item.duration);
        const startTime = this.#formatStartTime(item.startTime);

        return html`
            <div class="task-header">
                <span class="expander">
                    ${expandable ? html`<uui-icon name="icon-navigation-right"></uui-icon>` : nothing}
                </span>
                <uui-icon
                    class="status-icon"
                    data-color=${status.color}
                    name=${status.icon}
                    title=${status.label}
                    aria-label=${status.label}>
                </uui-icon>
                <div class="task-info">
                    <div class="task-name">
                        ${safeHTML(item.name, ["strong", "code", "u"])}
                    </div>
                    <!--${item.type ? html`<div class="task-type">${item.type}</div>` : nothing}-->
                    ${item.message ? html`<div class="task-message">${safeHTML(item.message, ["strong", "code", "u"])}</div>` : nothing}
                </div>
                <div class="task-meta">
                    ${this.#renderAction(item.action)}
                    <uui-tag
                        look="secondary"
                        color=${status.color}>
                        ${status.label}
                    </uui-tag>
                    <span
                        class="duration"
                        title=${startTime ? `Started: ${startTime}` : nothing}>
                        ${duration ?? "—"}
                    </span>
                </div>
            </div>
        `;

    }

    #renderAction(action) {

        if (!action || action === "None") return nothing;

        const config = actions[action] ?? {
            color: "default",
            label: action
        };

        return html`
            <uui-tag
                look="secondary"
                color=${config.color}>
                ${config.label}
            </uui-tag>
        `;

    }

    #renderException(exception, inner = false) {

        const {
            className,
            message,
            stackTrace,
            innerException,
            ...additionalProperties
        } = exception;

        const properties = Object.entries(additionalProperties);

        return html`
            <div class="exception">

                <div class="exception-heading">
                    <uui-icon name="icon-alert"></uui-icon>
                    <strong>
                        ${inner ? "Inner exception" : "Exception"}
                    </strong>
                </div>

                ${className ? html`<div class="exception-type">${className}</div>` : nothing}

                ${message ? html`<div class="exception-message">${message}</div>` : nothing}

                ${properties.length > 0
                ? html`
                        <details class="exception-details">
                            <summary>Additional properties</summary>
                            <dl>
                                ${properties.map(([key, value]) => html`
                                    <dt>${key}</dt>
                                    <dd>${this.#formatValue(value)}</dd>
                                `)}
                            </dl>
                        </details>
                    `
                : nothing}

                ${stackTrace
                ? html`
                        <details class="exception-details">
                            <summary>Stack trace</summary>
                            <pre>${stackTrace}</pre>
                        </details>
                    `
                : nothing}

                ${innerException
                ? this.#renderException(innerException, true)
                : nothing}

            </div>
        `;

    }

    #formatValue(value) {

        if (value === null) return "null";

        if (typeof value === "object") {
            return JSON.stringify(value, null, 2);
        }

        return String(value);

    }

    #formatDuration(value) {

        if (value === null || value === undefined) return null;

        if (typeof value !== "number" || !Number.isFinite(value)) {
            return String(value);
        }

        if (value < 1) return `${Math.round(value * 1000)} ms`;
        if (value < 60) return `${value.toFixed(2)} s`;

        const seconds = Math.floor(value);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);

        if (hours > 0) {
            return `${hours}h ${minutes % 60}m ${seconds % 60}s`;
        }

        return `${minutes}m ${seconds % 60}s`;

    }

    #formatStartTime(value) {

        if (value === null || value === undefined) return null;

        // Handle Unix timestamps in seconds or milliseconds.
        if (typeof value === "number") {
            value = Math.abs(value) < 1e11 ? value * 1000 : value;
        }

        if (typeof value !== "string" && typeof value !== "number") {
            return this.#formatValue(value);
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return String(value);

        return date.toLocaleString();

    }

    #toggleAll(open) {

        this.renderRoot.querySelectorAll("details.branch").forEach(element => {
            element.open = open;
        });

    }

    static styles = css`

        :host {
            display: block;
            min-width: 0;
        }

        .toolbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            flex-wrap: wrap;
            gap: var(--uui-size-space-3);
            padding: var(--uui-size-space-4);
            border-bottom: 1px solid var(--uui-color-border);
        }

        .toolbar-actions {
            display: flex;
            gap: var(--uui-size-space-2);
        }

        .tree {
            padding: var(--uui-size-space-3);
        }

        .task {
            min-width: 0;
        }

        .task > summary {
            display: block;
            cursor: pointer;
            list-style: none;
        }

        .task > summary::-webkit-details-marker {
            display: none;
        }

        .task > summary:focus-visible {
            outline: 2px solid var(--uui-color-focus);
            outline-offset: -2px;
            border-radius: 4px;
        }

        .task-header {
            display: flex;
            align-items: flex-start;
            gap: var(--uui-size-space-3);
            padding: var(--uui-size-space-3);
            border-radius: 4px;
        }

        summary:hover > .task-header {
            background: var(--uui-color-surface-alt);
        }

        .expander {
            display: flex;
            align-items: center;
            justify-content: center;
            flex: 0 0 16px;
            height: 20px;
        }

        .expander uui-icon {
            font-size: 12px;
            transition: transform 120ms ease;
        }

        details[open] > summary .expander uui-icon {
            transform: rotate(90deg);
        }

        .status-icon {
            flex-shrink: 0;
            font-size: 18px;
            line-height: 20px;
        }

        [data-color="default"] {
            color: var(--uui-color-text-alt);
        }

        [data-color="positive"] {
            color: var(--uui-color-positive);
        }

        [data-color="warning"] {
            color: var(--uui-color-warning);
        }

        [data-color="danger"] {
            color: var(--uui-color-danger);
        }

        .task-info {
            flex: 1;
            min-width: 0;
            overflow-wrap: anywhere;
        }

        .task-name {
            font-weight: 600;
            line-height: 20px;
            code {
                background: #efefef;
                padding: 2px 4px;
                border-radius: 3px;
            }
        }

        .task-type {
            font-size: 11px;
            color: var(--uui-color-text-alt);
        }

        .task-message {
            margin-top: var(--uui-size-space-1);
            font-size: 12px;
            color: var(--uui-color-text-alt);
            white-space: pre-wrap;
            code {
                background: #efefef;
                padding: 2px 4px;
                border-radius: 3px;
            }
        }

        .task-meta {
            display: flex;
            align-items: center;
            justify-content: flex-end;
            flex-wrap: wrap;
            gap: var(--uui-size-space-2);
            flex-shrink: 0;
        }

        .duration {
            min-width: 72px;
            text-align: right;
            white-space: nowrap;
            font-size: 12px;
            font-variant-numeric: tabular-nums;
            color: var(--uui-color-text-alt);
        }

        .task-content {
            margin-left: 19px;
            padding-left: var(--uui-size-space-3);
            border-left: 1px solid var(--uui-color-border);
        }

        .exception {
            margin: var(--uui-size-space-2) 0;
            padding: var(--uui-size-space-4);
            border: 1px solid var(--uui-color-border);
            border-left: 3px solid var(--uui-color-danger);
            border-radius: 4px;
            background: var(--uui-color-surface-alt);
            overflow-wrap: anywhere;
        }

        .exception-heading {
            display: flex;
            align-items: center;
            gap: var(--uui-size-space-2);
            color: var(--uui-color-danger);
        }

        .exception-type {
            margin-top: var(--uui-size-space-2);
            font-family: monospace;
            font-size: 12px;
            font-weight: 600;
        }

        .exception-message {
            margin-top: var(--uui-size-space-2);
            white-space: pre-wrap;
        }

        .exception-details {
            margin-top: var(--uui-size-space-3);
            font-size: 12px;
        }

        .exception-details > summary {
            cursor: pointer;
            color: var(--uui-color-text-alt);
        }

        .exception pre {
            max-height: 400px;
            overflow: auto;
            padding: var(--uui-size-space-3);
            background: var(--uui-color-surface);
            border: 1px solid var(--uui-color-border);
            border-radius: 4px;
            font-size: 12px;
            white-space: pre-wrap;
            overflow-wrap: anywhere;
        }

        .exception dl {
            display: grid;
            grid-template-columns: minmax(0, auto) minmax(0, 1fr);
            gap: var(--uui-size-space-2);
        }

        .exception dt {
            font-weight: 600;
        }

        .exception dd {
            margin: 0;
            white-space: pre-wrap;
            font-family: monospace;
        }

        .exception > .exception {
            margin-top: var(--uui-size-space-4);
            margin-bottom: 0;
        }

        .empty {
            padding: var(--uui-size-space-5);
            text-align: center;
            color: var(--uui-color-text-alt);
        }

        @media (max-width: 700px) {

            .task-header {
                flex-wrap: wrap;
            }

            .task-info {
                flex-basis: calc(100% - 70px);
            }

            .task-meta {
                flex-basis: 100%;
                justify-content: flex-start;
                padding-left: 46px;
                box-sizing: border-box;
            }

            .duration {
                min-width: auto;
            }

        }

    `;

}

customElements.define("limbo-task-result", LimboTaskResultElement);

export default LimboTaskResultElement;
