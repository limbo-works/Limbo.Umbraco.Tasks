using System;
using System.Collections.Generic;
using System.Linq;
using System.Reflection;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;
using Asp.Versioning;
using Limbo.Umbraco.Tasks.Models;
using Limbo.Umbraco.Tasks.Models.Api;
using Limbo.Umbraco.Tasks.Models.Definitions;
using Limbo.Umbraco.Tasks.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Newtonsoft.Json;
using Newtonsoft.Json.Converters;
using Newtonsoft.Json.Linq;
using Newtonsoft.Json.Serialization;
using Umbraco.Cms.Api.Management.Controllers;
using Umbraco.Cms.Api.Management.Routing;
using Umbraco.Cms.Web.Common.Authorization;

namespace Limbo.Umbraco.Tasks.Controllers;

[ApiVersion("1.0")]
[VersionedApiBackOfficeRoute("limbo/tasks")]
[ApiExplorerSettings(GroupName = "Limbo Tasks")]
[Authorize(Policy = AuthorizationPolicies.SectionAccessSettings)]
public class TasksController : ManagementApiControllerBase {

    private readonly TasksService _tasksService;

    private static readonly JsonSerializerSettings _jsonSettings = new() {
        ContractResolver = new CamelCasePropertyNamesContractResolver(),
        Converters = {
            new StringEnumConverter()
        }
    };

    #region Constructors

    public TasksController(TasksService tasksService) {
        _tasksService = tasksService;
    }

    #endregion

    #region Package methods

    [HttpGet("packages")]
    public IActionResult GetPackages() {

        var packages = _tasksService.GetPackages().Select(package => new {
            package.Alias,
            package.Name,
            package.Version,
            package.Description,
            Assembly = GetAssemblyInfo(package),
            Tasks = _tasksService.GetTasks(package.Alias).Select(task => new {
                task.Alias,
                task.Name,
                task.Description
            })
        });

        return JsonContent(packages);

    }

    [HttpGet("packages/{packageAlias}")]
    public IActionResult GetPackage(string packageAlias) {

        var package = _tasksService.GetPackage(packageAlias);

        if (package is null) return NotFound();

        return JsonContent(new {
            package.Alias,
            package.Name,
            package.Version,
            package.Description,
            Assembly = GetAssemblyInfo(package),
            Tasks = _tasksService.GetTasks(packageAlias).Select(task => new {
                task.Alias,
                task.Name,
                task.Description
            })
        });

    }

    #endregion

    private static object? GetAssemblyInfo(PackageDefinition package) {

        if (package.Assembly is not {} assembly) return null;

        AssemblyName assemblyName = assembly.GetName();

        return new {
            Name = assemblyName.Name,
            FullName = assembly.FullName,
            Version = assemblyName.Version?.ToString(),
            InformationalVersion = assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion.Split('+')[0],
            FileVersion = assembly.GetCustomAttribute<AssemblyFileVersionAttribute>()?.Version,
            Product = assembly.GetCustomAttribute<AssemblyProductAttribute>()?.Product,
            Company = assembly.GetCustomAttribute<AssemblyCompanyAttribute>()?.Company,
            Description = assembly.GetCustomAttribute<AssemblyDescriptionAttribute>()?.Description,
            Copyright = assembly.GetCustomAttribute<AssemblyCopyrightAttribute>()?.Copyright,
            Metadata = new JObject(
                assembly.GetCustomAttributes<AssemblyMetadataAttribute>()
                    .Select(attribute => new JProperty(ToFriendlyLabel(attribute.Key), attribute.Value))
            )
        };

    }

    private static readonly Dictionary<string, string> _specialWords = new(StringComparer.OrdinalIgnoreCase) {
        ["nu get"] = "NuGet",
        ["url"] = "URL",
        ["umbraco marketplace"] = "Umbraco Marketplace",
    };

