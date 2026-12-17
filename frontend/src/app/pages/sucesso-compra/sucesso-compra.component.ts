
import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';

import { RouterLink } from '@angular/router';
import { AuthService } from '../../componentes/services/auth.service';
import {
  CarrinhoService,
  Produto
} from '../../componentes/services/carrinho.service';

@Component({
  selector: 'app-sucesso-compra',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './sucesso-compra.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './sucesso-compra.component.css'
})
export class SucessoCompraComponent implements OnInit {
  private carrinhoService = inject(CarrinhoService);
  private auth=inject(AuthService);
  erro='';enviando=false;pedidoId=0;
  private requestId=typeof crypto!=='undefined'?crypto.randomUUID():'';

  produtosComprados: Produto[] = [];
  totalDaCompra = 0;
  compraFinalizada = false;

  ngOnInit(): void {
    this.carregarCarrinho();
  }

  carregarCarrinho(): void {
    this.produtosComprados = this.carrinhoService.getItens();
    this.atualizarTotal();
  }

  atualizarTotal(): void {
    this.totalDaCompra = this.produtosComprados.reduce(
      (acc, item) => acc + item.preco * (item.quantidade ?? 1),
      0
    );
  }

  removerItem(id: number | undefined): void {
    if (id === undefined) {
      return;
    }

    this.carrinhoService.removerPorId(id);
    this.carregarCarrinho();
  }

  async confirmarCompra(): Promise<void> {
    if(this.enviando||this.compraFinalizada)return;
    if (this.produtosComprados.length === 0) {
      alert('Seu carrinho está vazio!');
      return;
    }

    this.erro='';this.enviando=true;
    try{
      const order=await this.auth.request<{id:number;totalCents:number}>('/pedidos',{method:'POST',body:JSON.stringify({requestId:this.requestId,items:this.produtosComprados.map(p=>({name:p.nome,quantity:p.quantidade||1}))})});
      this.pedidoId=order.id;this.totalDaCompra=order.totalCents/100;
      const payment=await this.auth.request<{initPoint:string}>('/pagamentos/mercadopago',{method:'POST',body:JSON.stringify({orderId:order.id})});
      window.location.href=payment.initPoint;
    }catch(e){this.erro=(e as Error).message;}finally{this.enviando=false;}
  }

  aoVoltar(): void {
    if (this.compraFinalizada) {
      this.carrinhoService.limparCarrinho();
    }
  }
}
