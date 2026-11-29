using System;
using System.Collections.Generic;
using Newtonsoft.Json;
using Skybrud.Essentials.Json.Newtonsoft.Converters.Time;
using Skybrud.Essentials.Time;

namespace Limbo.Umbraco.Tasks.Models;

/// <summary>
/// Represents a task or sub-task executed during an import operation, tracking runtime state, hierarchy, timing, and results.
/// </summary>
public interface ITaskItem {

    /// <summary>
    /// Gets or sets the type of the task.
    /// </summary>
    [JsonProperty("type", NullValueHandling = NullValueHandling.Ignore)]
    string? Type { get; }

    /// <summary>
    /// Gets the parent task in the hierarchy, if this task is a child task.
    /// </summary>
    [JsonIgnore]
    ITaskItem? Parent { get; }

    /// <summary>
    /// Gets or sets the name or identifier of the task.
    /// </summary>
    [JsonProperty("name")]
    string Name { get; }

    /// <summary>
    /// Gets or sets the start time of the task.
    /// </summary>
    [JsonProperty("startTime")]
    EssentialsTime? StartTime { get; }

    /// <summary>
    /// Gets or sets the total duration taken to execute the task.
    /// </summary>
    [JsonProperty("duration")]
    [JsonConverter(typeof(TimeSpanSecondsConverter))]
    TimeSpan? Duration { get; }

    /// <summary>
    /// Gets or sets any exception encountered during the task execution.
    /// </summary>
    [JsonProperty("exception", NullValueHandling = NullValueHandling.Ignore)]
    ITaskException? Exception { get; }

    /// <summary>
    /// Gets or sets the current execution status of the task.
    /// </summary>
    [JsonProperty("status")]
    TaskStatus Status { get; }

    /// <summary>
    /// Gets or sets the action taken or required by the task.
    /// </summary>
    [JsonProperty("action")]
    TaskAction Action { get; }

    /// <summary>
    /// Gets or sets an informational message or log details regarding the task execution.
    /// </summary>
    [JsonProperty("message", NullValueHandling = NullValueHandling.Ignore)]
    string? Message { get; }

    /// <summary>
    /// A list of child tasks associated with this import task.
    /// </summary>
    [JsonProperty("items", Order = 998)]
    IReadOnlyList<ITaskItem> Items { get; }

}