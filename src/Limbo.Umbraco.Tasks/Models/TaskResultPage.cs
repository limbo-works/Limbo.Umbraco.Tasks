using System.Collections.Generic;
using Limbo.Umbraco.Tasks.Services;

namespace Limbo.Umbraco.Tasks.Models;

public class TaskResultPage {

    public required long Total { get; init; }

    public required IReadOnlyList<TaskExecution> Items { get; init; }

}