    private static string ToFriendlyLabel(string value) {

        if (string.IsNullOrWhiteSpace(value)) return value;

        value = Regex.Replace(value, @"(?<=[a-z0-9])(?=[A-Z])|(?<=[A-Z])(?=[A-Z][a-z])", " ");
        value = value.ToLowerInvariant();

        foreach (var (word, replacement) in _specialWords) {
            value = Regex.Replace(value, $@"\b{Regex.Escape(word)}\b", replacement, RegexOptions.IgnoreCase);
        }

        return char.ToUpperInvariant(value[0]) + value[1..];

    }

    #region Task methods

    [HttpGet("packages/{packageAlias}/tasks")]
    public IActionResult GetTasks(string packageAlias) {

        if (_tasksService.GetPackage(packageAlias) is null) return NotFound();

        var tasks = _tasksService.GetTasks(packageAlias).Select(task => new {
            task.Alias,
            task.Name,
            task.Description
        });

        return JsonContent(tasks);

    }

    [HttpGet("packages/{packageAlias}/tasks/{taskAlias}")]
    public IActionResult GetTask(string packageAlias, string taskAlias) {

        var task = _tasksService.GetTask(packageAlias, taskAlias);

        if (task is null) return NotFound();

        return JsonContent(new {
            task.PackageAlias,
            task.Alias,
            task.Name,
            task.Description
        });

    }

    #endregion

    #region Result methods

    [HttpGet("results")]
    public Task<IActionResult> GetResults([FromQuery] TaskResultsRequest request, CancellationToken cancellationToken) {
        return GetResultsInternal(null, null, request, cancellationToken);
    }

    [HttpGet("results/{packageAlias}")]
    public Task<IActionResult> GetResults(string packageAlias, [FromQuery] TaskResultsRequest request, CancellationToken cancellationToken) {
        return GetResultsInternal(packageAlias, null, request, cancellationToken);
    }

    [HttpGet("results/{packageAlias}/{taskAlias}")]
    public Task<IActionResult> GetResults(string packageAlias, string taskAlias, [FromQuery] TaskResultsRequest request, CancellationToken cancellationToken) {
        return GetResultsInternal(packageAlias, taskAlias, request, cancellationToken);
    }

    [HttpGet("results/key/{key:guid}")]
    public async Task<IActionResult> GetResult(Guid key, CancellationToken cancellationToken) {

        var execution = await _tasksService.GetResult(key, cancellationToken);

        if (execution is null) return NotFound();

        return JsonContent(execution);

    }

    [HttpDelete("results/key/{key:guid}")]
    public async Task<IActionResult> DeleteResult(Guid key, CancellationToken cancellationToken) {

        bool deleted = await _tasksService.DeleteResult(key, cancellationToken);

        return deleted ? NoContent() : NotFound();

    }

    #endregion

    #region Private methods

    private async Task<IActionResult> GetResultsInternal(string? packageAlias, string? taskAlias, TaskResultsRequest request, CancellationToken cancellationToken) {

        if (request.Skip < 0) return BadRequest("Skip cannot be negative.");
        if (request.Take is < 1 or > 1000) return BadRequest("Take must be between 1 and 1000.");
        if (request.From > request.To) return BadRequest("From cannot be greater than To.");

        TaskResultQuery query = new() {
            PackageAlias = packageAlias,
            TaskAlias = taskAlias,
            Status = request.Status,
            From = request.From,
            To = request.To,
            Skip = request.Skip,
            Take = request.Take
        };

        TaskResultPage page = await _tasksService.GetResults(query, cancellationToken);

        return JsonContent(new {
            page.Total,
            Items = page.Items.Select(CreateSummary)
        });

    }

    private static object CreateSummary(TaskExecution execution) {

        return new {
            execution.Key,
            execution.PackageAlias,
            execution.PackageName,
            execution.PackageVersion,
            execution.TaskAlias,
            execution.TaskName,
            execution.MachineName,
            execution.ApplicationId,
            execution.StartTime,
            execution.CreateDate,
            execution.Result.Name,
            execution.Result.Type,
            execution.Result.Status,
            Duration = execution.Result.Duration?.TotalSeconds,
            execution.Result.Message
        };

    }

    private ContentResult JsonContent(object value) {
        return Content(JsonConvert.SerializeObject(value, _jsonSettings), "application/json");
    }

    #endregion

}
