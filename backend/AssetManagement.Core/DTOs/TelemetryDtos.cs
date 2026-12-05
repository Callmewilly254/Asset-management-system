using System.ComponentModel.DataAnnotations;

namespace AssetManagement.Core.DTOs
{
    public class TelemetryDto
    {
        [Required]
        [Range(-90, 90)]
        public double Latitude { get; set; }

        [Required]
        [Range(-180, 180)]
        public double Longitude { get; set; }

        [Range(0, 100000)]
        public double? AccuracyMeters { get; set; }

        [RegularExpression(@"^\d{15}$", ErrorMessage = "IMEI must be 15 digits")]
        public string? Imei { get; set; }

        [RegularExpression(@"^\d{18,22}$", ErrorMessage = "ICCID must be 18 to 22 digits")]
        public string? Iccid { get; set; }

        // Set by the phone app after a hardware attestation check
        public bool? AttestationPassed { get; set; }
    }

    public class LocationPingDto
    {
        public long Id { get; set; }
        public double Latitude { get; set; }
        public double Longitude { get; set; }
        public double? AccuracyMeters { get; set; }
        public string? ReportedImei { get; set; }
        public string? ReportedIccid { get; set; }
        public bool? AttestationPassed { get; set; }
        public DateTime RecordedAt { get; set; }
    }
}