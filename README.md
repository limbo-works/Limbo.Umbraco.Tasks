# Limbo Tasks


[![GitHub license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/limbo-works/Limbo.Umbraco.Tasks/blob/v17/main/LICENSE.md)
[![NuGet](https://img.shields.io/nuget/vpre/Limbo.Umbraco.Tasks.svg)](https://www.nuget.org/packages/Limbo.Umbraco.Tasks)
[![NuGet downloads](https://img.shields.io/nuget/dt/Limbo.Umbraco.Tasks.svg)](https://www.nuget.org/packages/Limbo.Umbraco.Tasks)

**Not another task runner.**

**Limbo.Umbraco.Tasks** is a package for Umbraco CMS that provides a common foundation for describing tasks, tracking their execution and persisting their results to the Umbraco database.

Rather than introducing another way of scheduling or executing tasks, the package focuses on describing what happens during an execution and making the results available afterwards.

At Limbo, we primarily use this package as the foundation for our various import and integration packages. An import may consist of multiple steps, each containing any number of sub-tasks. By representing these as a hierarchy of task items, we can provide a detailed overview of what happened during an import, including which items were added, updated, deleted or failed.

The package introduces a **Tasks** dashboard in the **Settings** section of the Umbraco backoffice, allowing users to browse previous task executions and inspect their individual results.

## Features

- A common model for describing tasks and their results.
- Hierarchical task structures with support for multiple levels of sub-tasks.
- Tracking of execution status, start time and duration.
- Recording of messages, exceptions and actions performed during execution.
- Registration of packages and their associated tasks.
- Persistence of task execution results in the Umbraco database.
- A backoffice dashboard for browsing and inspecting past executions.
- Filtering of executions by package, task and status.
- Integration with Umbraco's recurring hosted services.


<br /><br />

## Installation

The package is available via [NuGet](https://www.nuget.org/packages/Limbo.Umbraco.Tasks). To install the latest pre-release, use the following command:

```bash
dotnet add package Limbo.Umbraco.Tasks --prerelease
```
or
```bash
Install-Package Limbo.Umbraco.Tasks -Pre
```

### Umbraco compatibility

| Package version | Umbraco version | .NET version |
| --- | --- | --- |
| 17.x | 17.6+ | .NET 10 |

<br /><br />

## Getting started

### Registering packages and tasks

Packages and their associated tasks can be registered through the `LimboTasks()` extension method on `IUmbracoBuilder`.

The following example registers a package responsible for importing products, with separate tasks for importing categories and products.

```csharp
using Limbo.Umbraco.Tasks.Composing;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;

public class ProductImportComposer : IComposer {

    public void Compose(IUmbracoBuilder builder) {

        builder.LimboTasks()
            .AddPackage("MyProductImport", "Product Import")
            .AddTask("ImportCategories", "Import categories")
            .AddTask("ImportProducts", "Import products");

    }

}
```

The registration provides metadata about the package and its tasks, allowing executions to be grouped and identified in the backoffice.

Registering a task does not schedule or execute it. The implementation and execution of the task remain the responsibility of your own package or solution.

### Describing a task

At the core of the package is the `TaskItem` class, which represents an individual task or sub-task.

A task item may contain information about its execution, including its name, status, duration, message, action and any exception encountered during execution.

A task item may also contain child task items, allowing complex operations to be represented as a hierarchy.

```csharp
using Limbo.Umbraco.Tasks.Models;

TaskItem task = TaskItem.StartNew("Import products");

// Describe the retrieval of products
TaskItem fetch = task.AddTask("Fetch products").Start();

// Fetch products from an external API ...

fetch.Message = "Fetched 2 products.";
fetch.Completed();

// Describe the processing of products
TaskItem process = task.AddTask("Process products").Start();

// Describe the result of importing each product
process.AddTask("Product #123")
    .SetAction(TaskAction.Added)
    .Completed();

process.AddTask("Product #456")
    .SetAction(TaskAction.Updated)
    .Completed();

process.Completed();

task.Completed();
```

The resulting task hierarchy can be illustrated as follows:

```text
Import products
├── Fetch products
└── Process products
    ├── Product #123 (Added)
    └── Product #456 (Updated)
```

Each task item describes an individual part of the execution, making it possible to represent both the overall result and the results of individual operations.

### Task statuses

The `TaskStatus` enum describes the execution status of a task item.

| Status | Description |
| --- | --- |
| `Pending` | The task has not yet been completed, aborted or marked as failed. |
| `Completed` | The task completed successfully. |
| `Aborted` | The task was intentionally aborted. |
| `Failed` | The task failed during execution. |

The package provides a number of extension methods for working with task items, including `Start()`, `Completed()`, `Failed()` and `Aborted()`.

When a task item is marked as failed using the `Failed()` extension method, the failure is automatically propagated to its parent task items.

### Task actions

In addition to its execution status, a task item may describe the action performed during execution through the `TaskAction` enum.

This is particularly useful for imports and integrations, where an operation may result in different actions depending on the state of the data being processed.

| Action | Description |
| --- | --- |
| `None` | No action was specified. |
| `NotModified` | The item was evaluated, but no changes were necessary. |
| `Added` | A new item was added. |
| `Updated` | An existing item was updated. |
| `Deleted` | An item was deleted or marked for deletion. |
| `Rejected` | An item was rejected, for example due to validation. |

The action and status of a task item are independent. For instance, an import of an individual product may complete successfully without making any changes to the product.

### Handling exceptions

Exceptions encountered during execution can be associated with individual task items.

```csharp
TaskItem item = task.AddTask("Import product #123").Start();

try {

    // Import the product ...

    item.SetAction(TaskAction.Updated).Completed();

} catch (Exception ex) {

    item.Failed(ex);

}
```

The exception is included in the task result, allowing it to be inspected afterwards through the backoffice.

### Persisting task results

Once a task has finished executing, its result can be persisted to the Umbraco database using the `TasksService` class.

The service is registered with Umbraco's dependency injection container and can be injected into your own services, controllers or hosted services.

```csharp
Guid key = await tasksService.SaveResult("MyProductImport", "1.0.0", "ImportProducts", task);
```

The arguments identify the package, its version, the registered task and the result of the execution.

The entire task hierarchy is persisted as a single execution, including the individual results of all child task items.

Each execution is assigned a unique key, which can subsequently be used to retrieve the result.

## Backoffice

The package adds a **Tasks** dashboard to the **Settings** section of the Umbraco backoffice.

The dashboard provides a central overview of task executions across the various packages and integrations installed in an Umbraco solution.

From the dashboard, users can:

- Browse registered packages and tasks.
- Browse previous task executions.
- Filter executions by package, task and execution status.
- Inspect individual executions and their task item hierarchy.
- View execution times, durations, statuses, actions and messages.
- Inspect exceptions associated with failed task items.
- Share direct links to individual executions.

This is particularly useful for recurring imports and integrations, where users may need to investigate why an import failed, whether a particular item was processed, or what changes were made during a previous execution.

## Working with task results

In addition to the backoffice dashboard, the `TasksService` class provides a programmatic API for working with persisted task results.

For example, the latest execution of a particular task can be retrieved as follows:

```csharp
TaskExecution? execution = await tasksService.GetLatestResult("MyProductImport", "ImportProducts");
```

A specific execution can be retrieved using its unique key:

```csharp
TaskExecution? execution = await tasksService.GetResult(key);
```

For more advanced scenarios, the `TaskResultQuery` class can be used to query executions by package, task, status and date range, with support for pagination.

```csharp
TaskResultPage page = await tasksService.GetResults(new TaskResultQuery {
    PackageAlias = "MyProductImport",
    TaskAlias = "ImportProducts",
    Status = TaskStatus.Failed,
    Take = 10
});
```

## Scheduling and execution

Limbo.Umbraco.Tasks does not require tasks to be executed in any particular way.

Tasks may be executed as part of a recurring hosted service, an API request, a notification handler, a third-party scheduling framework or any other mechanism suitable for your solution.

For packages using Umbraco's built-in recurring hosted services, Limbo.Umbraco.Tasks also provides the `TasksRecurringHostedServiceBase` class, which extends Umbraco's `RecurringHostedServiceBase` with functionality for persisting task results.

Regardless of how a task is executed, its results can be represented using the same task item model and made available through the same backoffice dashboard.

## Issues and feedback

If you encounter a bug, have a feature request or have suggestions for improving the package, feel free to create an issue on our [GitHub issue tracker](https://github.com/limbo-works/Limbo.Umbraco.Tasks/issues).

## License

Copyright © 2026 [Limbo](https://www.limbo.works/).

The package is licensed under the [MIT License](LICENSE.md).
