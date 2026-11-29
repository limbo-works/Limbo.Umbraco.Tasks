//using System.Collections.Generic;
//using System.Diagnostics.CodeAnalysis;
//using Microsoft.Extensions.Configuration;
//using Microsoft.Extensions.DependencyInjection;
//using Umbraco.Cms.Core.DependencyInjection;

//namespace Limbo.Umbraco.Tasks.Composing;

//public class TasksBuilder {

//    #region Properties

//    public IUmbracoBuilder UmbracoBuilder { get; }

//    public IServiceCollection Services => UmbracoBuilder.Services;

//    public IConfiguration Config => UmbracoBuilder.Config;

//    internal List<TasksPackageInformation> Tasks { get; } = [];

//    #endregion

//    #region Constructors

//    public TasksBuilder(IUmbracoBuilder umbracoBuilder) {
//        UmbracoBuilder = umbracoBuilder;
//    }

//    #endregion

//    #region Member methods

//    public TasksBuilder AddPackage(string alias, string version) {
//        Tasks.Add(new TasksPackageInformation(alias, version));
//        return this;
//    }

//    #endregion

//}

//public class TasksPackageInformation {

//    public required string Alias { get; init; }

//    public required string Version { get; init; }

//    public TasksPackageInformation() { }

//    [SetsRequiredMembers]
//    public TasksPackageInformation(string alias, string version) {
//        Alias = alias;
//        Version = version;
//    }

//}

//public class TaskPackage {

//    public required string Alias { get; init; }

//    public required string Name { get; init; }

//    public IReadOnlyList<TaskDefinition> Tasks { get; init; } = [];

//}
//public class TaskDefinition {

//    public required string Alias { get; init; }

//    public required string Name { get; init; }

//}