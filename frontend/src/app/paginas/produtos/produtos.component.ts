
import { Component, inject, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Router } from '@angular/router';
import { AuthService } from '../../componentes/services/auth.service';
import { Subscription } from 'rxjs';

import {
  CarrinhoService,
  ItemCarrinho
} from '../../componentes/services/carrinho.service';

@Component({
  selector: 'app-produtos',
  standalone: true,
  imports: [CurrencyPipe, FormsModule, RouterLink],
  templateUrl: './produtos.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: './produtos.component.css'
})
export class ProdutosComponent implements OnDestroy {

  private carrinhoService = inject(CarrinhoService);
  private router = inject(Router);
  private auth=inject(AuthService);
  erro='';
  async carregarProdutos(){try{const products=await this.auth.request<{id:number;name:string;priceCents:number;image:string;category:string;stock:number}[]>('/produtos');this.produtos=products.map(p=>({nome:p.name,preco:p.priceCents/100,imagem:p.image,categoria:p.category}));this.erro='';}catch(e){this.erro=(e as Error).message;}}
  private carrinhoSubscription!: Subscription;

  // CONTROLE DO CARRINHO
  carrinho: ItemCarrinho[] = [];
  carrinhoAberto = false;

  // QUANTIDADE INDIVIDUAL DE CADA PRODUTO
  quantidades: { [nome: string]: number } = {};

  // LISTA DE PRODUTOS
  produtos:{nome:string;preco:number;imagem:string;categoria:string}[]=[];

  // FILTROS
  termoPesquisa = '';
  categoriaSelecionada = 'Todos';

  categorias: string[] = [
    'Todos',
    'Cachorros',
    'Brinquedos',
    'Gatos',
    'Higiene e cuidados',
    'Passeio e transporte',
    'Alimentação',
    'Comedouros e acessórios',
    'Acessórios e segurança',
    'Roupinhas e fantasias',
    'Petiscos'
  ];

  constructor() {
    if(typeof window!=='undefined')void this.carregarProdutos();
    // ESCUTA AS ALTERAÇÕES DO CARRINHO
    this.carrinhoSubscription = this.carrinhoService.itens$.subscribe(
      itens => {
        this.carrinho = itens;
      }
    );
  }

  ngOnDestroy(): void {
    this.carrinhoSubscription.unsubscribe();
  }

  // PRODUTOS FILTRADOS
  get produtosFiltrados() {
    return this.produtos.filter(produto => {
      const correspondeCategoria =
        this.categoriaSelecionada === 'Todos' ||
        produto.categoria === this.categoriaSelecionada;

      const correspondePesquisa =
        produto.nome.toLowerCase().includes(
          this.termoPesquisa.toLowerCase().trim()
        );

      return correspondeCategoria && correspondePesquisa;
    });
  }

  // QUANTIDADE SELECIONADA
  obterQuantidade(nome: string): number {
    const quantidade = Math.floor(this.quantidades[nome] || 1);
    return Math.max(1, quantidade);
  }

  // AUMENTAR QUANTIDADE DO CARD DO PRODUTO
  aumentarQuantidadeProduto(nome: string): void {
    this.quantidades[nome] = this.obterQuantidade(nome) + 1;
  }

  // DIMINUIR QUANTIDADE DO CARD DO PRODUTO
  diminuirQuantidadeProduto(nome: string): void {
    const quantidade = this.obterQuantidade(nome);

    if (quantidade > 1) {
      this.quantidades[nome] = quantidade - 1;
    }
  }

  // ADICIONAR PRODUTO AO CARRINHO
  adicionarAoCarrinho(nome: string, preco: number): void {
    const quantidade = this.obterQuantidade(nome);

    this.carrinhoService.adicionarProduto(
      nome,
      preco,
      quantidade
    );

    this.quantidades[nome] = 1;

    alert(`${quantidade} unidade(s) de ${nome} adicionada(s)! 🐾`);
  }

  // ABRIR OU FECHAR CARRINHO
  alternarCarrinho(): void {
    this.carrinhoAberto = !this.carrinhoAberto;
  }

  // AUMENTAR QUANTIDADE DENTRO DO CARRINHO
  aumentarQuantidade(indice: number): void {
    this.carrinhoService.aumentarQuantidade(indice);
  }

  // DIMINUIR QUANTIDADE DENTRO DO CARRINHO
  diminuirQuantidade(indice: number): void {
    this.carrinhoService.diminuirQuantidade(indice);
  }

  // REMOVER PRODUTO
  removerProduto(indice: number): void {
    this.carrinhoService.removerProduto(indice);
  }

  // TOTAL DE UNIDADES
  get totalItens(): number {
    return this.carrinho.reduce(
      (total, item) => total + item.quantidade,
      0
    );
  }

  // VALOR TOTAL
  get valorTotal(): number {
    return this.carrinho.reduce(
      (total, item) => total + item.preco * item.quantidade,
      0
    );
  }

  // FINALIZAR COMPRA
  finalizarCompra(): void {
    if (this.carrinho.length === 0) {
      alert('Seu carrinho está vazio!');
      return;
    }

    this.router.navigate(['/sucesso-compra']);
  }

  // LIMPAR FILTROS
  limparFiltros(): void {
    this.termoPesquisa = '';
    this.categoriaSelecionada = 'Todos';
  }
}
