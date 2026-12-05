using System;

namespace AssetManagement.Core.Models
{
    public enum MaintenanceStatus
    {
        AwaitingTechnician = 0,
        WithTechnician = 1,
        Repaired = 2,
        CannotBeRepaired = 3
    }

    public class MaintenanceRecord
    {
        public int Id { get; set; }

        public int AssetId { get; set; }
        public Asset Asset { get; set; } = null!;

        public int? AssignmentId { get; set; }     // the return that caused it, if any

        public MaintenanceStatus Status { get; set; } = MaintenanceStatus.AwaitingTechnician;
        public string IssueDescription { get; set; } = string.Empty;
        public DateTime ReportedAt { get; set; } = DateTime.UtcNow;

        public DateTime? SentAt { get; set; }
        public string? CarrierName { get; set; }   // who took it
        public string? Destination { get; set; }   // technician / vendor / location
        public DateTime? ExpectedBackAt { get; set; }

        public DateTime? CompletedAt { get; set; }
        public string? OutcomeNotes { get; set; }
    }
}