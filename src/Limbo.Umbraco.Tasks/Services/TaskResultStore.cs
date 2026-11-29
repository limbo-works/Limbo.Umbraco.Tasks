using System;
using System.Linq;
using System.Threading;
using System.Threading.Tasks;
using Limbo.Umbraco.Tasks.Composing;
using Limbo.Umbraco.Tasks.Models;
using Limbo.Umbraco.Tasks.Persistence;
using Microsoft.AspNetCore.Hosting;
using Newtonsoft.Json;
using NPoco;
using Skybrud.Essentials.Enums;
using Skybrud.Essentials.Exceptions;
using Skybrud.Essentials.Json.Newtonsoft.Serialization;
using Umbraco.Cms.Core.Extensions;
using Umbraco.Cms.Infrastructure.Persistence;
using Umbraco.Cms.Infrastructure.Scoping;
using Umbraco.Extensions;
using TaskStatus = Limbo.Umbraco.Tasks.Models.TaskStatus;

namespace Limbo.Umbraco.Tasks.Services;

public class TaskResultStore : ITaskResultStore {

    private readonly IWebHostEnvironment _webHostEnvironment;
    private readonly IScopeProvider _scopeProvider;
    private readonly TaskRegistry _taskRegistry;

    private static readonly JsonSerializerSettings _jsonSettings = new() {
        ContractResolver = new CamelCaseJsonContractResolver()
    };

    #region Constructors

    public TaskResultStore(IWebHostEnvironment webHostEnvironment, IScopeProvider scopeProvider, TaskRegistry taskRegistry) {
        _webHostEnvironment = webHostEnvironment;
        _scopeProvider = scopeProvider;
        _taskRegistry = taskRegistry;
    }

    #endregion

    #region Member methods

    public virtual async Task<Guid> Save(string packageAlias, string? packageVersion, string taskAlias, ITaskItem result, CancellationToken cancellationToken = default) {

        ArgumentException.ThrowIfNullOrWhiteSpace(packageAlias);
        ArgumentException.ThrowIfNullOrWhiteSpace(taskAlias);
        ArgumentNullException.ThrowIfNull(result);

        // Umbraco's application ID is based on a hash of the site's content path. Since the solution may be hosted
        // on two different servers using the same path on the disk, the ID is not guaranteed to be unique - which
        // therefore might be a problem
        string applicationId = _webHostEnvironment.GetTemporaryApplicationId();

        // Create the database DTO
        TaskResultDto dto = new() {
            Key = Guid.CreateVersion7(),
            PackageAlias = packageAlias,
            PackageVersion = packageVersion,
            TaskAlias = taskAlias,
            Status = result.Status.ToString(),
            MachineName = Environment.MachineName,
            ApplicationId = applicationId,
            StartTime = result.StartTime?.ToUniversalTime().DateTime,
            CreateDate = DateTime.UtcNow,
            Data = TasksUtils.Serialize(result)
        };

        // Create a new database scope
        using IScope scope = _scopeProvider.CreateScope();

        // Insert the task into the database
        await scope.Database.InsertAsync(dto, cancellationToken);

        // Complete the scope
        scope.Complete();

        return dto.Key;

    }

    public async Task Save(TaskExecution execution, CancellationToken cancellationToken = default) {

        ArgumentNullException.ThrowIfNull(execution);

        cancellationToken.ThrowIfCancellationRequested();

        TaskResultDto dto = new() {
            Key = execution.Key,
            PackageAlias = execution.PackageAlias,
            PackageVersion = execution.PackageVersion,
            TaskAlias = execution.TaskAlias,
            Status = execution.Result.Status.ToString(),
            MachineName = execution.MachineName,
            ApplicationId = execution.ApplicationId,
            StartTime = execution.StartTime?.DateTime,
            CreateDate = execution.CreateDate.DateTime,
            Data = JsonConvert.SerializeObject(execution.Result, _jsonSettings)
        };

        using IScope scope = _scopeProvider.CreateScope();

        await scope.Database.InsertAsync(dto, cancellationToken);

        scope.Complete();

    }

