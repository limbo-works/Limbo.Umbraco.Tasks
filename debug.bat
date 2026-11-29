@echo off
dotnet build src/Limbo.Umbraco.Tasks --configuration Debug /t:rebuild /t:pack -p:PackageOutputPath=c:\nuget\Umbraco17