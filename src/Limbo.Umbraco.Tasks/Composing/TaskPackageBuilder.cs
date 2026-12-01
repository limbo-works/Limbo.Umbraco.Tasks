using System;
using Limbo.Umbraco.Tasks.Models.Definitions;
using Microsoft.Extensions.DependencyInjection;

namespace Limbo.Umbraco.Tasks.Composing;

public class TaskPackageBuilder {

    public LimboTasksBuilder Builder { get; }

    public PackageDefinition Package { get; }

    internal TaskPackageBuilder(LimboTasksBuilder builder, PackageDefinition package) {
        Builder = builder;
        Package = package;
    }

    public TaskPackageBuilder AddTask(string alias, string name, string? description = null) {
        return AddTask(new TaskDefinition(Package, alias, name, description));
    }

    public TaskPackageBuilder AddTask(TaskDefinition task) {

        ArgumentNullException.ThrowIfNull(task);

        if (!string.Equals(task.PackageAlias, Package.Alias, StringComparison.Ordinal)) {
            throw new InvalidOperationException($"Task '{task.Alias}' belongs to package '{task.PackageAlias}', not '{Package.Alias}'.");
        }

        Builder.Services.AddSingleton(task);

        return this;

    }

    public TaskPackageBuilder AddPackage(PackageDefinition package) {
        return Builder.AddPackage(package);
    }

    public TaskPackageBuilder AddPackage(string alias, string name, string? version = null, string? description = null, Type? type = null) {
        return Builder.AddPackage(alias, name, version, description, type);
    }

}
