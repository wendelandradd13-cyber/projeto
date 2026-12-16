using System.ComponentModel.DataAnnotations;
namespace ScoobyShop.Api;
public class Product {
 public int Id {get;set;}
 [Required,MaxLength(120)] public string Name {get;set;}="";
 public string Category {get;set;}="";
 public string Image {get;set;}="";
 public int PriceCents {get;set;}
 public int Stock {get;set;}
 [ConcurrencyCheck] public int Version {get;set;}
}
public class Order {
 public int Id {get;set;} public int OwnerId {get;set;}
 public Account Owner {get;set;}=null!;
 public string RequestId {get;set;}="";
 public DateTime CreatedAt {get;set;}=DateTime.UtcNow;
 public string Status {get;set;}="Recebido — pagamento na retirada";
 public int TotalCents {get;set;}
 public List<OrderItem> Items {get;set;}=[];
}
public class OrderItem {
 public int Id {get;set;} public int OrderId {get;set;} public int ProductId {get;set;}
 public string Name {get;set;}="";public int Quantity {get;set;}public int PriceCents {get;set;}
}
public record OrderLine([Required,MaxLength(120)] string Name,[Range(1,99)] int Quantity);
public record OrderRequest([Required,MaxLength(80)] string RequestId,[Required,MinLength(1),MaxLength(50)] List<OrderLine> Items);
public record ProductRequest([Range(1,10000000)] int PriceCents,[Range(0,100000)] int Stock,int Version,[MaxLength(500)] string Image="");
public record ProductCreateRequest([Required,MaxLength(120)] string Name,[Required,MaxLength(120)] string Category,[MaxLength(500)] string Image,[Range(1,10000000)] int PriceCents,[Range(0,100000)] int Stock);
