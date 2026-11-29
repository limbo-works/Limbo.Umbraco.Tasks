using Newtonsoft.Json;
using Skybrud.Essentials.Json.Newtonsoft.Serialization;

namespace Limbo.Umbraco.Tasks;

public static class TasksUtils {

    private static readonly JsonSerializerSettings _jsonSettings = new() {
        ContractResolver = new CamelCaseJsonContractResolver()
    };

    public static string Serialize(object value) {
        return JsonConvert.SerializeObject(value, _jsonSettings);
    }

}