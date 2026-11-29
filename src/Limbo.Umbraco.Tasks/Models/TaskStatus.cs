using Newtonsoft.Json;
using Skybrud.Essentials.Json.Newtonsoft.Converters.Enums;

namespace Limbo.Umbraco.Tasks.Models;

/// <summary>
/// Represents the overall execution status of an import operation or task.
/// </summary>
[JsonConverter(typeof(EnumStringConverter))]
public enum TaskStatus {

    /// <summary>
    /// The task has been initialized or queued, but execution has not yet started.
    /// </summary>
    Pending,

    /// <summary>
    /// The task executed and finished successfully without unhandled errors.
    /// </summary>
    Completed,

    /// <summary>
    /// The task execution was intentionally cancelled or aborted mid-process.
    /// </summary>
    Aborted,

    /// <summary>
    /// The task encountered an unexpected error or exception during execution.
    /// </summary>
    Failed

}