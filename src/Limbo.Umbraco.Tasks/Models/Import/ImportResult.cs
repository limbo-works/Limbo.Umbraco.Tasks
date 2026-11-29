namespace Limbo.Umbraco.Tasks.Models.Import;

/// <summary>
/// Class representing the immutable result of an import task.
/// </summary>
public class ImportResult : TaskResult {

    public ImportResult(ImportTask task) : base(task) { }

}