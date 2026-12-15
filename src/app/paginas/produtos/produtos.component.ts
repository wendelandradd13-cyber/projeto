
import { Component, inject, OnDestroy } from '@angular/core';
import { CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';

import {
  CarrinhoService,
  ItemCarrinho
} from '../../componentes/services/carrinho.service';

@Component({
  selector: 'app-produtos',
  standalone: true,
  imports: [CurrencyPipe, FormsModule],
  templateUrl: './produtos.component.html',
  styleUrl: './produtos.component.css'
})
export class ProdutosComponent implements OnDestroy {

  private carrinhoService = inject(CarrinhoService);
  private router = inject(Router);
  private carrinhoSubscription!: Subscription;

  // CONTROLE DO CARRINHO
  carrinho: ItemCarrinho[] = [];
  carrinhoAberto = false;

  // QUANTIDADE INDIVIDUAL DE CADA PRODUTO
  quantidades: { [nome: string]: number } = {};

  // LISTA DE PRODUTOS
  produtos = [
    {
      nome: 'Ração Premium para Cães',
      preco: 89.90,
      imagem: '/images/racao-cachorro.png',
      categoria: 'Cachorros'
    },
    {
      nome: 'Brinquedo Interativo',
      preco: 34.90,
      imagem: '/images/brinquedo-gato.png',
      categoria: 'Brinquedos'
    },
    {
      nome: 'Coleira Confortável',
      preco: 49.90,
      imagem: '/images/coleira-cachorro.png',
      categoria: 'Cachorros'
    },
    {
      nome: 'Ração Especial para Gatos',
      preco: 74.90,
      imagem: '/images/racao-gato.png',
      categoria: 'Gatos'
    },
    {
      nome: 'Shampoo para pets',
      preco: 29.90,
      imagem: '/images/shampoo-pets.png',
      categoria: 'Higiene e cuidados'
    },
    {
      nome: 'Escova para pelos',
      preco: 24.90,
      imagem: '/images/escova-pelos.png',
      categoria: 'Higiene e cuidados'
    },

    // MÁQUINA DO MISTÉRIO
    {
      nome: 'Cinto de Segurança, Pé na Estrada',
      preco: 28.90,
      imagem: '/cinto-seguranca.png',
      categoria: 'Passeio e transporte'
    },
    {
      nome: 'Capa Protetora Anti-Lama',
      preco: 89.90,
      imagem: '/capa-banco.png',
      categoria: 'Passeio e transporte'
    },
    {
      nome: 'Garrafa Portátil Sede de Aventura',
      preco: 34.90,
      imagem: '/garrafa-portatil.png',
      categoria: 'Passeio e transporte'
    },

    // SALSICHA & CIA
    {
      nome: 'Ração Salsicha Super Lanche (15kg)',
      preco: 189.90,
      imagem: '/racao-giga2.png',
      categoria: 'Alimentação'
    },
    {
      nome: 'Banquete de Patês do Salsicha',
      preco: 45.00,
      imagem: '/combo-sache2.png',
      categoria: 'Alimentação'
    },
    {
      nome: 'Super Tigela Giga Sanduíche',
      preco: 39.90,
      imagem: '/tigela-giga.jpg',
      categoria: 'Comedouros e acessórios'
    },

    // LINHA ANTIMONSTROS
    {
      nome: 'Shampoo Espanta Fantasma',
      preco: 32.90,
      imagem: '/shampoo-antimonstro.png',
      categoria: 'Higiene e cuidados'
    },
    {
      nome: 'Spray Detetor de Pistas',
      preco: 24.50,
      imagem: '/spray-monstro.png',
      categoria: 'Higiene e cuidados'
    },
    {
      nome: 'Coleira Lanterna Choque de Coragem',
      preco: 45.90,
      imagem: '/coleira-led.png',
      categoria: 'Acessórios e segurança'
    },

    // BAÚ DE DISFARCES
    {
      nome: 'Capa Fantasma do Lençol',
      preco: 19.99,
      imagem: '/capa-fantasma.png',
      categoria: 'Roupinhas e fantasias'
    },
    {
      nome: 'Lenço Investigador Fred',
      preco: 19.99,
      imagem: '/lenco.png',
      categoria: 'Roupinhas e fantasias'
    },
    {
      nome: 'Sobretudo, Mestre dos Disfarces',
      preco: 64.90,
      imagem: '/sobretudo.png',
      categoria: 'Roupinhas e fantasias'
    },

    // BISCOITOS SCOOBY
    {
      nome: 'Biscoito Scooby Tradicional',
      preco: 29.90,
      imagem: '/biscoito-lata.jpg',
      categoria: 'Petiscos'
    },
    {
      nome: 'Snack Biscoito da Coragem',
      preco: 18.50,
      imagem: '/biscoito-frango2.png',
      categoria: 'Petiscos'
    },
    {
      nome: 'Super Biscoito Scooby Giga',
      preco: 34.90,
      imagem: '/biscoito-giga.jpg',
      categoria: 'Petiscos'
    }
  ];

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
