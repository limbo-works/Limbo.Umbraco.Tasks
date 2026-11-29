using System.Threading.Tasks;
using Umbraco.Cms.Infrastructure.Migrations;

using static Limbo.Umbraco.Tasks.Constants.TasksConstants;

namespace Limbo.Umbraco.Tasks.Migrations.V1;

public class CreateTaskIndexes : AsyncMigrationBase {

    public CreateTaskIndexes(IMigrationContext context) : base(context) { }

    protected override Task MigrateAsync() {

        const string taskIndex = $"IX_{TableName}_PackageAlias_TaskAlias_CreateDate";
        const string dateIndex = $"IX_{TableName}_CreateDate";

        if (!IndexExists(taskIndex)) {
            Create.Index(taskIndex)
                .OnTable(TableName)
                .OnColumn("packageAlias").Ascending()
                .OnColumn("taskAlias").Ascending()
                .OnColumn("createDate").Descending()
                .WithOptions().NonClustered()
                .Do();
        }

        if (!IndexExists(dateIndex)) {
            Create.Index(dateIndex)
                .OnTable(TableName)
                .OnColumn("createDate").Descending()
                .WithOptions().NonClustered()
                .Do();
        }

        return Task.CompletedTask;

    }

}