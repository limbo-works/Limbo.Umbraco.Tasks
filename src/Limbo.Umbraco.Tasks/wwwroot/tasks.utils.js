import { unsafeHTML } from "@umbraco-cms/backoffice/external/lit";

export const taskStatuses = [
    "Pending",
    "Completed",
    "Aborted",
    "Failed"
];

export function getStatusInfo(status) {

    switch (status) {

        case "Completed":
            return {
                label: "Completed",
                color: "positive",
                icon: "icon-check"
            };

        case "Failed":
            return {
                label: "Failed",
                color: "danger",
                icon: "icon-alert"
            };

        case "Aborted":
            return {
                label: "Aborted",
                color: "warning",
                icon: "icon-stop"
            };

        case "Pending":
            return {
                label: "Pending",
                color: "default",
                icon: "icon-time"
            };

        default:
            return {
                label: status || "Unknown",
                color: "default",
                icon: "icon-help"
            };

    }

}

export function formatDate(value) {

    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return String(value);

    return new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "medium"
    }).format(date);

}

export function formatDuration(seconds) {

    if (seconds === undefined || seconds === null) return "—";

    const value = Number(seconds);

    if (!Number.isFinite(value)) return "—";

    if (value < 1) {
        return `${Math.round(value * 1000)} ms`;
    }

    if (value < 60) {
        return `${Number(value.toFixed(2))} s`;
    }

    if (value < 3600) {

        const minutes = Math.floor(value / 60);
        const remaining = Math.floor(value % 60);

        return `${minutes}m ${remaining}s`;

    }

    const hours = Math.floor(value / 3600);
    const minutes = Math.floor((value % 3600) / 60);

    return `${hours}h ${minutes}m`;

}

export function getErrorMessage(error) {
    return error instanceof Error ? error.message : String(error);
}

export function safeHTML(value, allowedTags = []) {

    const allowed = new Set(allowedTags.map(tag => tag.toLowerCase()));
    const source = document.createElement("template");
    const target = document.createElement("template");

    source.innerHTML = value ?? "";

    function sanitize(node, parent) {

        if (node.nodeType === Node.TEXT_NODE) {
            parent.appendChild(document.createTextNode(node.textContent));
            return;
        }

        if (node.nodeType !== Node.ELEMENT_NODE) return;

        const tag = node.localName;

        if (node.namespaceURI !== "http://www.w3.org/1999/xhtml") return;
        if (["script", "style", "template", "iframe", "object", "embed"].includes(tag)) return;

        if (allowed.has(tag)) {
            const element = document.createElement(tag);

            for (const child of node.childNodes) {
                sanitize(child, element);
            }

            parent.appendChild(element);
        } else {
            for (const child of node.childNodes) {
                sanitize(child, parent);
            }
        }

    }

    for (const node of source.content.childNodes) {
        sanitize(node, target.content);
    }

    return unsafeHTML(target.innerHTML);

}

export const executionQueryParameter = "execution";
export const packageQueryParameter = "package";
export const taskQueryParameter = "task";

export function getExecutionUrl(key, href = window.location.href) {
    const url = new URL(href);
    url.searchParams.set(executionQueryParameter, key);
    return url.href;
}

export function getPackageUrl(alias, href = window.location.href) {
    const url = new URL(href);
    url.searchParams.delete(executionQueryParameter);
    url.searchParams.delete(taskQueryParameter);
    url.searchParams.set(packageQueryParameter, alias);
    return url.href;
}

export function getTaskUrl(packageAlias, taskAlias, href = window.location.href) {
    const url = new URL(href);
    url.searchParams.delete(executionQueryParameter);
    url.searchParams.set(packageQueryParameter, packageAlias);
    url.searchParams.set(taskQueryParameter, taskAlias);
    return url.href;
}
