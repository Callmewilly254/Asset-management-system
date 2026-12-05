using AssetManagement.Core.Models;
using Microsoft.EntityFrameworkCore;

namespace AssetManagement.Core.Data
{
    public class AppDbContext : DbContext
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
        {
        }

        public DbSet<User> Users => Set<User>();
        public DbSet<Asset> Assets => Set<Asset>();
        public DbSet<AssetAssignment> AssetAssignments => Set<AssetAssignment>();
        public DbSet<Department> Departments => Set<Department>();
        public DbSet<Category> Categories => Set<Category>();
        public DbSet<MaintenanceRecord> MaintenanceRecords => Set<MaintenanceRecord>();

        // Tracking module
        public DbSet<TrackedDevice> TrackedDevices => Set<TrackedDevice>();
        public DbSet<LocationPing> LocationPings => Set<LocationPing>();
        public DbSet<Geofence> Geofences => Set<Geofence>();
        public DbSet<Alert> Alerts => Set<Alert>();

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<User>()
                .HasIndex(u => u.Email)
                .IsUnique();

            modelBuilder.Entity<Asset>()
                .HasIndex(a => a.SerialNumber)
                .IsUnique();

            modelBuilder.Entity<Category>()
                .HasIndex(c => c.Name)
                .IsUnique();

            modelBuilder.Entity<Department>()
                .HasIndex(d => d.Name)
                .IsUnique();

            modelBuilder.Entity<AssetAssignment>()
                .HasOne(aa => aa.Asset)
                .WithMany(a => a.AssetAssignments)
                .HasForeignKey(aa => aa.AssetId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<AssetAssignment>()
                .HasOne(aa => aa.User)
                .WithMany(u => u.AssetAssignments)
                .HasForeignKey(aa => aa.UserId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Asset>()
                .HasOne(a => a.Category)
                .WithMany(c => c.Assets)
                .HasForeignKey(a => a.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<User>()
                .HasOne(u => u.Department)
                .WithMany(d => d.Users)
                .HasForeignKey(u => u.DepartmentId)
                .OnDelete(DeleteBehavior.SetNull)
                .IsRequired(false);

            modelBuilder.Entity<User>()
                .Property(u => u.Role)
                .HasConversion<string>();

            modelBuilder.Entity<Asset>()
                .Property(a => a.Status)
                .HasConversion<string>();

            // ---- Maintenance ----

            modelBuilder.Entity<MaintenanceRecord>(e =>
            {
                e.HasOne(m => m.Asset)
                 .WithMany()
                 .HasForeignKey(m => m.AssetId)
                 .OnDelete(DeleteBehavior.Restrict);

                e.Property(m => m.Status).HasConversion<string>();
                e.HasIndex(m => m.Status);
            });

            // ---- Tracking module ----

            modelBuilder.Entity<TrackedDevice>(e =>
            {
                e.HasOne(d => d.Asset)
                 .WithMany()
                 .HasForeignKey(d => d.AssetId)
                 .OnDelete(DeleteBehavior.Restrict);

                e.HasIndex(d => d.RegisteredImei1);
                e.HasIndex(d => d.SerialNumber);

                e.Property(d => d.DeviceType).HasConversion<string>();
                e.Property(d => d.Status).HasConversion<string>();
            });

            modelBuilder.Entity<LocationPing>(e =>
            {
                e.HasOne(p => p.Device)
                 .WithMany(d => d.LocationPings)
                 .HasForeignKey(p => p.DeviceId)
                 .OnDelete(DeleteBehavior.Cascade);

                e.HasIndex(p => new { p.DeviceId, p.RecordedAt });
            });

            modelBuilder.Entity<Alert>(e =>
            {
                e.HasOne(a => a.Device)
                 .WithMany(d => d.Alerts)
                 .HasForeignKey(a => a.DeviceId)
                 .OnDelete(DeleteBehavior.Cascade);

                e.Property(a => a.Type).HasConversion<string>();
            });
        }

        // ---- New vs not new, recorded automatically on every new assignment ----

        public override int SaveChanges(bool acceptAllChangesOnSuccess)
        {
            ApplyAssignmentRules();
            return base.SaveChanges(acceptAllChangesOnSuccess);
        }

        public override Task<int> SaveChangesAsync(
            bool acceptAllChangesOnSuccess,
            CancellationToken cancellationToken = default)
        {
            ApplyAssignmentRules();
            return base.SaveChangesAsync(acceptAllChangesOnSuccess, cancellationToken);
        }

        private void ApplyAssignmentRules()
        {
            var added = ChangeTracker.Entries<AssetAssignment>()
                .Where(e => e.State == EntityState.Added)
                .Select(e => e.Entity)
                .ToList();

            foreach (var assignment in added)
            {
                var asset = assignment.Asset ?? Assets.Find(assignment.AssetId);
                if (asset == null) continue;

                assignment.AssetWasNewWhenIssued = asset.IsNew;
                asset.IsNew = false;
            }
        }
    }
}