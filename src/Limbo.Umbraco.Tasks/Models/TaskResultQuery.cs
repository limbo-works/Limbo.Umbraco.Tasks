using System;

namespace Limbo.Umbraco.Tasks.Models;

public class TaskResultQuery {

    public string? PackageAlias { get; init; }

    public string? TaskAlias { get; init; }

    public TaskStatus? Status { get; init; }

    public DateTimeOffset? From { get; init; }

    public DateTimeOffset? To { get; init; }

    public int Skip { get; init; }

    public int Take { get; init; } = 100;

}