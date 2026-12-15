
import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  CarrinhoService,
  Produto
} from '../../componentes/services/carrinho.service';

@Component({
  selector: 'app-sucesso-compra',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './sucesso-compra.component.html',
  styleUrl: './sucesso-compra.component.css'
})
export class SucessoCompraComponent implements OnInit {
  private carrinhoService = inject(CarrinhoService);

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

  confirmarCompra(): void {
    if (this.produtosComprados.length === 0) {
      alert('Seu carrinho está vazio!');
      return;
    }

    this.compraFinalizada = true;
    alert('Pedido enviado para a Máquina do Mistério! 🚐💨');
  }

  aoVoltar(): void {
    if (this.compraFinalizada) {
      this.carrinhoService.limparCarrinho();
    }
  }
}
