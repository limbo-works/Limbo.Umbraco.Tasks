using System;
using System.Threading.Tasks;
using Limbo.Umbraco.Tasks.Models;
using Limbo.Umbraco.Tasks.Models.Definitions;
using Limbo.Umbraco.Tasks.Services;
using Microsoft.Extensions.Options;
using Umbraco.Cms.Core;
using Umbraco.Cms.Core.Services;
using Umbraco.Cms.Core.Sync;

namespace Limbo.Umbraco.Tasks;

/// <summary>
/// Helper class for running tasks inside Umbraco.
/// </summary>
public class TaskHelper {

    private readonly IRuntimeState _runtimeState;
    private readonly IServerRoleAccessor _serverRoleAccessor;
    private readonly TasksService _tasksService;

    #region Properties

    /// <summary>
    /// Gets the current runtime level, via the injected <see cref="IRuntimeState"/>.
    /// </summary>
    public RuntimeLevel RuntimeLevel => _runtimeState.Level;

    /// <summary>
    /// Gets the current server role, via the injected <see cref="IServerRoleAccessor"/>.
    /// </summary>
    [Obsolete("Use the 'CurrentServerRole' property instead.")]
    public ServerRole ServerRole => _serverRoleAccessor.CurrentServerRole;

    /// <summary>
    /// Gets the current server role, via the injected <see cref="IServerRoleAccessor"/>.
    /// </summary>
    public ServerRole CurrentServerRole => _serverRoleAccessor.CurrentServerRole;

    /// <summary>
    /// Gets a reference to the <see cref="TimeProvider"/>.
    /// </summary>
    public TimeProvider TimeProvider { get; }

    #endregion

    #region Constructors

    /// <summary>
    /// Initializes a new task helper instance.
    /// </summary>
    /// <param name="runtimeState">A reference to the current <see cref="IRuntimeState"/>.</param>
    /// <param name="serverRoleAccessor">A reference to the current <see cref="IServerRoleAccessor"/>.</param>
    /// <param name="timeProvider">A reference to the current <see cref="TimeProvider"/>.</param>
    /// <param name="tasksService">A reference to the current <see cref="TasksService"/>.</param>
    public TaskHelper(IRuntimeState runtimeState, IServerRoleAccessor serverRoleAccessor, TimeProvider timeProvider, TasksService tasksService) {
        TimeProvider = timeProvider;
        _runtimeState = runtimeState;
        _serverRoleAccessor = serverRoleAccessor;
        _tasksService = tasksService;
    }

    /// <summary>
    /// Initializes a new task helper instance.
    /// </summary>
    /// <param name="taskHelper">Another <see cref="TaskHelper"/> instance.</param>
    protected TaskHelper(TaskHelper taskHelper) {
        _runtimeState = taskHelper._runtimeState;
        _serverRoleAccessor = taskHelper._serverRoleAccessor;
        _tasksService = taskHelper._tasksService;
        TimeProvider = taskHelper.TimeProvider;
    }

    #endregion

    #region Member methods

    /// <summary>
    /// Saves the specified task result to the database.
    /// </summary>
    /// <param name="packageAlias">The alias of the package owning the task.</param>
    /// <param name="packageVersion"></param>
    /// <param name="taskAlias">The alias of the task.</param>
    /// <param name="result">The task result to be saved.</param>
    /// <returns>A task representing the asynchronous operation.</returns>
    [Obsolete("Use the 'SaveResult(TaskDefinition task, ITaskItem result)' method instead.")]
    public virtual async Task<Guid> SaveTask(string packageAlias, string? packageVersion, string taskAlias, ITaskItem result) {
        return await SaveResult(packageAlias, packageVersion, taskAlias, result);
    }

    /// <summary>
    /// Saves the specified task result to the database.
    /// </summary>
    /// <param name="task">The task definition.</param>
    /// <param name="result">The task result to be saved.</param>
    /// <returns>A task representing the asynchronous operation.</returns>
    [Obsolete("Use the 'SaveResult(TaskDefinition task, ITaskItem result)' method instead.")]
    public virtual async Task<Guid> SaveTask(TaskDefinition task, ITaskItem result) {
        return await SaveResult(task.Package.Alias, task.Package.Version, task.Alias, result);
    }

    /// <summary>
    /// Saves the specified task result to the database.
    /// </summary>
    /// <param name="packageAlias">The alias of the package owning the task.</param>
    /// <param name="packageVersion"></param>
    /// <param name="taskAlias">The alias of the task.</param>
    /// <param name="result">The task result to be saved.</param>
    /// <returns>A task representing the asynchronous operation.</returns>
    public virtual async Task<Guid> SaveResult(string packageAlias, string? packageVersion, string taskAlias, ITaskItem result) {
        return await _tasksService.SaveResult(packageAlias, packageVersion, taskAlias, result);
    }

    /// <summary>
    /// Saves the specified task result to the database.
    /// </summary>
    /// <param name="task">The task definition.</param>
    /// <param name="result">The task result to be saved.</param>
    /// <returns>A task representing the asynchronous operation.</returns>
    public virtual async Task<Guid> SaveResult(TaskDefinition task, ITaskItem result) {
        return await _tasksService.SaveResult(task.Package.Alias, task.Package.Version, task.Alias, result);
    }

    #endregion

}

public class TaskHelper<TSettings> : TaskHelper where TSettings : class {

    private readonly IOptions<TSettings> _settings;

    private readonly TaskHelper _taskHelper;

    #region Properties

    public TSettings Settings => _settings.Value;

    #endregion


    #region Constructors

    public TaskHelper(IOptions<TSettings> settings, TaskHelper taskHelper) : base(taskHelper) {
        _settings = settings;
        _taskHelper = taskHelper;
    }

    #endregion

    #region Member methods

    public override async Task<Guid> SaveResult(string packageAlias, string? packageVersion, string taskAlias, ITaskItem result) {
        return await _taskHelper.SaveResult(packageAlias, packageVersion, taskAlias, result);
    }

    /// <summary>
    /// Saves the specified task result to the database.
    /// </summary>
    /// <param name="task">The task definition.</param>
    /// <param name="result">The task result to be saved.</param>
    /// <returns>A task representing the asynchronous operation.</returns>
    public override async Task<Guid> SaveResult(TaskDefinition task, ITaskItem result) {
        return await _taskHelper.SaveResult(task.Package.Alias, task.Package.Version, task.Alias, result);
    }

    #endregion

}