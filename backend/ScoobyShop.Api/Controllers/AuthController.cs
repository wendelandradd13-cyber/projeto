using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.IdentityModel.Tokens.Jwt;
using System.Security.Claims;
using System.Text;
namespace ScoobyShop.Api.Controllers;
[ApiController,Route("api/auth"),Microsoft.AspNetCore.RateLimiting.EnableRateLimiting("auth")]
public class AuthController(ShopDb db, PasswordHasher<Account> hasher, TokenSettings settings,IConfiguration config) : ControllerBase {
 [HttpPost("register")]
 public async Task<IActionResult> Register(RegisterRequest r) {
  var email=r.Email.Trim().ToLowerInvariant();
  if(string.IsNullOrWhiteSpace(r.Name)||string.IsNullOrWhiteSpace(r.PetName)) return BadRequest(new{message="Informe nome e pet."});
  if(await db.Accounts.AnyAsync(x=>x.Email==email)) return Conflict(new{message="E-mail já cadastrado."});
  var a=new Account{Name=r.Name.Trim(),Email=email};
  a.PasswordHash=hasher.HashPassword(a,r.Password);
  db.Pets.Add(new Pet{Name=r.PetName.Trim(),Owner=a});
  try {await db.SaveChangesAsync();} catch(DbUpdateException) {return Conflict(new{message="Cadastro já existente."});}
  return Ok(new{message="Conta criada."});
 }
 [HttpPost("login")]
 public async Task<IActionResult> Login(LoginRequest r) {
  var login=r.Email.Trim().ToLowerInvariant();
  var a=await db.Accounts.SingleOrDefaultAsync(x=>x.Email==login||x.Name.ToLower()==login);
  if(a==null||hasher.VerifyHashedPassword(a,a.PasswordHash,r.Password)==PasswordVerificationResult.Failed)
   return Unauthorized(new{message="E-mail ou senha incorretos."});
  var expires=DateTime.UtcNow.AddHours(2);
  var jwt=new JwtSecurityToken("ScoobyShop","ScoobyShop",
   [new Claim(ClaimTypes.NameIdentifier,a.Id.ToString()),new Claim(ClaimTypes.Name,a.Name),new Claim(ClaimTypes.Role,a.Role),new Claim("version",a.TokenVersion.ToString())],
   expires:expires,signingCredentials:new SigningCredentials(new SymmetricSecurityKey(Encoding.UTF8.GetBytes(settings.Key)),SecurityAlgorithms.HmacSha256));
  return Ok(new{username=a.Name,role=a.Role,token=new JwtSecurityTokenHandler().WriteToken(jwt),expiresAt=expires});
 }
 [Authorize,HttpGet("me")]
 public async Task<IActionResult> Me() {
  var a=await db.Accounts.FindAsync(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!));
  return a==null?Unauthorized():Ok(new{username=a.Name,role=a.Role});
 }
 [HttpPost("forgot-password")]
 public async Task<IActionResult> Forgot(ForgotPasswordRequest r) {
  if(string.IsNullOrWhiteSpace(config["Mail:Host"])||string.IsNullOrWhiteSpace(config["Mail:From"])||string.IsNullOrWhiteSpace(config["PublicUrl"]))
   return StatusCode(503,new{message="A recuperação por e-mail ainda não foi configurada. Entre em contato com a equipe."});
  var a=await db.Accounts.SingleOrDefaultAsync(a=>a.Email==r.Email.Trim().ToLowerInvariant());
  if(a!=null){
   var token=Convert.ToHexString(System.Security.Cryptography.RandomNumberGenerator.GetBytes(32));
   a.ResetTokenHash=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(Encoding.UTF8.GetBytes(token)));
   a.ResetExpires=DateTime.UtcNow.AddMinutes(20);
   try{await db.SaveChangesAsync();}catch(DbUpdateConcurrencyException){return Conflict();}
   using var client=new System.Net.Mail.SmtpClient(config["Mail:Host"],config.GetValue<int?>("Mail:Port")??587){EnableSsl=true};
   client.Credentials=new System.Net.NetworkCredential(config["Mail:User"],config["Mail:Password"]);
   var url=config["PublicUrl"]!.TrimEnd('/')+"/recuperar#token="+token;
   using var message=new System.Net.Mail.MailMessage(config["Mail:From"]!,a.Email,"Redefinir senha — ScoobyShop","Para redefinir sua senha, abra o link em até 20 minutos: "+url+"\nSe não solicitou a alteração, ignore esta mensagem.");
   try{await client.SendMailAsync(message);}catch(System.Net.Mail.SmtpException){return StatusCode(503,new{message="O envio de e-mail está indisponível. Tente novamente mais tarde."});}
  }
  return Ok(new{message="Se o e-mail estiver cadastrado, você receberá as instruções."});
 }
 [HttpPost("reset-password")]
 public async Task<IActionResult> Reset(ResetPasswordRequest r) {
  var hash=Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(Encoding.UTF8.GetBytes(r.Token)));
  var a=await db.Accounts.SingleOrDefaultAsync(a=>a.ResetTokenHash==hash);
  if(a==null||a.ResetExpires<DateTime.UtcNow||a.ResetExpires==null)return BadRequest(new{message="Link inválido ou expirado. Solicite outro."});
  a.PasswordHash=hasher.HashPassword(a,r.Password);a.ResetTokenHash=null;a.ResetExpires=null;a.TokenVersion++;
  try{await db.SaveChangesAsync();}catch(DbUpdateConcurrencyException){return Conflict();}
  return Ok(new{message="Senha alterada. Entre novamente."});
 }
 [Authorize,HttpPut("password")]
 public async Task<IActionResult> ChangePassword(ChangePasswordRequest r) {
  var a=await db.Accounts.FindAsync(int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!));
  if(a==null||hasher.VerifyHashedPassword(a,a.PasswordHash,r.CurrentPassword)==PasswordVerificationResult.Failed)return BadRequest(new{message="Senha atual incorreta."});
  a.PasswordHash=hasher.HashPassword(a,r.Password);a.TokenVersion++;a.ResetTokenHash=null;a.ResetExpires=null;
  try{await db.SaveChangesAsync();}catch(DbUpdateConcurrencyException){return Conflict();}
  return Ok();
 }
}

