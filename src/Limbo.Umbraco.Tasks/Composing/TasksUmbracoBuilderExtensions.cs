using Umbraco.Cms.Core.DependencyInjection;

namespace Limbo.Umbraco.Tasks.Composing;

public static class TasksUmbracoBuilderExtensions {

    public static LimboTasksBuilder LimboTasks(this IUmbracoBuilder builder) {
        return new LimboTasksBuilder(builder.Services);
    }

}