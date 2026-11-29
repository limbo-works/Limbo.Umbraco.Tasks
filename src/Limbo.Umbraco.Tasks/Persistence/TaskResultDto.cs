using System;
using Limbo.Umbraco.Tasks.Models;
using NPoco;
using Umbraco.Cms.Infrastructure.Persistence.DatabaseAnnotations;

namespace Limbo.Umbraco.Tasks.Persistence;

[TableName(TableName)]
[PrimaryKey("key", AutoIncrement = false)]
[ExplicitColumns]
public class TaskResultDto {

    public const string TableName = "LimboTasks";

    [Column("key")]
    public required Guid Key { get; set; }

    [Column("packageAlias")]
    [Length(128)]
    public required string PackageAlias { get; set; }

    [Column("packageVersion")]
    public string? PackageVersion { get; set; }

    [Column("taskAlias")]
    [Length(128)]
    public required string TaskAlias { get; set; }

    [Column("status")]
    [Length(32)]
    public required string Status { get; set; }

    [Column("machineName")]
    [Length(256)]
    public required string MachineName { get; set; }

    [Column("applicationId")]
    [Length(256)]
    public required string ApplicationId { get; set; }

    [Column("startTime")]
    [NullSetting(NullSetting = NullSettings.Null)]
    public DateTime? StartTime { get; set; }

    [Column("createDate")]
    public required DateTime CreateDate { get; set; }

    [Column("data")]
    [SpecialDbType(SpecialDbTypes.NVARCHARMAX)]
    public required string Data { get; set; }

}