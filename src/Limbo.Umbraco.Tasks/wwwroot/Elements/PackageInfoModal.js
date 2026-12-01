import { html, css, nothing } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement } from "@umbraco-cms/backoffice/modal";
import { UMB_NOTIFICATION_CONTEXT } from "@umbraco-cms/backoffice/notification";
import { getPackageUrl } from "@limbo-tasks/elements/utils";

export class LimboTaskPackageInfoModalElement extends UmbModalBaseElement {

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
        const url = getPackageUrl(this.data?.alias);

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

        const packageInfo = this.data ?? {};
        const assembly = packageInfo.assembly;
        const metadata = Object.entries(assembly?.metadata ?? {});

        return html`
            <umb-body-layout headline="Package information">
                <div class="content">
                    <h2>${packageInfo.name}</h2>

                    ${packageInfo.description ? html`<p>${packageInfo.description}</p>` : nothing}

                    <dl>
                        ${this.#renderValue("Alias", packageInfo.alias)}
                        ${this.#renderValue("Version", packageInfo.version)}
                    </dl>

                    <div class="copy-feedback" role="status">${this._copyMessage}</div>
                    ${this._copyFailed ? html`<input class="copy-url" aria-label="Package link" readonly .value=${getPackageUrl(packageInfo.alias)} @focus=${event => event.target.select()}>` : nothing}

                    ${assembly ? html`
                        <h3>Assembly</h3>
                        <dl>
                            ${this.#renderValue("Name", assembly.name)}
                            ${this.#renderValue("Full name", assembly.fullName)}
                            ${this.#renderValue("Version", assembly.version)}
                            ${this.#renderValue("Informational version", assembly.informationalVersion)}
                            ${this.#renderValue("File version", assembly.fileVersion)}
                            ${this.#renderValue("Product", assembly.product)}
                            ${this.#renderValue("Company", assembly.company)}
                            ${this.#renderValue("Description", assembly.description)}
                            ${this.#renderValue("Copyright", assembly.copyright)}
                            ${metadata.map(([key, value]) => this.#renderValue(key, value))}
                        </dl>
                    ` : html`<p>No assembly information is available for this package.</p>`}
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

        const isUrl = typeof value === "string" && /^https?:\/\//i.test(value);
        const renderedValue = isUrl
            ? html`<a href=${value} target="_blank" rel="noopener noreferrer">${value}</a>`
            : value;

        return html`
            <div>
                <dt>${label}</dt>
                <dd>${renderedValue}</dd>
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

        h2, h3, p {
            margin: 0;
        }

        h2 {
            font-size: 20px;
            margin-bottom: 4px;
        }

        h3 {
            font-size: 15px;
            margin: 24px 0 12px;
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

        dl > div {
            min-width: 0;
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

        a {
            color: var(--uui-color-interactive);
        }
    `;

}

customElements.define("limbo-task-package-info-modal", LimboTaskPackageInfoModalElement);

export default LimboTaskPackageInfoModalElement;
