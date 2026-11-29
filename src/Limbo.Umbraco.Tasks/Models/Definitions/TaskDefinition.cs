using System;

namespace Limbo.Umbraco.Tasks.Models.Definitions;

public class TaskDefinition {

    #region Properties

    public PackageDefinition Package { get; }

    public string Alias { get; }

    public string Name { get; }

    public string? Description { get; }

    public string PackageAlias => Package.Alias;

    #endregion

    #region Constructors

    public TaskDefinition(PackageDefinition package, string alias, string name, string? description = null) {

        ArgumentNullException.ThrowIfNull(package);
        ArgumentException.ThrowIfNullOrWhiteSpace(alias);
        ArgumentException.ThrowIfNullOrWhiteSpace(name);

        Package = package;
        Alias = alias;
        Name = name;
        Description = description;

    }

    #endregion

    #region Member methods

    public override string ToString() {
        return $"{PackageAlias}/{Alias}";
    }

    #endregion

}