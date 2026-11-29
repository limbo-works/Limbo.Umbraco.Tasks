using System;
using System.Threading.Tasks;
using Limbo.Umbraco.Tasks.Models;
using Microsoft.Extensions.Logging;
using Umbraco.Cms.Infrastructure.HostedServices;

namespace Limbo.Umbraco.Tasks.Scheduling;

public abstract class TasksRecurringHostedServiceBase : RecurringHostedServiceBase {

    public TaskHelper TaskHelper { get; }

    public abstract string PackageAlias { get; }

    public abstract string? PackageVersion { get; }

    public abstract string TaskAlias { get; }

    protected TasksRecurringHostedServiceBase(ILogger? logger, TimeSpan period, TimeSpan delay, TimeProvider timeProvider, TaskHelper taskHelper) : base(logger, period, delay, timeProvider) {
        TaskHelper = taskHelper;
    }

    protected async Task<Guid> SaveTask(ITaskItem task) {
        return await TaskHelper.SaveTask(PackageAlias, PackageVersion, TaskAlias, task);
    }

}