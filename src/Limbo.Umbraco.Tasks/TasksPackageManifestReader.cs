using System.Collections.Generic;
using System.Threading.Tasks;
using Skybrud.Essentials.Umbraco.Manifests.Conditions;
using Skybrud.Essentials.Umbraco.Manifests.Extensions;
using Skybrud.Essentials.Umbraco.Manifests.Extensions.Dashboards;
using Skybrud.Essentials.Umbraco.Manifests.Extensions.Modals;
using Umbraco.Cms.Core.Manifest;
using Umbraco.Cms.Infrastructure.Manifest;

using static Limbo.Umbraco.Tasks.TasksPackage;

namespace Limbo.Umbraco.Tasks;

public class TasksPackageManifestReader : IPackageManifestReader {

    public Task<IEnumerable<PackageManifest>> ReadPackageManifestsAsync() {

        IEnumerable<PackageManifest> manifests = [
            new() {
                Id = Alias,
                Name = Name,
                AllowTelemetry = true,
                Version = InformationalVersion,
                Extensions = [..GetExtensions()],
                Importmap = new PackageManifestImportmap {
                    Imports = new Dictionary<string, string> {
                        {"@limbo-tasks/elements/task-execution-modal", $"/App_Plugins/{Alias}/Elements/TaskExecutionModal.js"},
                        {"@limbo-tasks/elements/package-info-modal", $"/App_Plugins/{Alias}/Elements/PackageInfoModal.js"},
                        {"@limbo-tasks/elements/task-info-modal", $"/App_Plugins/{Alias}/Elements/TaskInfoModal.js"},
                        {"@limbo-tasks/elements/task-result", $"/App_Plugins/{Alias}/Elements/TaskResult.js"},
                        {"@limbo-tasks/elements/service", $"/App_Plugins/{Alias}/tasks.service.js"},
                        {"@limbo-tasks/elements/utils", $"/App_Plugins/{Alias}/tasks.utils.js"}
                    }
                }
            }
        ];

        return Task.FromResult(manifests);

    }

    private static IEnumerable<IExtension> GetExtensions() {

        yield return new DashboardExtension {
            Alias = $"{Alias}.Dashboard",
            Name = $"{Name}: Dashboard",
            Element = $"/App_Plugins/{Alias}/Elements/Dashboard.js",
            Weight = 100,
            Meta = new DashboardMeta { Label = "Tasks", PathName = "tasks" },
            Conditions = [
                SectionAliasCondition.Settings
            ]
        };

        yield return new ModalExtension {
            Alias = $"{Alias}.ExecutionModal",
            Name = $"{Name}: Execution Modal",
            Element = $"/App_Plugins/{Alias}/Elements/TaskExecutionModal.js",
        };

        yield return new ModalExtension {
            Alias = $"{Alias}.PackageInfoModal",
            Name = $"{Name}: Package Information Modal",
            Element = $"/App_Plugins/{Alias}/Elements/PackageInfoModal.js",
        };

        yield return new ModalExtension {
            Alias = $"{Alias}.TaskInfoModal",
            Name = $"{Name}: Task Information Modal",
            Element = $"/App_Plugins/{Alias}/Elements/TaskInfoModal.js",
        };

    }

}
