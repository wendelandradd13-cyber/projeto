using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
namespace ScoobyShop.Api;
public class Account {
 public int Id {get;set;}
 [MaxLength(100)] public string Name {get;set;} = "";
 [MaxLength(200)] public string Email {get;set;} = "";
 [JsonIgnore] public string PasswordHash {get;set;} = "";
 public string Role {get;set;} = "user";
 [JsonIgnore,ConcurrencyCheck] public int TokenVersion {get;set;}
 [JsonIgnore,ConcurrencyCheck] public string? ResetTokenHash {get;set;}
 [JsonIgnore] public DateTime? ResetExpires {get;set;}
}
public class Pet {
 public int Id {get;set;} public int OwnerId {get;set;}
 public Account Owner {get;set;} = null!;
 [MaxLength(100)] public string Name {get;set;} = "";
 [MaxLength(1000)] public string Notes {get;set;} = "";
}
public class Service {
 public int Id {get;set;} public string Name {get;set;} = "";
 public int DurationMinutes {get;set;} public int PriceCents {get;set;}
}
public class Appointment {
 public int Id {get;set;} public int PetId {get;set;} public Pet Pet {get;set;} = null!;
 public int ServiceId {get;set;} public Service Service {get;set;} = null!;
 public DateTime ScheduledAt {get;set;}
 public int Stage {get;set;} = 0;
 [ConcurrencyCheck] public int Version {get;set;}
 public bool Collected {get;set;}
 public bool Cancelled {get;set;}
 public int? Rating {get;set;}
 public string Notes {get;set;} = "";
 public DateTime UpdatedAt {get;set;} = DateTime.UtcNow;
 public List<TimelineEvent> History {get;set;} = [];
 public List<Message> Messages {get;set;} = [];
 public List<Photo> Photos {get;set;} = [];
}
public class TimelineEvent {
 public int Id {get;set;} public int AppointmentId {get;set;}
 public int Stage {get;set;} public string Description {get;set;} = "";
 public string Author {get;set;} = ""; public DateTime At {get;set;} = DateTime.UtcNow;
}
public class Message {
 public int Id {get;set;} public int AppointmentId {get;set;}
 public string Author {get;set;} = ""; public string Text {get;set;} = "";
 public DateTime At {get;set;} = DateTime.UtcNow;
}
public class Photo {
 public int Id {get;set;} public int AppointmentId {get;set;}
 public int Stage {get;set;} public string Caption {get;set;} = "";
 [JsonIgnore] public byte[] Content {get;set;} = [];
 public string ContentType {get;set;} = "";
 public DateTime At {get;set;} = DateTime.UtcNow;
}
public class ShopDb(DbContextOptions<ShopDb> options) : DbContext(options) {
 public DbSet<Account> Accounts => Set<Account>();
 public DbSet<Pet> Pets => Set<Pet>();
 public DbSet<Service> Services => Set<Service>();
 public DbSet<Appointment> Appointments => Set<Appointment>();
 public DbSet<Photo> Photos => Set<Photo>();
 public DbSet<Product> Products => Set<Product>();
 public DbSet<Order> Orders => Set<Order>();
 protected override void OnModelCreating(ModelBuilder b) {
  b.Entity<Account>().HasIndex(x=>x.Email).IsUnique();
  b.Entity<Product>().HasIndex(x=>x.Name).IsUnique();
  b.Entity<Order>().HasIndex(x=>new{x.OwnerId,x.RequestId}).IsUnique();
  b.Entity<Order>().HasOne(x=>x.Owner).WithMany().HasForeignKey(x=>x.OwnerId).OnDelete(DeleteBehavior.Restrict);
  b.Entity<Order>().HasMany(x=>x.Items).WithOne().HasForeignKey(x=>x.OrderId);
  b.Entity<Pet>().HasOne(x=>x.Owner).WithMany().HasForeignKey(x=>x.OwnerId).OnDelete(DeleteBehavior.Restrict);
  b.Entity<Appointment>().HasOne(x=>x.Pet).WithMany().HasForeignKey(x=>x.PetId).OnDelete(DeleteBehavior.Restrict);
  b.Entity<Appointment>().HasOne(x=>x.Service).WithMany().HasForeignKey(x=>x.ServiceId).OnDelete(DeleteBehavior.Restrict);
        b.Entity<Appointment>().HasIndex(x=>x.ScheduledAt).IsUnique().HasFilter("\"Cancelled\" = false");
  b.Entity<Appointment>().HasMany(x=>x.History).WithOne().HasForeignKey(x=>x.AppointmentId);
  b.Entity<Appointment>().HasMany(x=>x.Messages).WithOne().HasForeignKey(x=>x.AppointmentId);
  b.Entity<Appointment>().HasMany(x=>x.Photos).WithOne().HasForeignKey(x=>x.AppointmentId);
  foreach(var entity in b.Model.GetEntityTypes())
   foreach(var property in entity.GetProperties().Where(p=>p.ClrType==typeof(DateTime)))
    property.SetValueConverter(new Microsoft.EntityFrameworkCore.Storage.ValueConversion.ValueConverter<DateTime,DateTime>(
     v=>v.ToUniversalTime(),v=>DateTime.SpecifyKind(v,DateTimeKind.Utc)));
 }
}
public record RegisterRequest([Required,MaxLength(100)] string Name, [Required,EmailAddress,MaxLength(200)] string Email, [Required,MinLength(6),MaxLength(128)] string Password, [Required,MaxLength(100)] string PetName);
public record LoginRequest([Required] string Email,[Required] string Password);
public record PetRequest([Required,MaxLength(100)] string Name,[MaxLength(1000)] string Notes);
public record AppointmentRequest(int PetId,int ServiceId,DateTime ScheduledAt);
public record StageRequest([Range(1,7)] int Stage,[MaxLength(1000)] string Notes,int Version);
public record TextRequest([Required,MaxLength(2000)] string Text);
public record RatingRequest([Range(1,5)] int Rating);
public record RescheduleRequest(DateTime ScheduledAt,int Version);
public record VersionRequest(int Version);
public record ForgotPasswordRequest([Required,EmailAddress,MaxLength(200)] string Email);
public record ResetPasswordRequest([Required,MaxLength(200)] string Token,[Required,MinLength(6),MaxLength(128)] string Password);
public record ChangePasswordRequest([Required,MaxLength(128)] string CurrentPassword,[Required,MinLength(6),MaxLength(128)] string Password);
public record PaymentRequest(int OrderId);

