using Limbo.Umbraco.Tasks.Composing;
using Limbo.Umbraco.Tasks.Services;
using Microsoft.Extensions.DependencyInjection;
using Skybrud.Essentials.Umbraco.Composing;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;

namespace Limbo.Umbraco.Tasks.Composers;

public class TasksComposer : IComposer {

    public void Compose(IUmbracoBuilder builder) {

        builder.AddPackageManifestReader<TasksPackageManifestReader>();

        builder.Services.AddSingleton<TaskHelper>();
        builder.Services.AddSingleton(typeof(TaskHelper<>));
        builder.Services.AddSingleton<TaskRegistry>();
        builder.Services.AddSingleton<TasksService>();
        builder.Services.AddSingleton<ITaskResultStore, TaskResultStore>();

    }

}