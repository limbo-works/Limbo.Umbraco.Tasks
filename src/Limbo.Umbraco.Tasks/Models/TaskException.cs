using System;
using System.Collections.Generic;
using System.Diagnostics.CodeAnalysis;
using System.Reflection;
using Newtonsoft.Json;
using Newtonsoft.Json.Linq;
using Skybrud.Essentials.Strings.Extensions;

namespace Limbo.Umbraco.Tasks.Models;

public class TaskException : ITaskException {

    public required string ClassName { get; init; }

    public required string Message { get; init; }

    public required string StackTrace { get; init; }

    public ITaskException? InnerException { get; init; }

    [JsonExtensionData]
    public IDictionary<string, JToken> AdditionalProperties { get; set; } = new Dictionary<string, JToken>();

    public TaskException() { }

    [SetsRequiredMembers]
    public TaskException(Exception ex) {
        ClassName = ex.GetType().FullName ?? ex.GetType().Name;
        Message = ex.Message;
        StackTrace = ex.StackTrace ?? string.Empty;
        InnerException = ex.InnerException is {} inner? new TaskException(inner) : null;
        AdditionalProperties = GetAdditionalProperties(ex);
    }

    private static IDictionary<string, JToken> GetAdditionalProperties(Exception? ex) {

        if (ex is null) return new Dictionary<string, JToken>();

        Dictionary<string, JToken> properties = new();

        foreach (PropertyInfo property in ex.GetType().GetProperties(BindingFlags.Public | BindingFlags.Instance)) {

            if (property.DeclaringType is null || property.DeclaringType.IsAssignableFrom(typeof(Exception))) continue;
            if (property.GetMethod?.IsPublic != true || property.GetIndexParameters().Length > 0) continue;
            if (property.GetMethod.GetBaseDefinition().DeclaringType == typeof(Exception)) continue;

            object? value = property.GetValue(ex);

            properties[property.Name.ToCamelCase()] = value is null ? JValue.CreateNull() : JToken.FromObject(value);

        }

        return properties;

    }

}