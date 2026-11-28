using System.Text.Json;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using ProSim.Api.Data;

namespace ProSim.Api.Controllers
{
    /// <summary>
    /// The audit log of administrator actions (read-only; entries are written by the actions themselves).
    ///   GET /api/audit?action=&amp;entityType=&amp;entityId=&amp;actor=&amp;q=&amp;from=&amp;to=&amp;page=&amp;pageSize=
    /// NOTE: like the other admin endpoints this is not yet protected by authentication.
    /// </summary>
    [ApiController]
    [Route("api/audit")]
    public class AuditController : ControllerBase
    {
        private readonly ProSimDbContext _db;

        public AuditController(ProSimDbContext db) => _db = db;

        public record AuditEntryDto(Guid AuditId, DateTime OccurredAt, Guid? ActorUserId, string? ActorName, string Action,
            string EntityType, string? EntityId, string? EntityLabel, string Summary, string? Reason, JsonElement? Details);

        [HttpGet]
        public async Task<IActionResult> List([FromQuery] string? action, [FromQuery] string? entityType,
            [FromQuery] string? entityId, [FromQuery] Guid? actor, [FromQuery] string? q,
            [FromQuery] DateOnly? from, [FromQuery] DateOnly? to,
            [FromQuery] int page = 1, [FromQuery] int pageSize = 50, CancellationToken ct = default)
        {
            page = Math.Max(page, 1);
            pageSize = Math.Clamp(pageSize, 1, 200);

            var query = _db.AuditLog.AsNoTracking().AsQueryable();
            if (!string.IsNullOrWhiteSpace(action)) query = query.Where(e => e.Action == action);
            if (!string.IsNullOrWhiteSpace(entityType)) query = query.Where(e => e.EntityType == entityType);
            if (!string.IsNullOrWhiteSpace(entityId)) query = query.Where(e => e.EntityId == entityId);
            if (actor is Guid uid) query = query.Where(e => e.ActorUserId == uid);
            if (from is DateOnly f)
            {
                var fromUtc = DateTime.SpecifyKind(f.ToDateTime(TimeOnly.MinValue), DateTimeKind.Utc).AddHours(-3); // Nairobi day
                query = query.Where(e => e.OccurredAt >= fromUtc);
            }
            if (to is DateOnly t)
            {
                var toUtc = DateTime.SpecifyKind(t.AddDays(1).ToDateTime(TimeOnly.MinValue), DateTimeKind.Utc).AddHours(-3);
                query = query.Where(e => e.OccurredAt < toUtc);
            }
            if (!string.IsNullOrWhiteSpace(q))
            {
                var pattern = $"%{q.Trim()}%";
                query = query.Where(e => EF.Functions.ILike(e.Summary, pattern)
                    || (e.EntityLabel != null && EF.Functions.ILike(e.EntityLabel, pattern))
                    || (e.ActorName != null && EF.Functions.ILike(e.ActorName, pattern))
                    || (e.Reason != null && EF.Functions.ILike(e.Reason, pattern)));
            }

            var total = await query.CountAsync(ct);
            var rows = await query.OrderByDescending(e => e.OccurredAt)
                .Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
            var actions = await _db.AuditLog.AsNoTracking().Select(e => e.Action).Distinct().OrderBy(a => a).ToListAsync(ct);

            return Ok(new
            {
                total,
                page,
                pageSize,
                actions,
                items = rows.Select(e => new AuditEntryDto(e.AuditId, DateTime.SpecifyKind(e.OccurredAt, DateTimeKind.Utc),
                    e.ActorUserId, e.ActorName, e.Action, e.EntityType, e.EntityId, e.EntityLabel, e.Summary, e.Reason,
                    ParseDetails(e.Details))),
            });
        }

        private static JsonElement? ParseDetails(string? json)
        {
            if (string.IsNullOrWhiteSpace(json)) return null;
            try { return JsonSerializer.Deserialize<JsonElement>(json); }
            catch (JsonException) { return null; }
        }
    }
}
