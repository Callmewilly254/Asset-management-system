using System;
using System.Collections.Generic;

namespace AssetManagement.Core.Models
{
    public enum AssetStatus
    {
        Available = 0,
        Assigned = 1,
        UnderMaintenance = 2,
        Retired = 3,
        AwaitingMaintenance = 4,
        Disposed = 5
    }

    public class Asset
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;

        public int CategoryId { get; set; }
        public Category Category { get; set; } = null!;

        public string SerialNumber { get; set; } = string.Empty;
        public AssetStatus Status { get; set; } = AssetStatus.Available;
        public DateTime DateAdded { get; set; } = DateTime.UtcNow;

        public bool IsNew { get; set; } = true;
        public DateTime? DisposedAt { get; set; }
        public string? DisposalReason { get; set; }

        public ICollection<AssetAssignment> AssetAssignments { get; set; } = new List<AssetAssignment>();
    }
}