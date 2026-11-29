using System;
using System.Collections.Generic;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Limbo.Umbraco.Tasks.Composing;
using Limbo.Umbraco.Tasks.Models;
using Limbo.Umbraco.Tasks.Models.Definitions;
using Limbo.Umbraco.Tasks.Persistence;
using Microsoft.AspNetCore.Hosting;
using Newtonsoft.Json;
using Skybrud.Essentials.Json.Newtonsoft.Serialization;
using Umbraco.Cms.Core.Extensions;
using Umbraco.Cms.Infrastructure.Scoping;

namespace Limbo.Umbraco.Tasks.Services;

public class TasksService {

    private readonly IWebHostEnvironment _webHostEnvironment;

    private readonly IScopeProvider _scopeProvider;

    private readonly TaskRegistry _registry;

    private readonly ITaskResultStore _store;

    #region Constructors

    public TasksService(IWebHostEnvironment webHostEnvironment, IScopeProvider scopeProvider, TaskRegistry registry, ITaskResultStore store) {
        _webHostEnvironment = webHostEnvironment;
        _scopeProvider = scopeProvider;
        _registry = registry;
        _store = store;
    }

    #endregion

    #region Package methods

    /// <summary>
    /// Gets a list of all registered packages.
    /// </summary>
    public IReadOnlyList<PackageDefinition> GetPackages() {
        return _registry.Packages;
    }

    /// <summary>
    /// Gets the package with the specified <paramref name="packageAlias"/>,
    /// or <see langword="null"/> if the package is not registered.
    /// </summary>
    public PackageDefinition? GetPackage(string packageAlias) {
        return _registry.GetPackage(packageAlias);
    }

    #endregion

    #region Task methods

    /// <summary>
    /// Gets a list of all registered tasks.
    /// </summary>
    public IReadOnlyList<TaskDefinition> GetTasks() {
        return _registry.Tasks;
    }

    /// <summary>
    /// Gets a list of registered tasks belonging to the specified package.
    /// </summary>
    public IReadOnlyList<TaskDefinition> GetTasks(string packageAlias) {
        return _registry.GetTasks(packageAlias);
    }

    /// <summary>
    /// Gets the task with the specified aliases, or <see langword="null"/>
    /// if the task is not registered.
    /// </summary>
    public TaskDefinition? GetTask(string packageAlias, string taskAlias) {
        return _registry.GetTask(packageAlias, taskAlias);
    }

    #endregion

    #region Result methods

    /// <summary>
    /// Saves the specified <paramref name="result"/> as a new execution
    /// of the specified <paramref name="task"/>.
    /// </summary>
    public Task<Guid> SaveResult(TaskDefinition task, ITaskItem result, CancellationToken cancellationToken = default) {
        ArgumentNullException.ThrowIfNull(task);
        return SaveResult(task.PackageAlias, task.Package.Version, task.Alias, result, cancellationToken);
    }

    /// <summary>
    /// Saves the specified <paramref name="result"/> as a new execution
    /// of the task identified by the specified aliases.
    /// </summary>
    /// <param name="packageAlias">The alias of the package owning the task.</param>
    /// <param name="packageVersion"></param>
    /// <param name="taskAlias">The alias of the task.</param>
    /// <param name="result">The task result to be saved.</param>
    /// <param name="cancellationToken"></param>
    /// <returns>A task representing the asynchronous operation.</returns>
    public virtual async Task<Guid> SaveResult(string packageAlias, string? packageVersion, string taskAlias, ITaskItem result, CancellationToken cancellationToken = default) {

        ArgumentException.ThrowIfNullOrWhiteSpace(packageAlias);
        ArgumentException.ThrowIfNullOrWhiteSpace(taskAlias);
        ArgumentNullException.ThrowIfNull(result);

        // Umbraco's application ID is based on a hash of the site's content path. Since the solution may be hosted
        // on two different servers using the same path on the disk, the ID is not guaranteed to be unique - which
        // therefore might be a problem
        string applicationId = _webHostEnvironment.GetTemporaryApplicationId();

        // Create the database DTO
        TaskResultDto dto = new() {
            Key = Guid.CreateVersion7(),
            PackageAlias = packageAlias,
            PackageVersion = packageVersion,
            TaskAlias = taskAlias,
            Status = result.Status.ToString(),
            MachineName = Environment.MachineName,
            ApplicationId = applicationId,
            StartTime = result.StartTime?.ToUniversalTime().DateTime,
            CreateDate = DateTime.UtcNow,
            Data = JsonConvert.SerializeObject(result, new JsonSerializerSettings {
                ContractResolver = new CamelCaseJsonContractResolver()
            })
        };

        // Create a new database scope
        using IScope scope = _scopeProvider.CreateScope();

        // Insert the task into the database
        await scope.Database.InsertAsync(dto, cancellationToken);

        // Complete the scope
        scope.Complete();

        return dto.Key;

    }

