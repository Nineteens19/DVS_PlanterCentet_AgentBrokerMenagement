# Technology Stack - Managed Agent Broker System

## Frontend Stack (`03_Source/src/frontend`)
- **Framework**: Next.js `^14.2.5` (`output: 'standalone'`, App Router)
- **UI Library**: React `^18.3.1`, React DOM `^18.3.1`
- **Language**: TypeScript `^5.5.4`
- **Styling**: Tailwind CSS `^3.4.9`, PostCSS `^8.4.41`, Autoprefixer `^10.4.20`
- **Data Fetching / Cache**: `@tanstack/react-query` `^5.51.23`
- **Icons**: `lucide-react` `^0.428.0`
- **Testing & Tooling**:
  - Built-in Node test runner (`node:test` + `node:assert/strict` in `components/__tests__/*.test.ts`)
  - Playwright `^1.63.0` (declared in both `03_Source/package.json` and `03_Source/src/frontend/package.json`)
  - ESLint `^8.57.0` with `eslint-config-next` `14.2.5`

## Backend Stack (`03_Source/src/backend`)
- **Runtime / SDK**: .NET 8 (`net8.0`, `<RollForward>LatestMajor</RollForward>`)
- **Web Framework**: ASP.NET Core Web API (`Microsoft.NET.Sdk.Web`) with `Swashbuckle.AspNetCore` `6.6.2`
- **ORM / Database**: Microsoft Entity Framework Core `8.0.11` + `Microsoft.EntityFrameworkCore.SqlServer` `8.0.11` + SQL Server 2022 (`mcr.microsoft.com/mssql/server:2022-latest` in `docker-compose.yml`)
- **Domain Messaging**: `MediatR` `12.4.1`
- **Security / Cryptography**:
  - `System.IdentityModel.Tokens.Jwt` `8.0.1`, `Microsoft.IdentityModel.Tokens` `8.0.1`
  - Custom AES-256-GCM field encryption (`Aes256GcmValueConverter`, `Aes256GcmDataProtectionProvider`)
- **Document Export**: `QuestPDF` `2024.3.0`
- **HTTP Integrations**: `Microsoft.Extensions.Http` `8.0.0` (SharePoint Graph, Power Automate Teams Adaptive Cards, DEVES Master API client)

## Infrastructure & Containers (`03_Source`)
- **Containerization**: Docker Compose (`03_Source/docker-compose.yml`) defining 3 services:
  - `database`: SQL Server 2022 (`1433:1433`)
  - `backend-api`: `.NET 8` container (`5001:8080`)
  - `frontend-portal`: Next.js standalone container (`3000:3000`, `NEXT_PUBLIC_ENABLE_DEMO_MODE=true`)
- **Local Scripts**: `03_Source/run-local.bat`, `03_Source/run-local.sh`
