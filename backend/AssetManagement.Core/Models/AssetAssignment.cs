using System;

namespace AssetManagement.Core.Models
{
    public class AssetAssignment
    {
        public int Id { get; set; }

        public int AssetId { get; set; }
        public Asset Asset { get; set; } = null!;

        public int UserId { get; set; }
        public User User { get; set; } = null!;

        public DateTime AssignedDate { get; set; } = DateTime.UtcNow;
        public DateTime? ReturnedDate { get; set; }

        public bool AssetWasNewWhenIssued { get; set; }
        public string? ReturnReason { get; set; }
        public bool? ReturnedWorking { get; set; }
        public string? ReturnIssueDescription { get; set; }
        public int? ReplacementAssignmentId { get; set; }

        public bool IsActive => ReturnedDate == null;
    }
}