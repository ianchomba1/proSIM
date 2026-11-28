using System;
using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace ProSim.Api.Models
{
    /// <summary>
    /// One administrator action (approving an application, suspending a SIM, importing data, reviewing alerts...).
    /// The table is append-only: a database trigger rejects UPDATE and DELETE, so entries cannot be changed later.
    /// The actor's name is copied in, so the entry still reads correctly if the account changes.
    /// </summary>
    [Table("AuditLog")]
    public class AuditLogEntry
    {
        [Key]
        [Column("AuditId")]
        public Guid AuditId { get; set; } = Guid.NewGuid();

        [Column("OccurredAt")]
        public DateTime OccurredAt { get; set; } = DateTime.UtcNow;

        /// <summary>users.id of the administrator, when known.</summary>
        [Column("ActorUserId")]
        public Guid? ActorUserId { get; set; }

        [MaxLength(150)]
        [Column("ActorName")]
        public string? ActorName { get; set; }

        /// <summary>What was done, e.g. SimSuspended, ApplicationApproved (see <see cref="Services.AuditLog.Actions"/>).</summary>
        [Required, MaxLength(50)]
        [Column("Action")]
        public string Action { get; set; } = string.Empty;

        /// <summary>The kind of record acted on: SimCard, Application, Employee, MisuseAlert, CdrImport.</summary>
        [Required, MaxLength(50)]
        [Column("EntityType")]
        public string EntityType { get; set; } = string.Empty;

        /// <summary>The record's ID (several actions, such as an import, have none).</summary>
        [MaxLength(100)]
        [Column("EntityId")]
        public string? EntityId { get; set; }

        /// <summary>A readable label for the record, e.g. the SIM's phone number or the applicant's name.</summary>
        [MaxLength(200)]
        [Column("EntityLabel")]
        public string? EntityLabel { get; set; }

        /// <summary>One sentence describing the action.</summary>
        [Required]
        [Column("Summary")]
        public string Summary { get; set; } = string.Empty;

        /// <summary>The reason or note the administrator gave, if any.</summary>
        [Column("Reason")]
        public string? Reason { get; set; }

        /// <summary>Extra facts as JSON (e.g. old and new status, rows added).</summary>
        [Column("Details")]
        public string? Details { get; set; }
    }
}
