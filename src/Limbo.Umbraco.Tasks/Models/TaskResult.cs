using System;
using System.Collections.Generic;
using Newtonsoft.Json;
using Skybrud.Essentials.Time;

namespace Limbo.Umbraco.Tasks.Models;

/// <summary>
/// Class representing the immutable result of a task item.
/// </summary>
public class TaskResult : ITaskItem {

    private readonly ITaskItem _task;

    #region Properties

    public string? Type => _task.Type;

    public ITaskItem? Parent => _task.Parent;

    public string Name => _task.Name;

    public EssentialsTime? StartTime => _task.StartTime;

    public TimeSpan? Duration => _task.Duration;

    [JsonProperty(NullValueHandling = NullValueHandling.Ignore)]
    public ITaskException? Exception => _task.Exception;

    public TaskStatus Status => _task.Status;

    public TaskAction Action => _task.Action;

    public string? Message => _task.Message;

    public IReadOnlyList<ITaskItem> Items => _task.Items;

    #endregion

    #region Constructors

    public TaskResult(ITaskItem task) {
        _task = task;
    }

    #endregion

}