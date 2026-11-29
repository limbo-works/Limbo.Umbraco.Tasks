using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Diagnostics.CodeAnalysis;
using Newtonsoft.Json;
using Skybrud.Essentials.Time;

namespace Limbo.Umbraco.Tasks.Models;

/// <summary>
/// Represents a task or sub-task executed during an import operation, tracking runtime state, hierarchy, timing, and results.
/// </summary>
public class TaskItem : ITaskItem {

    #region Properties

    public string? Type { get; set; }

    /// <summary>
    /// Gets the parent task in the hierarchy, if this task is a child task.
    /// </summary>
    [JsonIgnore]
    public TaskItem? Parent { get; protected set; }

    ITaskItem? ITaskItem.Parent => Parent;

    /// <summary>
    /// Stopwatch instance used internally to track task execution time.
    /// </summary>
    [JsonIgnore]
    internal Stopwatch? Stopwatch;

    /// <summary>
    /// Gets or sets the name or identifier of the task.
    /// </summary>
    public required string Name { get; set; }

    /// <summary>
    /// Gets or sets the start time of the task.
    /// </summary>
    public EssentialsTime? StartTime { get; set; }

    /// <summary>
    /// Gets or sets the total duration taken to execute the task.
    /// </summary>
    public TimeSpan? Duration { get; set; }

    /// <summary>
    /// Gets or sets any exception encountered during the task execution.
    /// </summary>
    [JsonProperty(NullValueHandling = NullValueHandling.Ignore)]
    public TaskException? Exception { get; set; }

    ITaskException? ITaskItem.Exception => Exception;

    /// <summary>
    /// Gets or sets the current execution status of the task.
    /// </summary>
    [JsonProperty(DefaultValueHandling = DefaultValueHandling.Ignore)]
    public TaskStatus Status { get; set; }

    /// <summary>
    /// Gets or sets the action taken or required by the task.
    /// </summary>
    public TaskAction Action { get; set; }

    /// <summary>
    /// Gets or sets an informational message or log details regarding the task execution.
    /// </summary>
    public string? Message { get; set; }

    /// <summary>
    /// A list of child tasks associated with this import task.
    /// </summary>
    [JsonProperty("items", Order = 998)]
    public List<TaskItem> Items = [];

    IReadOnlyList<ITaskItem> ITaskItem.Items => Items;

    #endregion

    #region Constructors

    /// <summary>
    /// Initializes a new instance of the <see cref="TaskItem"/> class.
    /// </summary>
    public TaskItem() { }

    /// <summary>
    /// Initializes a new instance of the <see cref="TaskItem"/> class with a specified name.
    /// </summary>
    /// <param name="name">The name or identifier for the import task.</param>
    [SetsRequiredMembers]
    public TaskItem(string name) {
        Name = name;
    }

    #endregion

    #region Member methods

    /// <summary>
    /// Creates a new child task, adds it to the <see cref="Items"/> list, and assigns the current instance as its parent.
    /// </summary>
    /// <param name="name">The name of the child task to create.</param>
    /// <returns>The newly created child <see cref="TaskItem"/> instance.</returns>
    public TaskItem AddTask(string name) {
        TaskItem item = new() { Name = name, Parent = this };
        Items.Add(item);
        return item;
    }

    /// <summary>
    /// Determines whether the <see cref="Action"/> property should be serialized during JSON output.
    /// </summary>
    /// <returns><see langword="true"/> if the action is not <see cref="TaskAction.None"/>; otherwise, <see langword="false"/>.</returns>
    public bool ShouldSerializeAction() {
        return Action != TaskAction.None;
    }

    /// <summary>
    /// Determines whether the <see cref="Message"/> property should be serialized during JSON output.
    /// </summary>
    /// <returns><see langword="true"/> if the message is not null, empty, or whitespace; otherwise, <see langword="false"/>.</returns>
    public bool ShouldSerializeMessage() {
        return !string.IsNullOrWhiteSpace(Message);
    }

    public bool ShouldSerializeItems() {
        return Items.Count > 0;
    }

    #endregion

    #region Static methods

    /// <summary>
    /// Creates and returns a new <see cref="TaskItem"/> with the specified <paramref name="name"/>.
    /// </summary>
    /// <param name="name">The name of the task.</param>
    /// <returns>An instance of <see cref="TaskItem"/>.</returns>
    public static TaskItem Create(string name) {
        return new TaskItem(name);
    }

    /// <summary>
    /// Creates and returns a new <see cref="TaskItem"/> with the specified <paramref name="name"/>, and starts measuring the duration of the task.
    /// </summary>
    /// <param name="name">The name of the task.</param>
    /// <returns>An instance of <see cref="TaskItem"/>.</returns>
    public static TaskItem StartNew(string name) {
        return new TaskItem(name).Start();
    }

    #endregion

}