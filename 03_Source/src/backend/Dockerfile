FROM mcr.microsoft.com/dotnet/sdk:10.0-noble AS build
WORKDIR /src

COPY ["Directory.Build.props", "./"]
COPY ["src/backend/ManagedAgentBroker.Domain/ManagedAgentBroker.Domain.csproj", "src/backend/ManagedAgentBroker.Domain/"]
COPY ["src/backend/ManagedAgentBroker.Infrastructure/ManagedAgentBroker.Infrastructure.csproj", "src/backend/ManagedAgentBroker.Infrastructure/"]
COPY ["src/backend/ManagedAgentBroker.API/ManagedAgentBroker.API.csproj", "src/backend/ManagedAgentBroker.API/"]

RUN dotnet restore "src/backend/ManagedAgentBroker.API/ManagedAgentBroker.API.csproj"

COPY . .
WORKDIR "/src/src/backend/ManagedAgentBroker.API"
RUN dotnet build "ManagedAgentBroker.API.csproj" -c Release -o /app/build --no-restore
RUN dotnet publish "ManagedAgentBroker.API.csproj" -c Release -o /app/publish /p:UseAppHost=false --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0-noble AS final
WORKDIR /app
EXPOSE 8080
COPY --from=build /app/publish .
USER $APP_UID
HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
  CMD ["dotnet", "ManagedAgentBroker.API.dll", "--help"]
ENTRYPOINT ["dotnet", "ManagedAgentBroker.API.dll"]
