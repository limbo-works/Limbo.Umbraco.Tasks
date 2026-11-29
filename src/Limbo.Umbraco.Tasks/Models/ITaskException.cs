using Newtonsoft.Json;

namespace Limbo.Umbraco.Tasks.Models;

public interface ITaskException {

    string ClassName { get; }

    string Message { get; }

    string StackTrace { get; }

    [JsonProperty(NullValueHandling = NullValueHandling.Ignore)]
    ITaskException? InnerException { get; }

}