    /// <summary>
    /// Gets the execution with the specified <paramref name="id"/>,
    /// or <see langword="null"/> if no matching execution is found.
    /// </summary>
    public Task<TaskExecution?> GetResult(Guid id, CancellationToken cancellationToken = default) {
        return _store.GetResult(id, cancellationToken);
    }

    /// <summary>
    /// Gets a page of results across all packages and tasks.
    /// </summary>
    public Task<TaskResultPage> GetResults(CancellationToken cancellationToken = default) {
        return GetResults(new TaskResultQuery(), cancellationToken);
    }

    /// <summary>
    /// Gets a page of results belonging to the specified package.
    /// </summary>
    public Task<TaskResultPage> GetResults(string packageAlias, CancellationToken cancellationToken = default) {

        return GetResults(new TaskResultQuery {
            PackageAlias = packageAlias
        }, cancellationToken);

    }

    /// <summary>
    /// Gets a page of results belonging to the task identified
    /// by the specified aliases.
    /// </summary>
    public Task<TaskResultPage> GetResults(string packageAlias, string taskAlias, CancellationToken cancellationToken = default) {
        return GetResults(new TaskResultQuery {
            PackageAlias = packageAlias,
            TaskAlias = taskAlias
        }, cancellationToken);
    }

    /// <summary>
    /// Gets a page of results belonging to the specified
    /// <paramref name="task"/>.
    /// </summary>
    public Task<TaskResultPage> GetResults(TaskDefinition task, CancellationToken cancellationToken = default) {
        ArgumentNullException.ThrowIfNull(task);
        return GetResults(task.PackageAlias, task.Alias, cancellationToken);
    }

    /// <summary>
    /// Gets a page of results matching the specified
    /// <paramref name="query"/>.
    /// </summary>
    public Task<TaskResultPage> GetResults(TaskResultQuery query, CancellationToken cancellationToken = default) {
        ArgumentNullException.ThrowIfNull(query);
        if (query.Skip < 0) throw new ArgumentOutOfRangeException(nameof(query), "Skip cannot be negative.");
        if (query.Take is < 1 or > 1000) throw new ArgumentOutOfRangeException(nameof(query), "Take must be between 1 and 1000.");
        if (query.From > query.To) throw new ArgumentException("From cannot be greater than To.", nameof(query));
        return _store.GetResults(query, cancellationToken);
    }

    /// <summary>
    /// Gets the latest result of the task identified by the specified
    /// aliases, or <see langword="null"/> if no results are found.
    /// </summary>
    public async Task<TaskExecution?> GetLatestResult(string packageAlias, string taskAlias, CancellationToken cancellationToken = default) {

        TaskResultPage page = await GetResults(new TaskResultQuery {
            PackageAlias = packageAlias,
            TaskAlias = taskAlias,
            Take = 1
        }, cancellationToken);

        return page.Items.FirstOrDefault();

    }

    /// <summary>
    /// Gets the latest result of the specified <paramref name="task"/>,
    /// or <see langword="null"/> if no results are found.
    /// </summary>
    public Task<TaskExecution?> GetLatestResult(TaskDefinition task, CancellationToken cancellationToken = default) {

        ArgumentNullException.ThrowIfNull(task);

        return GetLatestResult(task.PackageAlias, task.Alias, cancellationToken);

    }

    /// <summary>
    /// Deletes the execution with the specified <paramref name="id"/>.
    /// Returns <see langword="true"/> if the execution was deleted;
    /// otherwise, <see langword="false"/>.
    /// </summary>
    public Task<bool> DeleteResult(Guid id, CancellationToken cancellationToken = default) {
        return _store.Delete(id, cancellationToken);
    }

    #endregion

}