using System;

namespace Limbo.Umbraco.Tasks.Models;

public class TaskExecution {

    public required Guid Key { get; init; }

    public required string PackageAlias { get; init; }

    public required string PackageName { get; init; }

    public string? PackageVersion { get; init; }

    public required string TaskAlias { get; init; }

    public required string TaskName { get; init; }

    public required TaskStatus Status { get; init; }

    public required string MachineName { get; init; }

    public required string ApplicationId { get; init; }

    public required DateTimeOffset? StartTime { get; init; }

    public required DateTimeOffset CreateDate { get; init; }

    public required ITaskItem Result { get; init; }

}