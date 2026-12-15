using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
namespace ScoobyShop.Api.Controllers;
[ApiController,Route("api"),Authorize]
public class CommerceController(ShopDb db):ControllerBase {
 int UserId=>int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
 [AllowAnonymous,HttpGet("produtos")] public Task<List<Product>> Products()=>db.Products.OrderBy(p=>p.Id).ToListAsync();
 [Authorize(Roles="admin"),HttpPut("produtos/{id:int}")]
 public async Task<IActionResult> UpdateProduct(int id,ProductRequest r) {
  var p=await db.Products.FindAsync(id);if(p==null)return NotFound();
  if(p.Version!=r.Version)return Conflict(new{message="Produto alterado. Atualize a tela."});
  p.PriceCents=r.PriceCents;p.Stock=r.Stock;p.Version++;
  try{await db.SaveChangesAsync();}catch(DbUpdateConcurrencyException){return Conflict();}
  return Ok(p);
 }
 [HttpGet("pedidos")] public Task<List<Order>> Orders()=>db.Orders.Where(o=>User.IsInRole("admin")||o.OwnerId==UserId).Include(o=>o.Items).OrderByDescending(o=>o.CreatedAt).ToListAsync();
 [HttpPost("pedidos")] public async Task<IActionResult> Place(OrderRequest r) {
  var previous=await db.Orders.Include(o=>o.Items).SingleOrDefaultAsync(o=>o.OwnerId==UserId&&o.RequestId==r.RequestId);
  if(previous!=null)return Ok(previous);
  var order=new Order{OwnerId=UserId,RequestId=r.RequestId};
  foreach(var line in r.Items.GroupBy(i=>i.Name)){
   var qty=line.Sum(i=>i.Quantity);
   if(qty>99)return BadRequest(new{message="Limite de 99 unidades por produto."});
   var p=await db.Products.SingleOrDefaultAsync(p=>p.Name==line.Key);
   if(p==null||p.Stock<qty)return Conflict(new{message=$"Produto indisponível ou sem estoque: {line.Key}."});
   p.Stock-=qty;p.Version++;
   order.Items.Add(new OrderItem{ProductId=p.Id,Name=p.Name,Quantity=qty,PriceCents=p.PriceCents});
  }
  var total=order.Items.Sum(i=>(long)i.Quantity*i.PriceCents);
  if(total>int.MaxValue)return BadRequest();
  order.TotalCents=(int)total;db.Orders.Add(order);
  try{await db.SaveChangesAsync();}catch(DbUpdateException){return Conflict(new{message="Estoque ou pedido alterado. Atualize o carrinho antes de tentar novamente."});}
  return Ok(order);
 }
}
