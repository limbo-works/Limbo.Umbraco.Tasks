using System;
using System.Diagnostics.CodeAnalysis;

namespace Limbo.Umbraco.Tasks.Models.Definitions;

public class PackageDefinition {

    #region Properties

    public required string Alias { get; init; }

    public required string Name { get; init; }

    public string? Version { get; init; }

    public string? Description { get; init; }

    #endregion

    #region Constructors

    public PackageDefinition() { }

    [SetsRequiredMembers]
    public PackageDefinition(string alias, string name, string? version = null, string? description = null) {

        ArgumentException.ThrowIfNullOrWhiteSpace(alias);
        ArgumentException.ThrowIfNullOrWhiteSpace(name);

        Alias = alias;
        Name = name;
        Version = version;
        Description = description;

    }

    #endregion

}