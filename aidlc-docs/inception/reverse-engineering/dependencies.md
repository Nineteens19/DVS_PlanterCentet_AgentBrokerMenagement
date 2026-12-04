# Dependencies - Managed Agent Broker System

## Internal Component Dependencies
1. **Frontend Internal Flow**:
   - `app/*/page.tsx` -> `context/AuthContext.tsx` & `services/apiClient.ts`
   - `services/apiClient.ts` -> `services/mockDataEngine.ts` (when `DIRECT_MOCK_MODE = true`)
   - `services/mockDataEngine.ts` -> `types/domain.ts` & `services/displayLabels.ts`
   - `components/ui/*` & `components/wizard/*` -> `types/domain.ts`, `services/displayLabels.ts`, `services/fileValidation.ts`
2. **Backend Project References (`03_Source/src/backend`)**:
   - `ManagedAgentBroker.API` -> `ManagedAgentBroker.Infrastructure`
   - `ManagedAgentBroker.Infrastructure` -> `ManagedAgentBroker.Domain`
   - `ManagedAgentBroker.Domain` -> standalone (only `MediatR`)

## External NPM Packages (`03_Source/src/frontend/package.json`)
| Package | Version | Purpose |
|---|---|---|
| `next` | `^14.2.5` | React App Router framework |
| `react`, `react-dom` | `^18.3.1` | Core UI runtime |
| `@tanstack/react-query` | `^5.51.23` | Async query/mutation caching |
| `lucide-react` | `^0.428.0` | Icon library |
| `tailwindcss`, `postcss`, `autoprefixer` | `^3.4.9` / `^8.4.41` / `^10.4.20` | Utility-first CSS styling |
| `typescript` | `^5.5.4` | Static typing |
| `eslint`, `eslint-config-next` | `^8.57.0` / `14.2.5` | Linting |
| `playwright` (also in root `03_Source/package.json`) | `^1.63.0` | End-to-end browser verification |

## External NuGet Packages (`03_Source/src/backend`)
| Project | Package | Version | Purpose |
|---|---|---|---|
| Domain | `MediatR` | `12.4.1` | Domain events / CQRS dispatch |
| API | `Swashbuckle.AspNetCore` | `6.6.2` | OpenAPI / Swagger UI |
| Infrastructure | `Microsoft.EntityFrameworkCore` | `8.0.11` | ORM & change tracking |
| Infrastructure | `Microsoft.EntityFrameworkCore.SqlServer` | `8.0.11` | SQL Server database provider |
| Infrastructure | `Microsoft.EntityFrameworkCore.Relational` | `8.0.11` | Relational mapping & migrations |
| Infrastructure | `QuestPDF` | `2024.3.0` | Audit trail PDF report export |
| Infrastructure | `System.IdentityModel.Tokens.Jwt` | `8.0.1` | JWT issuance & validation |
| Infrastructure | `Microsoft.IdentityModel.Tokens` | `8.0.1` | Token signing credentials |
| Infrastructure | `Microsoft.Extensions.Http` | `8.0.0` | Typed HttpClient factory |
| Infrastructure | `Microsoft.Extensions.Hosting.Abstractions` | `8.0.1` | `BackgroundService` SLA monitor |

## External Integrations (Configured / Sandboxed)
- **Microsoft SQL Server 2022**: Persisted state for .NET API (`appsettings.json` / `docker-compose.yml`).
- **SharePoint Online / Microsoft Graph**: Document storage (`SharePointSettings.UseSandboxSimulator = true`).
- **Microsoft Teams / Power Automate**: Executive Adaptive Card approvals (`TeamsApproval.PowerAutomateWebhookUrl`).
- **DEVES Master API**: Branch/department organizational mapping (`DevesMasterApiClient`).
- **LDAP / Active Directory**: Mentioned in UI (`Office365ApproverPicker`) and target specification (`P2026-009_AgentBrokerManagement_Flows.md`), currently simulated in frontend mockups.
