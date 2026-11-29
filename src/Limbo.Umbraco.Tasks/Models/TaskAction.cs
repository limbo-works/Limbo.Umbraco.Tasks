using Newtonsoft.Json;
using Skybrud.Essentials.Json.Newtonsoft.Converters.Enums;

namespace Limbo.Umbraco.Tasks.Models;

/// <summary>
/// Represents the result or required action during an import process.
/// </summary>
[JsonConverter(typeof(EnumStringConverter))]
public enum TaskAction {

    /// <summary>
    /// No action was taken or required.
    /// </summary>
    None,

    /// <summary>
    /// The record was evaluated and had no changes.
    /// </summary>
    NotModified,

    /// <summary>
    /// A new record was added.
    /// </summary>
    Added,

    /// <summary>
    /// An existing record was updated with new data.
    /// </summary>
    Updated,

    /// <summary>
    /// The record was marked for deletion or removed.
    /// </summary>
    Deleted,

    /// <summary>
    /// The record failed validation or was explicitly rejected during import.
    /// </summary>
    Rejected

}