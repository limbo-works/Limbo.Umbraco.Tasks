import { html, css, nothing } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement } from "@umbraco-cms/backoffice/modal";

export class LimboTaskPackageInfoModalElement extends UmbModalBaseElement {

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

        a {
            color: var(--uui-color-interactive);
        }
    `;

}

customElements.define("limbo-task-package-info-modal", LimboTaskPackageInfoModalElement);

export default LimboTaskPackageInfoModalElement;
