using System.Security.Cryptography;
using System.Text;

namespace AssetManagement.Core.Services
{
    public static class DeviceKeyHelper
    {
        // Key format: "{deviceId}.{secret}". The id lets the telemetry endpoint
        // look up one device, then compare the secret's hash.
        public static (string FullKey, string Hash) Generate(int deviceId)
        {
            var secretBytes = RandomNumberGenerator.GetBytes(32);
            var secret = Convert.ToBase64String(secretBytes)
                .Replace('+', '-').Replace('/', '_').TrimEnd('=');

            return ($"{deviceId}.{secret}", HashSecret(secret));
        }

        public static string HashSecret(string secret) =>
            Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(secret)));

        // Standard IMEI checksum (Luhn)
        public static bool IsValidImei(string imei)
        {
            if (imei.Length != 15 || !imei.All(char.IsDigit)) return false;

            int sum = 0;
            for (int i = 0; i < 15; i++)
            {
                int digit = imei[14 - i] - '0';
                if (i % 2 == 1)
                {
                    digit *= 2;
                    if (digit > 9) digit -= 9;
                }
                sum += digit;
            }
            return sum % 10 == 0;
        }
    }
}