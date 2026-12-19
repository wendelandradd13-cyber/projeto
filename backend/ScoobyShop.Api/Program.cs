using System.Security.Claims;
using System.Security.Cryptography;
using System.Text;
using System.Threading.RateLimiting;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using ScoobyShop.Api;
var builder = WebApplication.CreateBuilder(args);
builder.Services.AddControllers();
builder.Services.AddHttpClient("MercadoPago", client => client.BaseAddress = new Uri("https://api.mercadopago.com/"));
builder.Services.AddOpenApi();
builder.Services.AddSignalR();
builder.Services.AddProblemDetails();
builder.Services.AddRateLimiter(o=>{
 o.RejectionStatusCode=429;
 o.AddPolicy("auth",c=>RateLimitPartition.GetFixedWindowLimiter(c.Connection.RemoteIpAddress?.ToString()??"unknown",_=>new FixedWindowRateLimiterOptions{PermitLimit=20,Window=TimeSpan.FromMinutes(1),QueueLimit=0}));
});
var configuredShopConnection=builder.Configuration.GetConnectionString("Shop") ?? builder.Configuration["DATABASE_URL"];
var usingPostgres=!string.IsNullOrWhiteSpace(configuredShopConnection) && (configuredShopConnection.StartsWith("postgres://",StringComparison.OrdinalIgnoreCase)||configuredShopConnection.StartsWith("postgresql://",StringComparison.OrdinalIgnoreCase));
var shopConnection=configuredShopConnection ?? "Data Source=shop.db";
if(usingPostgres) {
 var uri=new Uri(shopConnection); var credentials=uri.UserInfo.Split(':',2);
 shopConnection=new Npgsql.NpgsqlConnectionStringBuilder { Host=uri.Host, Port=uri.Port>0?uri.Port:5432, Database=uri.AbsolutePath.Trim('/'), Username=Uri.UnescapeDataString(credentials[0]), Password=credentials.Length>1?Uri.UnescapeDataString(credentials[1]):"", SslMode=Npgsql.SslMode.Require }.ConnectionString;
}
builder.Services.AddDbContext<ShopDb>(o=>{
 o.ConfigureWarnings(w=>w.Ignore(Microsoft.EntityFrameworkCore.Diagnostics.RelationalEventId.PendingModelChangesWarning));
 if(shopConnection.StartsWith("Host=",StringComparison.OrdinalIgnoreCase)||shopConnection.StartsWith("postgres",StringComparison.OrdinalIgnoreCase))o.UseNpgsql(shopConnection);
 else o.UseSqlite(shopConnection);
});
builder.Services.AddScoped<PasswordHasher<Account>>();
var key = builder.Configuration["Jwt:Key"];
if (string.IsNullOrEmpty(key)) {
 if (!builder.Environment.IsDevelopment()) throw new InvalidOperationException("Configure Jwt__Key (mínimo 32 caracteres).");
 key = Convert.ToBase64String(RandomNumberGenerator.GetBytes(48));
}
if (key.Length < 32) throw new InvalidOperationException("Jwt__Key deve ter pelo menos 32 caracteres.");
builder.Services.AddSingleton(new TokenSettings(key));
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme).AddJwtBearer(o=>{
 o.TokenValidationParameters = new TokenValidationParameters {
  ValidateIssuerSigningKey=true, IssuerSigningKey=new SymmetricSecurityKey(Encoding.UTF8.GetBytes(key)),
  ValidateIssuer=true, ValidIssuer="ScoobyShop", ValidateAudience=true, ValidAudience="ScoobyShop",
  ValidateLifetime=true, ClockSkew=TimeSpan.FromSeconds(10)
 };
 o.Events = new JwtBearerEvents { OnMessageReceived = c=>{
  if(c.Request.Path.StartsWithSegments("/hubs/atendimentos") && c.Request.Query.TryGetValue("access_token",out var token)) c.Token=token;
  return Task.CompletedTask;
 },OnTokenValidated=async c=>{
  var db=c.HttpContext.RequestServices.GetRequiredService<ShopDb>();
  if(!int.TryParse(c.Principal?.FindFirstValue(ClaimTypes.NameIdentifier),out var id)){c.Fail("Token inválido.");return;}
  var account=await db.Accounts.FindAsync(id);
  if(account==null||c.Principal?.FindFirstValue("version")!=account.TokenVersion.ToString())c.Fail("Sessão expirada.");
 }};
});
builder.Services.AddAuthorization();
var origins = builder.Configuration.GetSection("Cors:Origins").Get<string[]>() ?? ["http://localhost:4200"];
builder.Services.AddCors(o=>o.AddDefaultPolicy(p=>p.WithOrigins(origins).AllowAnyHeader().AllowAnyMethod().AllowCredentials()));
var app = builder.Build();
app.UseExceptionHandler();
app.Use(async (context,next)=>{
 context.Response.Headers["X-Content-Type-Options"]="nosniff";
 if(context.Request.Path.StartsWithSegments("/api"))context.Response.Headers["Cache-Control"]="no-store";
 await next();
});
app.UseDefaultFiles();
app.UseStaticFiles();
app.UseRouting();
app.UseCors();
app.UseRateLimiter();
app.UseAuthentication();
app.UseAuthorization();
app.MapControllers();
app.MapHub<AttendanceHub>("/hubs/atendimentos",o=>o.CloseOnAuthenticationExpiration=true);
app.MapOpenApi().RequireAuthorization(new Microsoft.AspNetCore.Authorization.AuthorizeAttribute {Roles="admin"});
app.MapGet("/health",()=>Results.Ok(new {status="ok"}));
app.Map("/api/{**path}",()=>Results.NotFound());
app.MapFallbackToFile("index.csr.html");
using(var scope=app.Services.CreateScope()) {
 var db=scope.ServiceProvider.GetRequiredService<ShopDb>();
 if(usingPostgres) await db.Database.MigrateAsync();
 else await db.Database.EnsureCreatedAsync();
 if(!await db.Products.AnyAsync()) {
  var products=System.Text.Json.JsonSerializer.Deserialize<List<Product>>(await File.ReadAllTextAsync(Path.Combine(builder.Environment.ContentRootPath,"catalog.json")),new System.Text.Json.JsonSerializerOptions{PropertyNameCaseInsensitive=true})!;
  db.Products.AddRange(products);await db.SaveChangesAsync();
 }
 if(!await db.Services.AnyAsync()) {
  db.Services.AddRange(new Service{Name="Banho",DurationMinutes=60,PriceCents=6000},new Service{Name="Banho e tosa",DurationMinutes=120,PriceCents=10000});
  await db.SaveChangesAsync();
 }
 var adminEmail=builder.Configuration["Seed:AdminEmail"];
 var adminPassword=builder.Configuration["Seed:AdminPassword"];
 if(!string.IsNullOrWhiteSpace(adminEmail) && !string.IsNullOrWhiteSpace(adminPassword) && !await db.Accounts.AnyAsync(x=>x.Role=="admin")) {
  if(adminPassword.Length<6) throw new InvalidOperationException("Senha inicial da equipe deve ter pelo menos 6 caracteres.");
  var admin=new Account{Name="Equipe",Email=adminEmail.Trim().ToLowerInvariant(),Role="admin"};
  admin.PasswordHash=scope.ServiceProvider.GetRequiredService<PasswordHasher<Account>>().HashPassword(admin,adminPassword);
  db.Accounts.Add(admin); await db.SaveChangesAsync();
 }
}
app.Run();
public record TokenSettings(string Key);

