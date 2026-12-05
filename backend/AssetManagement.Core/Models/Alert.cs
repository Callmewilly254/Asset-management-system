// Alert.cs
namespace AssetManagement.Core.Models
{
    public enum AlertType { ImeiMismatch, SimChange, GeofenceBreach, AttestationFailed, Offline }

    public class Alert
    {
        public int Id { get; set; }

        public int DeviceId { get; set; }
        public TrackedDevice Device { get; set; } = null!;

        public AlertType Type { get; set; }
        public string? Details { get; set; }
        public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
        public DateTime? ResolvedAt { get; set; }
    }
}