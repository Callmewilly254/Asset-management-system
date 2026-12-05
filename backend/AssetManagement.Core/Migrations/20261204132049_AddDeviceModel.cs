using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace AssetManagement.Core.Migrations
{
    /// <inheritdoc />
    public partial class AddDeviceModel : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "Manufacturer",
                table: "TrackedDevices",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Model",
                table: "TrackedDevices",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "Manufacturer",
                table: "TrackedDevices");

            migrationBuilder.DropColumn(
                name: "Model",
                table: "TrackedDevices");
        }
    }
}
