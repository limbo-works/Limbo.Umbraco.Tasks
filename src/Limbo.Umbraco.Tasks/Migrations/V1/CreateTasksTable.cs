using System;
using System.Threading.Tasks;
using NPoco;
using Umbraco.Cms.Infrastructure.Migrations;
using Umbraco.Cms.Infrastructure.Persistence.DatabaseAnnotations;

using static Limbo.Umbraco.Tasks.Constants.TasksConstants;

namespace Limbo.Umbraco.Tasks.Migrations.V1;

public class CreateTaskTable : AsyncMigrationBase {

    public CreateTaskTable(IMigrationContext context) : base(context) { }

    protected override Task MigrateAsync() {

        if (!TableExists(TableName)) {
            Create.Table<TaskSchema>().Do();
        }

        return Task.CompletedTask;

    }

    /// <summary>
    /// Represents the initial database schema for the task table.
    /// This class must not be modified once the migration has been deployed.
    /// </summary>
    [TableName(TableName)]
    [PrimaryKey("key", AutoIncrement = false)]
    [ExplicitColumns]
    public class TaskSchema {

        [Column("key")]
        [PrimaryKeyColumn(AutoIncrement = false)]
        public Guid Key { get; set; }

        [Column("packageAlias")]
        [Length(128)]
        public string PackageAlias { get; set; } = null!;

        [Column("packageVersion")]
        [Length(128)]
        [NullSetting(NullSetting = NullSettings.Null)]
        public string? PackageVersion { get; set; }

        [Column("taskAlias")]
        [Length(128)]
        public string TaskAlias { get; set; } = null!;

        [Column("status")]
        [Length(32)]
        public required string Status { get; set; }

        [Column("machineName")]
        [Length(256)]
        public string MachineName { get; set; } = null!;

        [Column("applicationId")]
        [Length(256)]
        public string ApplicationId { get; set; } = null!;

        [Column("startTime")]
        [NullSetting(NullSetting = NullSettings.Null)]
        public DateTime? StartTime { get; set; }

        [Column("createDate")]
        public DateTime CreateDate { get; set; }

        [Column("data")]
        [SpecialDbType(SpecialDbTypes.NVARCHARMAX)]
        public string Data { get; set; } = null!;

    }

}