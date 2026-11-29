using System;
using System.Threading.Tasks;
using Limbo.Umbraco.Tasks.Models;
using Limbo.Umbraco.Tasks.Services;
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
    public ServerRole ServerRole => _serverRoleAccessor.CurrentServerRole;

    #endregion

    #region Constructors

    /// <summary>
    /// Initializes a new task helper instance.
    /// </summary>
    /// <param name="runtimeState">A reference to the current <see cref="IRuntimeState"/>.</param>
    /// <param name="serverRoleAccessor">A reference to the current <see cref="IServerRoleAccessor"/>.</param>
    /// <param name="tasksService">A reference to the current <see cref="TasksService"/>.</param>
    public TaskHelper(IRuntimeState runtimeState, IServerRoleAccessor serverRoleAccessor, TasksService tasksService) {
        _runtimeState = runtimeState;
        _serverRoleAccessor = serverRoleAccessor;
        _tasksService = tasksService;
    }

    #endregion

    #region Member methods

    /// <summary>
    /// Saves the specified task to the database.
    /// </summary>
    /// <param name="packageAlias">The alias of the package owning the task.</param>
    /// <param name="packageVersion"></param>
    /// <param name="taskAlias">The alias of the task.</param>
    /// <param name="task">The task to be saved.</param>
    /// <returns>A task representing the asynchronous operation.</returns>
    public virtual async Task<Guid> SaveTask(string packageAlias, string? packageVersion, string taskAlias, ITaskItem task) {
        return await _tasksService.SaveResult(packageAlias, packageVersion, taskAlias, task);
    }

    #endregion

}