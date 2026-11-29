using System;
using System.Diagnostics;
using Skybrud.Essentials.Time;

namespace Limbo.Umbraco.Tasks.Models;

/// <summary>
/// Provides extension methods for fluent operations and status updates on <see cref="TaskItem"/> instances.
/// </summary>
public static class TaskExtensions {

    /// <summary>
    /// Starts or restarts a stopwatch to measure the duration of the task.
    /// </summary>
    /// <typeparam name="T">The type derived from <see cref="TaskItem"/>.</typeparam>
    /// <param name="item">The import task to start.</param>
    /// <returns>The modified <see cref="TaskItem"/> instance to allow fluent method chaining.</returns>
    public static T Start<T>(this T item) where T : TaskItem {
        item.StartTime = EssentialsTime.Now;
        item.Stopwatch = Stopwatch.StartNew();
        return item;
    }

    /// <summary>
    /// Appends a line of text to the message property of the task.
    /// </summary>
    /// <typeparam name="T">The type derived from <see cref="TaskItem"/>.</typeparam>
    /// <param name="item">The import task to update.</param>
    /// <param name="line">The text line to append.</param>
    /// <returns>The modified <see cref="TaskItem"/> instance to allow fluent method chaining.</returns>
    public static T AppendToMessage<T>(this T item, string line) where T : TaskItem {
        item.Message = (item.Message + Environment.NewLine + line).Trim();
        return item;
    }

    /// <summary>
    /// Sets the specified import action for the task.
    /// </summary>
    /// <typeparam name="T">The type derived from <see cref="TaskItem"/>.</typeparam>
    /// <param name="item">The import task to update.</param>
    /// <param name="action">The <see cref="TaskAction"/> to set.</param>
    /// <returns>The modified <see cref="TaskItem"/> instance to allow fluent method chaining.</returns>
    public static T SetAction<T>(this T item, TaskAction action) where T : TaskItem {
        item.Action = action;
        return item;
    }

    /// <summary>
    /// Stops the task's stopwatch if it is currently running without setting the elapsed duration.
    /// </summary>
    /// <typeparam name="T">The type derived from <see cref="TaskItem"/>.</typeparam>
    /// <param name="item">The import task to stop.</param>
    /// <returns>The modified <see cref="TaskItem"/> instance to allow fluent method chaining.</returns>
    public static T Stop<T>(this T item) where T : TaskItem {
        item.Stopwatch?.Stop();
        return item;
    }

    /// <summary>
    /// Stops the task's stopwatch (if active) and updates the task's <see cref="TaskItem.Duration"/> property.
    /// </summary>
    /// <typeparam name="T">The type derived from <see cref="TaskItem"/>.</typeparam>
    /// <param name="item">The import task to stop and measure.</param>
    /// <returns>The modified <see cref="TaskItem"/> instance to allow fluent method chaining.</returns>
    public static T StopWithTime<T>(this T item) where T : TaskItem {
        if (item.Stopwatch == null) return item;
        item.Stopwatch.Stop();
        item.Duration = item.Stopwatch.Elapsed;
        return item;
    }

    /// <summary>
    /// Sets the status of the task.
    /// </summary>
    /// <typeparam name="T">The type derived from <see cref="TaskItem"/>.</typeparam>
    /// <param name="item">The import task to update.</param>
    /// <param name="status">The <see cref="TaskStatus"/> to assign.</param>
    /// <returns>The modified <see cref="TaskItem"/> instance to allow fluent method chaining.</returns>
    public static T SetStatus<T>(this T item, TaskStatus status) where T : TaskItem {
        item.Status = status;
        return item;
    }

    /// <summary>
    /// Stops the task's stopwatch (if active), records the duration, and sets the status of the task.
    /// </summary>
    /// <typeparam name="T">The type derived from <see cref="TaskItem"/>.</typeparam>
    /// <param name="item">The import task to update.</param>
    /// <param name="status">The <see cref="TaskStatus"/> to assign.</param>
    /// <returns>The modified <see cref="TaskItem"/> instance to allow fluent method chaining.</returns>
    public static T SetStatusWithTime<T>(this T item, TaskStatus status) where T : TaskItem {
        if (item.Stopwatch != null) {
            item.Stopwatch.Stop();
            item.Duration = item.Stopwatch.Elapsed;
        }

        item.Status = status;

        return item;
    }

    /// <summary>
    /// Sets the task status as completed. If the task has already been marked as failed, the status will not be modified.
    /// </summary>
    /// <typeparam name="T">The type of the item.</typeparam>
    /// <param name="item">The item.</param>
    /// <returns>The input item - useful for method chaining.</returns>
    public static T Completed<T>(this T item) where T : TaskItem {
        if (item.Stopwatch != null) {
            item.Stopwatch.Stop();
            item.Duration = item.Stopwatch.Elapsed;
        }

        if (item.Status != TaskStatus.Failed) item.Status = TaskStatus.Completed;

        return item;
    }

    /// <summary>
    /// Sets the status of the item to <see cref="TaskStatus.Failed"/>.
    /// </summary>
    /// <typeparam name="T">The type of the item.</typeparam>
    /// <param name="item">The item.</param>
    /// <returns>The input item - useful for method chaining.</returns>
    public static T Failed<T>(this T item) where T : TaskItem {
        return Failed(item, null);
    }

    /// <summary>
    /// Sets the status of the item to <see cref="TaskStatus.Failed"/>.
    /// </summary>
    /// <typeparam name="T">The type of the item.</typeparam>
    /// <param name="item">The item.</param>
    /// <param name="ex">Any exception that caused the task to fail.</param>
    /// <returns>The input item - useful for method chaining.</returns>
    public static T Failed<T>(this T item, Exception? ex) where T : TaskItem {

        if (item.Stopwatch != null) {
            item.Stopwatch.Stop();
            item.Duration = item.Stopwatch.Elapsed;
        }

        item.Status = TaskStatus.Failed;

        item.Exception = ex is null ? null : new TaskException(ex);

        item.Parent?.Failed();

        return item;

    }

    /// <summary>
    /// Sets the task status to <see cref="TaskStatus.Aborted"/> (unless already failed) and recursively aborts all child items.
    /// </summary>
    /// <param name="item">The import task to abort.</param>
    /// <returns>The modified <see cref="TaskItem"/> instance.</returns>
    public static TaskItem Aborted(this TaskItem item) {
        if (item.Stopwatch != null) {
            item.Stopwatch.Stop();
            item.Duration = item.Duration;
        }

        if (item.Status != TaskStatus.Failed) item.Status = TaskStatus.Aborted;

        foreach (TaskItem child in item.Items) Aborted(child);

        return item;
    }

    /// <summary>
    /// Sets the task status to <see cref="TaskStatus.Aborted"/> (unless already failed) and recursively aborts all child items.
    /// </summary>
    /// <typeparam name="T">The type derived from <see cref="TaskItem"/>.</typeparam>
    /// <param name="item">The import task to abort.</param>
    /// <returns>The modified <see cref="TaskItem"/> instance to allow fluent method chaining.</returns>
    public static T Aborted<T>(this T item) where T : TaskItem {
        if (item.Stopwatch != null) {
            item.Stopwatch.Stop();
            item.Duration = item.Duration;
        }

        if (item.Status != TaskStatus.Failed) item.Status = TaskStatus.Aborted;

        foreach (TaskItem child in item.Items) Aborted(child);

        return item;
    }

}