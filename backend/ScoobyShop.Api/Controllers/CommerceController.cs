using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using System.Security.Claims;
using System.Net.Http.Headers;
using System.Net.Http.Json;
namespace ScoobyShop.Api.Controllers;
[ApiController,Route("api"),Authorize]
public class CommerceController(ShopDb db):ControllerBase {
 int UserId=>int.Parse(User.FindFirstValue(ClaimTypes.NameIdentifier)!);
 [AllowAnonymous,HttpGet("produtos")] public Task<List<Product>> Products()=>db.Products.OrderBy(p=>p.Id).ToListAsync();
 [Authorize(Roles="admin"),HttpPost("produtos")]
 public async Task<IActionResult> CreateProduct(ProductCreateRequest r) {
  var p=new Product{Name=r.Name.Trim(),Category=r.Category.Trim(),Image=r.Image.Trim(),PriceCents=r.PriceCents,Stock=r.Stock};
  db.Products.Add(p);
  try{await db.SaveChangesAsync();}catch(DbUpdateException){return Conflict(new{message="Já existe um produto com esse nome."});}
  return Ok(p);
 }
 [Authorize(Roles="admin"),HttpPut("produtos/{id:int}")]
 public async Task<IActionResult> UpdateProduct(int id,ProductRequest r) {
  var p=await db.Products.FindAsync(id);if(p==null)return NotFound();
  if(p.Version!=r.Version)return Conflict(new{message="Produto alterado. Atualize a tela."});
  p.PriceCents=r.PriceCents;p.Stock=r.Stock;p.Image=r.Image.Trim();p.Version++;
  try{await db.SaveChangesAsync();}catch(DbUpdateConcurrencyException){return Conflict();}
  return Ok(p);
 }
 [Authorize(Roles="admin"),HttpDelete("produtos/{id:int}")]
 public async Task<IActionResult> DeleteProduct(int id) { var p=await db.Products.FindAsync(id); if(p==null)return NotFound(); if(await db.Orders.AnyAsync(o=>o.Items.Any(i=>i.ProductId==id)))return Conflict(new{message="Não é possível excluir um produto que já foi vendido."}); db.Products.Remove(p); await db.SaveChangesAsync(); return NoContent(); }
 [HttpGet("pedidos")] public Task<List<Order>> Orders()=>db.Orders.Where(o=>User.IsInRole("admin")||o.OwnerId==UserId).Include(o=>o.Items).OrderByDescending(o=>o.CreatedAt).ToListAsync();
 [HttpPost("pedidos/{id:int}/cancelamento")]
 public async Task<IActionResult> CancelOrder(int id) { var o=await db.Orders.Include(x=>x.Items).SingleOrDefaultAsync(x=>x.Id==id&&(User.IsInRole("admin")||x.OwnerId==UserId)); if(o==null)return NotFound(); if(o.Status.StartsWith("Cancelado"))return BadRequest(new{message="Este pedido já foi cancelado."}); o.Status="Cancelado pelo cliente"; foreach(var i in o.Items){var p=await db.Products.FindAsync(i.ProductId);if(p!=null){p.Stock+=i.Quantity;p.Version++;}} await db.SaveChangesAsync(); return Ok(o); }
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
 [HttpPost("pagamentos/mercadopago")]
 public async Task<IActionResult> CreateMercadoPagoPayment(PaymentRequest request, IHttpClientFactory clients, IConfiguration config) {
  var order=await db.Orders.Include(o=>o.Items).SingleOrDefaultAsync(o=>o.Id==request.OrderId&&o.OwnerId==UserId); if(order==null)return NotFound();
  var token=config["MercadoPago:AccessToken"]; if(string.IsNullOrWhiteSpace(token))return Problem("Mercado Pago não está configurado.",statusCode:503);
  var client=clients.CreateClient("MercadoPago"); client.DefaultRequestHeaders.Authorization=new AuthenticationHeaderValue("Bearer",token);
  var payload=new {items=order.Items.Select(i=>new{id=i.ProductId.ToString(),title=i.Name,quantity=i.Quantity,currency_id="BRL",unit_price=i.PriceCents/100m}),external_reference=order.Id.ToString()};
  var response=await client.PostAsJsonAsync("checkout/preferences",payload); if(!response.IsSuccessStatusCode){var detail=await response.Content.ReadAsStringAsync();return StatusCode((int)response.StatusCode,new{message="Mercado Pago recusou a preferência.",detail});}
  var json=await response.Content.ReadFromJsonAsync<System.Text.Json.JsonElement>(); return Ok(new{preferenceId=json.GetProperty("id").GetString(),initPoint=json.GetProperty("init_point").GetString()});
 }
}
