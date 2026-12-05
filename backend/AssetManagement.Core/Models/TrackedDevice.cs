// TrackedDevice.cs
using System.ComponentModel.DataAnnotations;

namespace AssetManagement.Core.Models
{
    public class TrackedDevice
    {
        public int Id { get; set; }

        public int AssetId { get; set; }
        public Asset Asset { get; set; } = null!;

        public DeviceType DeviceType { get; set; }
        [MaxLength(100)]
public string? Manufacturer { get; set; }

[MaxLength(100)]
public string? Model { get; set; }

        [MaxLength(15)]
        public string? RegisteredImei1 { get; set; }

        [MaxLength(15)]
        public string? RegisteredImei2 { get; set; }

        [MaxLength(100)]
        public string? SerialNumber { get; set; }

        [MaxLength(25)]
        public string? RegisteredIccid { get; set; }

        // Hash of the device API key (never store the raw key)
        [Required]
        public string ApiKeyHash { get; set; } = string.Empty;

        // Public key for verifying signed check-ins (used in the tamper phase)
        public string? PublicKey { get; set; }

        public DeviceStatus Status { get; set; } = DeviceStatus.Active;

        public DateTime? LastSeenAt { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

        public ICollection<LocationPing> LocationPings { get; set; } = new List<LocationPing>();
        public ICollection<Alert> Alerts { get; set; } = new List<Alert>();
    }
}