    public async Task<TaskExecution?> GetResult(Guid key, CancellationToken cancellationToken = default) {

        using IScope scope = _scopeProvider.CreateScope(autoComplete: true);

        // Generate the SQL for the query
        var sql = scope.SqlContext.Sql()
            .Select<TaskResultDto>()
            .From<TaskResultDto>()
            .Where<TaskResultDto>(x => x.Key == key);

        TaskResultDto? dto = await scope.Database.FirstOrDefaultAsync<TaskResultDto>(sql, cancellationToken);

        return dto is null ? null : CreateExecution(dto);

    }

    public async Task<TaskResultPage> GetResults(TaskResultQuery query, CancellationToken cancellationToken = default) {

        ArgumentNullException.ThrowIfNull(query);

        if (query.Skip < 0) throw new ArgumentOutOfRangeException(nameof(query), "Skip cannot be negative.");
        if (query.Take < 1) throw new ArgumentOutOfRangeException(nameof(query), "Take must be greater than zero.");
        if (query.From > query.To) throw new ArgumentException("From cannot be greater than To.", nameof(query));

        using IScope scope = _scopeProvider.CreateScope(autoComplete: true);

        // Generate the SQL for counting the results
        var countSql = scope.SqlContext.Sql()
            .SelectCount()
            .From<TaskResultDto>();

        ApplyFilters(countSql);

        long total = await scope.Database.ExecuteScalarAsync<long>(countSql, cancellationToken);

        // Generate the SQL for retrieving the results
        var resultsSql = scope.SqlContext.Sql()
            .Select<TaskResultDto>()
            .From<TaskResultDto>();

        ApplyFilters(resultsSql);

        resultsSql
            .OrderByDescending<TaskResultDto>(x => x.CreateDate)
            .OrderByDescending<TaskResultDto>(x => x.Key);

        var items = await scope.Database.SkipTakeAsync<TaskResultDto>(query.Skip, query.Take, resultsSql, cancellationToken);

        return new TaskResultPage {
            Total = total,
            Items = items.Select(CreateExecution).ToArray()
        };

        void ApplyFilters(Sql<ISqlContext> sql) {

            if (query.PackageAlias is not null) {
                sql.Where<TaskResultDto>(x => x.PackageAlias == query.PackageAlias);
            }

            if (query.TaskAlias is not null) {
                sql.Where<TaskResultDto>(x => x.TaskAlias == query.TaskAlias);
            }

            if (query.Status is { } status) {
                string value = status.ToString();
                sql.Where<TaskResultDto>(x => x.Status == value);
            }

            if (query.From is { } from) {
                sql.Where<TaskResultDto>(x => x.CreateDate >= from.UtcDateTime);
            }

            if (query.To is { } to) {
                sql.Where<TaskResultDto>(x => x.CreateDate <= to.UtcDateTime);
            }

        }

    }

    public async Task<bool> Delete(Guid key, CancellationToken cancellationToken = default) {

        using IScope scope = _scopeProvider.CreateScope();

        // Generate the SQL for the query
        var sql = scope.SqlContext.Sql()
            .Delete<TaskResultDto>()
            .Where<TaskResultDto>(x => x.Key == key);

        int affected = await scope.Database.ExecuteAsync(sql, cancellationToken);

        scope.Complete();

        return affected > 0;

    }

    private TaskExecution CreateExecution(TaskResultDto dto) {

        var package = _taskRegistry.GetPackage(dto.PackageAlias);
        var task = _taskRegistry.GetTask(dto.PackageAlias, dto.TaskAlias);

        var result = JsonConvert.DeserializeObject<TaskItem>(dto.Data, _jsonSettings) ?? throw new WtfException();

        return new TaskExecution {
            Key = dto.Key,
            PackageAlias = dto.PackageAlias,
            PackageName = package?.Name ?? dto.PackageAlias,
            PackageVersion = dto.PackageVersion,
            TaskAlias = dto.TaskAlias,
            TaskName = task?.Name ?? dto.TaskAlias,
            Status = EnumUtils.ParseEnum(dto.Status, TaskStatus.Pending),
            MachineName = dto.MachineName,
            ApplicationId = dto.ApplicationId,
            StartTime = dto.StartTime,
            CreateDate = dto.CreateDate,
            Result = result
        };

    }

    #endregion

}