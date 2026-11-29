using System.Diagnostics.CodeAnalysis;
using Newtonsoft.Json;

namespace Limbo.Umbraco.Tasks.Models.Import;

/// <summary>
/// Represents the top-level import job unit that inherits from <see cref="TaskItem"/>.
/// </summary>
public class ImportTask : TaskItem {


    #region Constructors

    /// <summary>
    /// Initializes a new instance of the <see cref="ImportTask"/> class.
    /// </summary>
    public ImportTask() {
        Type = "import";
    }

    /// <summary>
    /// Initializes a new instance of the <see cref="ImportTask"/> class with a specified name.
    /// </summary>
    /// <param name="name">The name or identifier for the import job.</param>
    [SetsRequiredMembers]
    public ImportTask(string name) {
        Type = "import";
        Name = name;
    }

    #endregion

    #region Static methods

    /// <summary>
    /// Creates and returns a new <see cref="ImportTask"/> with the specified <paramref name="name"/>.
    /// </summary>
    /// <param name="name">The name of the task.</param>
    /// <returns>An instance of <see cref="ImportTask"/>.</returns>
    public static new ImportTask Create(string name) {
        return new ImportTask(name);
    }

    /// <summary>
    /// Creates and returns a new <see cref="ImportTask"/> with the specified <paramref name="name"/>, and starts measuring the duration of the task.
    /// </summary>
    /// <param name="name">The name of the task.</param>
    /// <returns>An instance of <see cref="ImportTask"/>.</returns>
    public static new ImportTask StartNew(string name) {
        return new ImportTask(name).Start();
    }

    #endregion

}