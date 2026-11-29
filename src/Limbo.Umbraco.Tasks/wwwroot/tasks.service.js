import { UMB_AUTH_CONTEXT } from "@umbraco-cms/backoffice/auth";

export class LimboTasksService {

    #host;

    #baseUrl = "/umbraco/management/api/v1/limbo/tasks";

    constructor(host) {
        this.#host = host;
    }

    async getPackages(signal) {
        return this.#request("packages", { signal });
    }

    async getPackage(packageAlias, signal) {
        return this.#request(`packages/${encodeURIComponent(packageAlias)}`, { signal });
    }

    async getTasks(packageAlias, signal) {
        return this.#request(`packages/${encodeURIComponent(packageAlias)}/tasks`, { signal });
    }

    async getResults(options = {}, signal) {

        const {
            packageAlias,
            taskAlias,
            ...filters
        } = options;

        let path = "results";

        if (packageAlias) {
            path += `/${encodeURIComponent(packageAlias)}`;
        }

        if (taskAlias) {
            if (!packageAlias) throw new Error("A package alias must be specified when filtering by task alias.");
            path += `/${encodeURIComponent(taskAlias)}`;
        }

        const query = new URLSearchParams();

        for (const [key, value] of Object.entries(filters)) {
            if (value !== undefined && value !== null && value !== "") {
                query.set(key, value instanceof Date ? value.toISOString() : String(value));
            }
        }

        if (query.size > 0) {
            path += `?${query}`;
        }

        return this.#request(path, { signal });

    }

    async getPackageResults(packageAlias, options = {}, signal) {
        return this.getResults({ ...options, packageAlias }, signal);
    }

    async getTaskResults(packageAlias, taskAlias, options = {}, signal) {
        return this.getResults({ ...options, packageAlias, taskAlias }, signal);
    }

    async getResult(key, signal) {
        try {
            return await this.#request(`results/key/${encodeURIComponent(key)}`, { signal });
        } catch (error) {
            if (error.status === 404) throw new Error(`Execution "${key}" was not found.`);
            throw error;
        }
    }

    async deleteResult(key, signal) {
        return this.#request(`results/key/${encodeURIComponent(key)}`, {
            method: "DELETE",
            signal
        });
    }

    async #request(path, options = {}) {

        const authContext = await this.#host.getContext(UMB_AUTH_CONTEXT);
        const token = await authContext.getLatestToken();

        const response = await fetch(`${this.#baseUrl}/${path}`, {
            ...options,
            headers: {
                "Accept": "application/json",
                "Authorization": `Bearer ${token}`,
                ...options.headers
            }
        });

        if (!response.ok) {

            let message = `Request failed (${response.status} ${response.statusText}).`;

            try {

                const body = await response.text();

                if (body) {
                    try {
                        const problem = JSON.parse(body);
                        message = problem.detail || problem.title || message;
                    } catch {
                        message = body;
                    }
                }

            } catch {
                // Retain the original error message.
            }

            const error = new Error(message);
            error.status = response.status;
            throw error;

        }

        if (response.status === 204) return;

        return response.json();

    }

}