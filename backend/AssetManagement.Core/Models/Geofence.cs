// Geofence.cs
namespace AssetManagement.Core.Models
{
    public class Geofence
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public double CenterLat { get; set; }
        public double CenterLng { get; set; }
        public double RadiusMeters { get; set; }
    }
}