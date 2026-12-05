using System.ComponentModel.DataAnnotations;

namespace AssetManagement.Core.DTOs
{
    public class DeviceCreateDto
    {
        [Required]
        public int AssetId { get; set; }

        // Phone, GpsTracker or BleTag
        [Required]
        public string DeviceType { get; set; } = string.Empty;

        [StringLength(100)]
        public string? Manufacturer { get; set; }

        [StringLength(100)]
        public string? Model { get; set; }

        [RegularExpression(@"^\d{15}$", ErrorMessage = "IMEI must be exactly 15 digits")]
        public string? Imei1 { get; set; }

        [RegularExpression(@"^\d{15}$", ErrorMessage = "IMEI must be exactly 15 digits")]
        public string? Imei2 { get; set; }

        [StringLength(100)]
        public string? SerialNumber { get; set; }

        [RegularExpression(@"^\d{18,22}$", ErrorMessage = "ICCID must be 18 to 22 digits")]
        public string? Iccid { get; set; }
    }

    public class DeviceDto
    {
        public int Id { get; set; }
        public int AssetId { get; set; }
        public string AssetSerialNumber { get; set; } = string.Empty;
        public string DeviceType { get; set; } = string.Empty;
        public string? Manufacturer { get; set; }
        public string? Model { get; set; }
        public string? Imei1 { get; set; }
        public string? Imei2 { get; set; }
        public string? SerialNumber { get; set; }
        public string? Iccid { get; set; }
        public string Status { get; set; } = string.Empty;
        public DateTime? LastSeenAt { get; set; }
        public DateTime CreatedAt { get; set; }
    }

    // Returned only at registration and key rotation. The key is never shown again.
    public class DeviceCreatedDto : DeviceDto
    {
        public string ApiKey { get; set; } = string.Empty;
    }
}