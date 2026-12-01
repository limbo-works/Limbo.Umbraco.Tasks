using System;
using Limbo.Umbraco.Tasks.Models.Definitions;
using Microsoft.Extensions.DependencyInjection;

namespace Limbo.Umbraco.Tasks.Composing;

public class LimboTasksBuilder {

    public IServiceCollection Services { get; }

    internal LimboTasksBuilder(IServiceCollection services) {
        Services = services;
    }

    public TaskPackageBuilder AddPackage(string alias, string name, string? version = null, string? description = null, Type? type = null) {
        return AddPackage(new PackageDefinition(alias, name, version, description, type));
    }

    public TaskPackageBuilder AddPackage(PackageDefinition package) {

        ArgumentNullException.ThrowIfNull(package);

        Services.AddSingleton(package);

        return new TaskPackageBuilder(this, package);

    }

    public LimboTasksBuilder AddPackage(PackageDefinition package, Action<TaskPackageBuilder> configure) {

        ArgumentNullException.ThrowIfNull(configure);

        configure(AddPackage(package));

        return this;

    }

}
