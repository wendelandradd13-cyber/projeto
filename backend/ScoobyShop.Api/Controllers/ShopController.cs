using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.IO.Compression;
namespace ScoobyShop.Api.Controllers;
[ApiController,Authorize,Route("api")]
public class ShopController(ShopDb db,IHubContext<AttendanceHub> hub) : ControllerBase {
 int UserId=>int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
 bool Admin=>User.IsInRole("admin");
 IQueryable<Appointment> Visible()=>db.Appointments.Where(a=>Admin||a.Pet.OwnerId==UserId);
 IQueryable<Appointment> Detail()=>Visible().Include(a=>a.Pet).ThenInclude(p=>p.Owner).Include(a=>a.Service).Include(a=>a.History).Include(a=>a.Messages).Include(a=>a.Photos);
 async Task Changed(int id)=>await hub.Clients.Groups($"appointment-{id}","staff").SendAsync("Updated",id);
 [AllowAnonymous,HttpGet("servicos")] public Task<List<Service>> Services()=>db.Services.ToListAsync();
 [HttpGet("pets")] public Task<List<Pet>> Pets()=>db.Pets.Where(p=>Admin||p.OwnerId==UserId).Include(p=>p.Owner).ToListAsync();
 [HttpPost("pets")] public async Task<IActionResult> AddPet(PetRequest r) {
  if(string.IsNullOrWhiteSpace(r.Name)) return BadRequest();
  var pet=new Pet{Name=r.Name.Trim(),Notes=r.Notes,OwnerId=UserId}; db.Pets.Add(pet);await db.SaveChangesAsync();return Ok(pet);
 }
 [HttpPut("pets/{id:int}")] public async Task<IActionResult> EditPet(int id,PetRequest r) {
  var pet=await db.Pets.SingleOrDefaultAsync(p=>p.Id==id&&(Admin||p.OwnerId==UserId));
  if(pet==null)return NotFound();if(string.IsNullOrWhiteSpace(r.Name))return BadRequest();
  pet.Name=r.Name.Trim();pet.Notes=r.Notes;await db.SaveChangesAsync();return Ok(pet);
 }
 [HttpDelete("pets/{id:int}")] public async Task<IActionResult> DeletePet(int id) {
  var pet=await db.Pets.SingleOrDefaultAsync(p=>p.Id==id&&(Admin||p.OwnerId==UserId));
  if(pet==null)return NotFound();
  if(await db.Appointments.AnyAsync(a=>a.PetId==id))return Conflict(new{message="Pet possui histórico de atendimentos."});
  db.Pets.Remove(pet);await db.SaveChangesAsync();return NoContent();
 }
 [HttpGet("atendimentos")] public Task<List<Appointment>> Appointments()=>Detail().OrderByDescending(a=>a.ScheduledAt).ToListAsync();
 [HttpGet("atendimentos/{id:int}")] public async Task<IActionResult> Get(int id) {
  var a=await Detail().SingleOrDefaultAsync(a=>a.Id==id);return a==null?NotFound():Ok(a);
 }
 [HttpPost("atendimentos")] public async Task<IActionResult> Book(AppointmentRequest r) {
  var pet=await db.Pets.SingleOrDefaultAsync(p=>p.Id==r.PetId&&(Admin||p.OwnerId==UserId));
  var service=await db.Services.FindAsync(r.ServiceId);
  if(pet==null||service==null)return BadRequest(new{message="Pet ou serviço inválido."});
  var at=r.ScheduledAt.ToUniversalTime();
  if(at<DateTime.UtcNow.Date.AddDays(1)||at>=DateTime.UtcNow.Date.AddDays(15)||at.Minute!=0||at.Second!=0||at.Millisecond!=0||!new[]{12,14,16,18,20}.Contains(at.Hour))
   return BadRequest(new{message="Escolha um dos horários disponíveis nos próximos 14 dias."});
  var a=new Appointment{PetId=pet.Id,ServiceId=service.Id,ScheduledAt=at};
  a.History.Add(new TimelineEvent{Stage=0,Description="Agendamento confirmado",Author=User.Identity!.Name!});
  db.Appointments.Add(a);
  try{await db.SaveChangesAsync();}catch(DbUpdateException){return Conflict(new{message="Horário indisponível. Escolha outro."});}
  await Changed(a.Id);return Ok(new{id=a.Id});
 }
 [HttpGet("horarios")] public async Task<IActionResult> Slots() {
  var booked=await db.Appointments.Where(a=>!a.Cancelled).Select(a=>a.ScheduledAt).ToListAsync();
  var start=DateTime.UtcNow.Date.AddDays(1);
  var slots=Enumerable.Range(0,14).SelectMany(d=>new[]{12,14,16,18,20}.Select(h=>start.AddDays(d).AddHours(h))).Where(t=>!booked.Contains(t));
  return Ok(slots);
 }
 [Authorize(Roles="admin"),HttpPut("atendimentos/{id:int}/etapa")] public async Task<IActionResult> Stage(int id,StageRequest r) {
  var a=await Detail().SingleOrDefaultAsync(a=>a.Id==id); if(a==null)return NotFound();
  if(a.Cancelled||a.Version!=r.Version||r.Stage!=a.Stage+1)return Conflict(new{message="Atualize a tela. Só é permitido avançar uma etapa por vez em atendimento ativo."});
  a.Stage=r.Stage;a.Version++;a.Notes=r.Notes;a.UpdatedAt=DateTime.UtcNow;
  string[] names=["Agendado","Chegada","Avaliação","Banho","Secagem","Tosa","Finalização","Pronto para retirada"];
  a.History.Add(new TimelineEvent{Stage=r.Stage,Description=names[r.Stage],Author=User.Identity!.Name!});
  try{await db.SaveChangesAsync();}catch(DbUpdateConcurrencyException){return Conflict();}
  await Changed(id);return Ok();
 }
 [HttpPost("atendimentos/{id:int}/mensagens")] public async Task<IActionResult> Message(int id,TextRequest r) {
  var a=await Detail().SingleOrDefaultAsync(a=>a.Id==id);if(a==null)return NotFound();
  if(string.IsNullOrWhiteSpace(r.Text))return BadRequest();
  a.Messages.Add(new Message{Author=User.Identity!.Name!,Text=r.Text.Trim()});
  await db.SaveChangesAsync();await Changed(id);return Ok();
 }
 [Authorize(Roles="admin"),HttpPost("atendimentos/{id:int}/observacoes")] public async Task<IActionResult> Notes(int id,TextRequest r) {
  var a=await Detail().SingleOrDefaultAsync(a=>a.Id==id);if(a==null)return NotFound();
  if(a.Cancelled||a.Collected)return Conflict();
  a.Notes=r.Text;a.UpdatedAt=DateTime.UtcNow;a.Version++;
  a.History.Add(new TimelineEvent{Stage=a.Stage,Description=r.Text,Author=User.Identity!.Name!});
  try{await db.SaveChangesAsync();}catch(DbUpdateConcurrencyException){return Conflict();}
  await Changed(id);return Ok();
 }
 [HttpPost("atendimentos/{id:int}/retirada")] public async Task<IActionResult> Collect(int id) {
  var a=await Detail().SingleOrDefaultAsync(a=>a.Id==id);if(a==null)return NotFound();
  if(a.Cancelled||a.Stage!=7||a.Collected)return Conflict();
  a.Collected=true;a.Version++;a.UpdatedAt=DateTime.UtcNow;
  a.History.Add(new TimelineEvent{Stage=7,Description="Retirada confirmada",Author=User.Identity!.Name!});
  try{await db.SaveChangesAsync();}catch(DbUpdateConcurrencyException){return Conflict();}
  await Changed(id);return Ok();
 }
 [HttpPost("atendimentos/{id:int}/avaliacao")] public async Task<IActionResult> Rate(int id,RatingRequest r) {
  var a=await Detail().SingleOrDefaultAsync(a=>a.Id==id);if(a==null)return NotFound();
  if(Admin||!a.Collected||a.Rating!=null)return Conflict();
  a.Rating=r.Rating;a.Version++;
  try{await db.SaveChangesAsync();}catch(DbUpdateConcurrencyException){return Conflict();}
  await Changed(id);return Ok();
 }
 [HttpPost("atendimentos/{id:int}/cancelamento")] public async Task<IActionResult> Cancel(int id,VersionRequest r) {
  var a=await Detail().SingleOrDefaultAsync(a=>a.Id==id);if(a==null)return NotFound();
  if(a.Stage!=0||a.Cancelled||a.Version!=r.Version)return Conflict(new{message="Só é possível cancelar antes da chegada. Atualize o atendimento."});
  a.Cancelled=true;a.Version++;a.UpdatedAt=DateTime.UtcNow;
  a.History.Add(new TimelineEvent{Description="Agendamento cancelado",Author=User.Identity!.Name!});
  try{await db.SaveChangesAsync();}catch(DbUpdateConcurrencyException){return Conflict();}
  await Changed(id);return Ok();
 }
 [HttpPut("atendimentos/{id:int}/horario")] public async Task<IActionResult> Reschedule(int id,RescheduleRequest r) {
  var a=await Detail().SingleOrDefaultAsync(a=>a.Id==id);if(a==null)return NotFound();
  if(a.Stage!=0||a.Cancelled||a.Version!=r.Version)return Conflict();
  var at=r.ScheduledAt.ToUniversalTime();
  if(at<DateTime.UtcNow.Date.AddDays(1)||at>=DateTime.UtcNow.Date.AddDays(15)||at.Minute!=0||at.Second!=0||at.Millisecond!=0||!new[]{12,14,16,18,20}.Contains(at.Hour))return BadRequest();
  a.ScheduledAt=at;a.Version++;a.UpdatedAt=DateTime.UtcNow;
  a.History.Add(new TimelineEvent{Description="Horário reagendado",Author=User.Identity!.Name!});
  try{await db.SaveChangesAsync();}catch(DbUpdateException){return Conflict(new{message="Horário indisponível ou atendimento atualizado."});}
  await Changed(id);return Ok();
 }
 [Authorize(Roles="admin"),HttpPost("atendimentos/{id:int}/fotos"),RequestSizeLimit(6_000_000)]
 public async Task<IActionResult> Upload(int id,IFormFile file) {
  var a=await Visible().SingleOrDefaultAsync(a=>a.Id==id);if(a==null)return NotFound();
  if(file.Length<8||file.Length>5_000_000)return BadRequest(new{message="Imagem deve ter até 5 MB."});
  using var ms=new MemoryStream();await file.CopyToAsync(ms);var bytes=ms.ToArray();
  var png=bytes.Take(8).SequenceEqual(new byte[]{137,80,78,71,13,10,26,10});
  var jpg=bytes[0]==255&&bytes[1]==216&&bytes[2]==255;
  if(!png&&!jpg)return BadRequest(new{message="Use PNG ou JPEG."});
  var photo=new Photo{AppointmentId=id,Stage=a.Stage,Content=bytes,ContentType=png?"image/png":"image/jpeg",Caption=$"Etapa {a.Stage}"};
  db.Photos.Add(photo);await db.SaveChangesAsync();await Changed(id);return Ok(new{id=photo.Id});
 }
 [HttpGet("atendimentos/{id:int}/fotos/{photoId:int}")] public async Task<IActionResult> Photo(int id,int photoId) {
  if(!await Visible().AnyAsync(a=>a.Id==id))return NotFound();
  var photo=await db.Photos.SingleOrDefaultAsync(p=>p.Id==photoId&&p.AppointmentId==id);
  return photo==null?NotFound():File(photo.Content,photo.ContentType);
 }
 [HttpGet("atendimentos/{id:int}/album")] public async Task<IActionResult> Album(int id) {
  if(!await Visible().AnyAsync(a=>a.Id==id))return NotFound();
  var photos=await db.Photos.Where(p=>p.AppointmentId==id).ToListAsync();
  if(photos.Count==0)return NotFound(new{message="Nenhuma foto disponível."});
  using var ms=new MemoryStream();
  using(var zip=new ZipArchive(ms,ZipArchiveMode.Create,true))
   foreach(var p in photos){var entry=zip.CreateEntry($"etapa-{p.Stage}-{p.Id}."+(p.ContentType=="image/png"?"png":"jpg"));using var stream=entry.Open();await stream.WriteAsync(p.Content);}
  return File(ms.ToArray(),"application/zip",$"album-{id}.zip");
 }
}

