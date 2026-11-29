using System;
using System.Threading;
using System.Threading.Tasks;
using Limbo.Umbraco.Tasks.Models;

namespace Limbo.Umbraco.Tasks.Services;

public interface ITaskResultStore {

    Task<Guid> Save(string packageAlias, string? packageVersion, string taskAlias, ITaskItem result, CancellationToken cancellationToken = default);

    Task Save(TaskExecution execution, CancellationToken cancellationToken = default);

    Task<TaskExecution?> GetResult(Guid key, CancellationToken cancellationToken = default);

    Task<TaskResultPage> GetResults(TaskResultQuery query, CancellationToken cancellationToken = default);

    Task<bool> Delete(Guid key, CancellationToken cancellationToken = default);

}