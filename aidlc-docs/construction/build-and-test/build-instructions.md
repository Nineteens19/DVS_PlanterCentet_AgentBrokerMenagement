# Build Instructions

## Prerequisites
- **Frontend Build Tool**: Node.js `v24.15.0` LTS (`npm` `11.12.1`), Next.js `14.2.5`, TypeScript
- **Backend Build Tool**: `.NET 10 SDK` (`net10.0` target framework), ASP.NET Core MVC Web API (`[ApiController]`), Entity Framework Core 10
- **Environment Variables** (Docker / Server deployment — see `03_Source/.env.example`):
  - `MSSQL_SA_PASSWORD`
  - `MASTER_ENCRYPTION_KEY`
  - `JWT_SECRET_KEY`
  - `NEXT_PUBLIC_API_URL` (optional; defaults to `http://localhost:5001/api`)
  - `NEXT_PUBLIC_ENABLE_DEMO_MODE` (`true` for browser-local mock mode `v6`)
- **System Requirements**: Windows / Linux, >= 4 GB RAM, >= 2 GB free disk space

## Build Steps

### 1. Install Dependencies
```powershell
# Frontend packages (includes fast-check & tsx)
cd 03_Source\src\frontend
npm install

# Monorepo Playwright E2E dependencies (optional for E2E)
cd ..\..
npm install

# Backend NuGet restore
dotnet restore ManagedAgentBroker.slnx
```

### 2. Configure Environment (Optional for Containerized Run)
```powershell
cd 03_Source
Copy-Item .env.example .env
```

### 3. Build All Units
```powershell
# Frontend TypeScript check & production standalone build
cd 03_Source\src\frontend
npx tsc --noEmit
npm run build

# Backend .NET 10 Release build
cd ..\..
dotnet build ManagedAgentBroker.slnx -c Release
```

### 4. Verify Build Success
- **Frontend Expected Output**: `0` TypeScript errors from `npx tsc --noEmit`; Next.js `.next/standalone` bundle generated without errors.
- **Backend Expected Output**: `Build succeeded. 0 Error(s)` across `ManagedAgentBroker.Domain`, `ManagedAgentBroker.Infrastructure`, `ManagedAgentBroker.API`, and all 3 test projects.

## Troubleshooting

### Missing `.NET 10 SDK` on Local Workstation
- **Cause**: Only `.NET 8 Runtime` is pre-installed globally.
- **Solution**: Run Microsoft's official installer into user-local path:
  ```powershell
  $dir = "$env:LOCALAPPDATA\Microsoft\dotnet"
  Invoke-WebRequest -Uri "https://dot.net/v1/dotnet-install.ps1" -OutFile "$dir\dotnet-install.ps1"
  & "$dir\dotnet-install.ps1" -Channel 10.0 -InstallDir $dir
  ```
  Then invoke `& "$env:LOCALAPPDATA\Microsoft\dotnet\dotnet.exe" build ManagedAgentBroker.slnx`.
