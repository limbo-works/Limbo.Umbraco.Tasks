using System;
using System.Collections.Generic;
using System.Linq;
using Limbo.Umbraco.Tasks.Models.Definitions;

namespace Limbo.Umbraco.Tasks.Composing;

public class TaskRegistry {

    private readonly Dictionary<string, PackageDefinition> _packages;

    private readonly Dictionary<(string PackageAlias, string TaskAlias), TaskDefinition> _tasks;

    #region Properties

    public IReadOnlyList<PackageDefinition> Packages { get; }

    public IReadOnlyList<TaskDefinition> Tasks { get; }

    #endregion

    #region Constructors

    public TaskRegistry(IEnumerable<PackageDefinition> packages, IEnumerable<TaskDefinition> tasks) {

        _packages = new Dictionary<string, PackageDefinition>(StringComparer.Ordinal);
        _tasks = new Dictionary<(string, string), TaskDefinition>();

        foreach (PackageDefinition package in packages) {

            if (_packages.TryGetValue(package.Alias, out PackageDefinition? existing)) {

                if (ReferenceEquals(existing, package)) continue;

                throw new InvalidOperationException($"Package '{package.Alias}' has already been registered.");

            }

            _packages.Add(package.Alias, package);

        }

        foreach (TaskDefinition task in tasks) {

            if (!_packages.ContainsKey(task.PackageAlias)) {
                throw new InvalidOperationException($"Package '{task.PackageAlias}' has not been registered.");
            }

            var key = (task.PackageAlias, task.Alias);

            if (_tasks.TryGetValue(key, out TaskDefinition? existing)) {

                if (ReferenceEquals(existing, task)) continue;

                throw new InvalidOperationException($"Task '{task.PackageAlias}/{task.Alias}' has already been registered.");

            }

            _tasks.Add(key, task);

        }

        Packages = Array.AsReadOnly(_packages.Values.ToArray());
        Tasks = Array.AsReadOnly(_tasks.Values.ToArray());

    }

    #endregion

    #region Member methods

    public PackageDefinition? GetPackage(string alias) {
        return _packages.GetValueOrDefault(alias);
    }

    public TaskDefinition? GetTask(string packageAlias, string taskAlias) {
        return _tasks.GetValueOrDefault((packageAlias, taskAlias));
    }

    public IReadOnlyList<TaskDefinition> GetTasks(string packageAlias) {
        return Tasks.Where(task => task.PackageAlias == packageAlias).ToArray();
    }

    #endregion

}
