using System.Threading;
using System.Threading.Tasks;
using ManagedAgentBroker.Domain.DTOs;
using ManagedAgentBroker.Domain.Enums;

namespace ManagedAgentBroker.Infrastructure.Services;

public interface IRoleMatrixService
{
    Task<RoleMatrixSnapshotDto> GetMatrixAsync(CancellationToken ct = default);
    Task<RoleDefinitionDto> CreateCustomRoleAsync(CreateCustomRoleRequest request, string actorId, CancellationToken ct = default);
    Task<RoleDefinitionDto> UpdateRolePermissionsAsync(string roleKey, UpdateRolePermissionsRequest request, string actorId, CancellationToken ct = default);
    Task DeleteCustomRoleAsync(string roleKey, string actorId, CancellationToken ct = default);
    Task<BranchSharingPolicyDto> UpdateBranchSharingAsync(string branchCode, bool sameBranchAllowed, string actorId, CancellationToken ct = default);
    Task<bool> HasCapabilityAsync(string roleKey, SystemCapability capability, CancellationToken ct = default);
    Task<DataVisibilityScope> ResolveRoleDefaultScopeAsync(string roleKey, CancellationToken ct = default);
    Task<bool> IsBranchSharingAllowedAsync(string branchCode, CancellationToken ct = default);
    Task EnsureSeededDefaultsAsync(CancellationToken ct = default);
}
