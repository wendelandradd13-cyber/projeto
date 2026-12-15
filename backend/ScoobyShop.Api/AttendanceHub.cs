using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.SignalR;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
namespace ScoobyShop.Api;
[Authorize]
public class AttendanceHub(ShopDb db) : Hub {
 public override async Task OnConnectedAsync() {
  if(Context.User!.IsInRole("admin"))await Groups.AddToGroupAsync(Context.ConnectionId,"staff");
  await base.OnConnectedAsync();
 }
 public async Task Watch(int id) {
  var userId=int.Parse(Context.User!.FindFirstValue(ClaimTypes.NameIdentifier)!);
  var admin=Context.User!.IsInRole("admin");
  if(!await db.Appointments.AnyAsync(a=>a.Id==id && (a.Pet.OwnerId==userId || admin)))
   throw new HubException("Atendimento indisponível.");
  await Groups.AddToGroupAsync(Context.ConnectionId,$"appointment-{id}");
 }
 public Task Leave(int id)=>Groups.RemoveFromGroupAsync(Context.ConnectionId,$"appointment-{id}");
}

