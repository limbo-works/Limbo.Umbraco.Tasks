import { html, css, nothing } from "@umbraco-cms/backoffice/external/lit";
import { UmbModalBaseElement } from "@umbraco-cms/backoffice/modal";

export class LimboTaskInfoModalElement extends UmbModalBaseElement {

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
                </div>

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
    `;

}

customElements.define("limbo-task-info-modal", LimboTaskInfoModalElement);

export default LimboTaskInfoModalElement;
