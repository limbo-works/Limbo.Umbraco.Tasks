using System;

namespace Limbo.Umbraco.Tasks.Models.Api;

public class TaskResultsRequest {

    public DateTimeOffset? From { get; set; }

    public DateTimeOffset? To { get; set; }

    public TaskStatus? Status { get; set; }

    //public string? MachineName { get; set; }

    //public string? ApplicationId { get; set; }

    public int Skip { get; set; }

    public int Take { get; set; } = 100;

}