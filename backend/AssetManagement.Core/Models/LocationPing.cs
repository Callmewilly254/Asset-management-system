// LocationPing.cs
namespace AssetManagement.Core.Models
{
    public class LocationPing
    {
        public long Id { get; set; }

        public int DeviceId { get; set; }
        public TrackedDevice Device { get; set; } = null!;

        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public double? AccuracyMeters { get; set; }

        // What the device CLAIMS to be, compared against the registered values
        public string? ReportedImei { get; set; }
        public string? ReportedIccid { get; set; }
        public bool? AttestationPassed { get; set; }

        public DateTime RecordedAt { get; set; } = DateTime.UtcNow;
    }
}