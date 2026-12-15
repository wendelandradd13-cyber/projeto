
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

// Formato usado pelas páginas antigas
export interface Produto {
  id?: number;
  nome: string;
  preco: number;
  quantidade?: number;
}

// Formato padronizado dentro do carrinho
export interface ItemCarrinho {
  id: number;
  nome: string;
  preco: number;
  quantidade: number;
}

@Injectable({
  providedIn: 'root'
})
export class CarrinhoService {

  private itensSubject = new BehaviorSubject<ItemCarrinho[]>([]);

  // Permite que os componentes acompanhem as alterações
  itens$ = this.itensSubject.asObservable();

  // Retorna os itens atuais
  getItens(): ItemCarrinho[] {
    return this.itensSubject.value.map(item => ({ ...item }));
  }

  // Adiciona produto pela Home ou pelo catálogo
  adicionarProduto(
    nome: string,
    preco: number,
    quantidade: number = 1
  ): void {
    const itens = this.getItens();

    const existente = itens.find(item => item.nome === nome);

    if (existente) {
      existente.quantidade += quantidade;
    } else {
      itens.push({
        id: Date.now(),
        nome,
        preco,
        quantidade
      });
    }

    this.itensSubject.next(itens);
  }

  // Compatibilidade com as páginas antigas
  adicionarAoCarrinho(produto: Produto): void {
    const itens = this.getItens();

    const quantidade = produto.quantidade ?? 1;

    const existente = itens.find(
      item => item.id === produto.id && produto.id !== undefined
    );

    if (existente) {
      existente.quantidade += quantidade;
    } else {
      itens.push({
        id: produto.id ?? Date.now(),
        nome: produto.nome,
        preco: produto.preco,
        quantidade
      });
    }

    this.itensSubject.next(itens);
  }

  // Remove pelo índice
  removerProduto(indice: number): void {
    const itens = this.getItens();

    if (indice >= 0 && indice < itens.length) {
      itens.splice(indice, 1);
      this.itensSubject.next(itens);
    }
  }

  // Remove pelo ID
  removerPorId(id: number): void {
    const itens = this.getItens().filter(item => item.id !== id);
    this.itensSubject.next(itens);
  }

  // Aumenta a quantidade
  aumentarQuantidade(indice: number): void {
    const itens = this.getItens();

    if (itens[indice]) {
      itens[indice].quantidade++;
      this.itensSubject.next(itens);
    }
  }

  // Diminui a quantidade
  diminuirQuantidade(indice: number): void {
    const itens = this.getItens();

    if (itens[indice] && itens[indice].quantidade > 1) {
      itens[indice].quantidade--;
      this.itensSubject.next(itens);
    }
  }

  // Limpa o carrinho
  limparCarrinho(): void {
    this.itensSubject.next([]);
  }

  // Total de unidades
  get totalItens(): number {
    return this.getItens().reduce(
      (total, item) => total + item.quantidade,
      0
    );
  }

  // Valor total da compra
  get valorTotal(): number {
    return this.getItens().reduce(
      (total, item) => total + item.preco * item.quantidade,
      0
    );
  }
}
