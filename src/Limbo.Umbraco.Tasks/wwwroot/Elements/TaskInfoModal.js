import { html, css, nothing } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT } from "@umbraco-cms/backoffice/notification";
import { getTaskUrl } from "@limbo-tasks/elements/utils";

export class LimboTaskInfoModalElement extends UmbModalBaseElement {

    static properties = {
        _copyMessage: { state: true },
        _copyFailed: { state: true }
    };

    #notificationContext;

    constructor() {
        super();
        this._copyMessage = "";
        this._copyFailed = false;
        this.consumeContext(UMB_NOTIFICATION_CONTEXT, context => this.#notificationContext = context);
    }

    async #copyLink() {
        const url = getTaskUrl(this.data?.packageAlias, this.data?.alias);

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

    render() {

        const task = this.data ?? {};

        return html`
            <umb-body-layout headline="Task information">
                <div class="content">
                    <h2>${task.name}</h2>

                    ${task.description ? html`<p>${task.description}</p>` : nothing}

                    <dl>
                        ${this.#renderValue("Alias", task.alias)}
                        ${this.#renderValue("Package", task.packageName)}
                        ${this.#renderValue("Package alias", task.packageAlias)}
                    </dl>

                    <div class="copy-feedback" role="status">${this._copyMessage}</div>
                    ${this._copyFailed ? html`<input class="copy-url" aria-label="Task link" readonly .value=${getTaskUrl(task.packageAlias, task.alias)} @focus=${event => event.target.select()}>` : nothing}
                </div>

                <uui-button slot="actions" look="secondary" label="Copy link" @click=${this.#copyLink}>
                    <uui-icon name="icon-link"></uui-icon>
                    Copy link
                </uui-button>
                <uui-button slot="actions" look="secondary" label="Close" @click=${() => this._rejectModal()}>Close</uui-button>
            </umb-body-layout>
        `;

    }

    #renderValue(label, value) {
        if (value === null || value === undefined || value === "") return nothing;

        return html`
            <div>
                <dt>${label}</dt>
                <dd>${value}</dd>
            </div>
        `;
    }

    static styles = css`
        :host {
            display: block;
            height: 100%;
            color: var(--uui-color-text);
        }

        .content {
            padding: 16px;
        }

        h2, p {
            margin: 0;
        }

        h2 {
            font-size: 20px;
            margin-bottom: 4px;
        }

        p {
            color: var(--uui-color-text-alt);
            margin-bottom: 20px;
        }

        dl {
            display: grid;
            gap: 12px;
            margin: 20px 0 0;
        }

        dt {
            color: var(--uui-color-text-alt);
            font-size: 12px;
            margin-bottom: 3px;
        }

        dd {
            margin: 0;
            overflow-wrap: anywhere;
        }

        .copy-feedback:not(:empty),
        .copy-url {
            margin-top: 16px;
        }

        .copy-url {
            width: 100%;
        }
    `;

}

customElements.define("limbo-task-info-modal", LimboTaskInfoModalElement);

export default LimboTaskInfoModalElement;
