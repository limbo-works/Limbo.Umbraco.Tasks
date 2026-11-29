using Limbo.Umbraco.Tasks.Migrations.V1;
using Umbraco.Cms.Core.Packaging;

namespace Limbo.Umbraco.Tasks.Migrations;

public class TaskMigrationPlan : PackageMigrationPlan {

    public TaskMigrationPlan() : base(TasksPackage.Alias) { }

    protected override void DefinePlan() {
        To<CreateTaskTable>("create-task-table");
        To<CreateTaskIndexes>("create-task-indexes");
    }

}