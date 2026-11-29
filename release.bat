@echo off
dotnet build src/Limbo.Umbraco.Tasks --configuration Release /t:rebuild /t:pack -p:PackageOutputPath=../../releases/nuget