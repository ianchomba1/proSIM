using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using ProSim.Api.Data;
using ProSim.Api.Models;

namespace ProSim.Api.Services
{
    /// <summary>
    /// Records administrator actions in the append-only AuditLog table.
    /// <see cref="RecordAsync"/> only adds the entry to the DbContext: the caller's SaveChangesAsync writes it in the
    /// same transaction as the action itself, so an action is never saved without its audit entry (or the reverse).
    /// </summary>
    public class AuditLog
    {
        public static class Actions
        {
            public const string ApplicationApproved = "ApplicationApproved";
            public const string ApplicationRejected = "ApplicationRejected";
            public const string SimAdded = "SimAdded";
            public const string SimsImported = "SimsImported";
            public const string SimRemoved = "SimRemoved";
            public const string SimSuspended = "SimSuspended";
            public const string SimDeactivated = "SimDeactivated";
            public const string SimReactivated = "SimReactivated";
            public const string EmployeeAdded = "EmployeeAdded";
            public const string EmployeesImported = "EmployeesImported";
            public const string CdrImported = "CdrImported";
            public const string MisuseScored = "MisuseScored";
            public const string AlertsReviewed = "AlertsReviewed";
        }

        private readonly ProSimDbContext _db;

        public AuditLog(ProSimDbContext db) => _db = db;

        public async Task<AuditLogEntry> RecordAsync(Guid? actorUserId, string action, string entityType, string? entityId,
            string? entityLabel, string summary, string? reason = null, object? details = null, CancellationToken ct = default)
        {
            string? actorName = null;
            if (actorUserId is Guid uid)
                actorName = await _db.Users.AsNoTracking().Where(u => u.Id == uid).Select(u => u.FullName).FirstOrDefaultAsync(ct);

            var entry = new AuditLogEntry
            {
                AuditId = Guid.NewGuid(),
                OccurredAt = DateTime.UtcNow,
                ActorUserId = actorUserId,
                ActorName = actorName,
                Action = action,
                EntityType = entityType,
                EntityId = entityId,
                EntityLabel = Truncate(entityLabel, 200),
                Summary = summary,
                Reason = string.IsNullOrWhiteSpace(reason) ? null : reason.Trim(),
                Details = details is null ? null : JsonSerializer.Serialize(details),
            };
            _db.AuditLog.Add(entry);
            return entry;
        }

        private static string? Truncate(string? s, int max) => s is null || s.Length <= max ? s : s[..max];
    }
}
