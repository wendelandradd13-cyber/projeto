
import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import {
  Router,
  RouterLink,
  ActivatedRoute
} from '@angular/router';

import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { RodapeComponent } from '../../componentes/rodape/rodape.component';
import { LoginComponent } from '../login/login.component';
import { CadastroComponent } from '../cadastro/cadastro.component';

import { AuthService } from '../../componentes/services/auth.service';
import {
  CarrinhoService,
  ItemCarrinho
} from '../../componentes/services/carrinho.service';

type Produto =
  | 'racao'
  | 'brinquedo'
  | 'coleira'
  | 'racaoGato'
  | 'shampoo'
  | 'escova';

@Component({
  selector: 'app-home',
  standalone: true,
  imports: [
    RouterLink,
    RodapeComponent,
    LoginComponent,
    CadastroComponent
  ],
  templateUrl: './home.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./home.component.css','./home-cart.css']
})
export class HomeComponent {

  authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private carrinhoService = inject(CarrinhoService);

  // QUANTIDADES DOS PRODUTOS
  quantidadeRacao: number = 1;
  quantidadeBrinquedo: number = 1;
  quantidadeColeira: number = 1;
  quantidadeRacaoGato: number = 1;
  quantidadeShampoo: number = 1;
  quantidadeEscova: number = 1;

  // CONTROLE DO CATÁLOGO
  categoriaSelecionada: string = 'Todos';
  termoPesquisa: string = '';

  // SELECIONAR CATEGORIA E IR PARA OS PRODUTOS
  filtrarCategoria(categoria: string): void {
    this.categoriaSelecionada = categoria;

    document.getElementById('destaques')?.scrollIntoView({
      behavior: 'smooth'
    });
  }

  // LIMPAR TODOS OS FILTROS
  limparFiltros(): void {
    this.categoriaSelecionada = 'Todos';
    this.termoPesquisa = '';
  }

  // VERIFICAR SE O PRODUTO DEVE APARECER
  mostrarProduto(categoria: string, nome: string): boolean {
    const correspondeCategoria =
      this.categoriaSelecionada === 'Todos' ||
      this.categoriaSelecionada === categoria;

    const pesquisa = this.termoPesquisa.toLowerCase().trim();

    const correspondePesquisa =
      nome.toLowerCase().includes(pesquisa) ||
      categoria.toLowerCase().includes(pesquisa);

    return correspondeCategoria && correspondePesquisa;
  }

  // VERIFICAR SE EXISTE ALGUM PRODUTO VISÍVEL
  temProdutosVisiveis(): boolean {
    return (
      this.mostrarProduto('Cachorros', 'Ração Premium para Cães') ||
      this.mostrarProduto('Brinquedos', 'Brinquedo Interativo') ||
      this.mostrarProduto('Cachorros', 'Coleira Confortável') ||
      this.mostrarProduto('Gatos', 'Ração Especial para Gatos') ||
      this.mostrarProduto('Higiene e cuidados', 'Shampoo para pets') ||
      this.mostrarProduto('Higiene e cuidados', 'Escova para pelos')
    );
  }

  // AUMENTAR QUANTIDADE
  aumentarQuantidade(produto: Produto): void {
    switch (produto) {
      case 'racao':
        this.quantidadeRacao++;
        break;

      case 'brinquedo':
        this.quantidadeBrinquedo++;
        break;

      case 'coleira':
        this.quantidadeColeira++;
        break;

      case 'racaoGato':
        this.quantidadeRacaoGato++;
        break;

      case 'shampoo':
        this.quantidadeShampoo++;
        break;

      case 'escova':
        this.quantidadeEscova++;
        break;
    }
  }

  // DIMINUIR QUANTIDADE
  diminuirQuantidade(produto: Produto): void {
    switch (produto) {
      case 'racao':
        if (this.quantidadeRacao > 1) {
          this.quantidadeRacao--;
        }
        break;

      case 'brinquedo':
        if (this.quantidadeBrinquedo > 1) {
          this.quantidadeBrinquedo--;
        }
        break;

      case 'coleira':
        if (this.quantidadeColeira > 1) {
          this.quantidadeColeira--;
        }
        break;

      case 'racaoGato':
        if (this.quantidadeRacaoGato > 1) {
          this.quantidadeRacaoGato--;
        }
        break;

      case 'shampoo':
        if (this.quantidadeShampoo > 1) {
          this.quantidadeShampoo--;
        }
        break;

      case 'escova':
        if (this.quantidadeEscova > 1) {
          this.quantidadeEscova--;
        }
        break;
    }
  }

  // CONTROLE DAS TELAS DE LOGIN E CADASTRO
  telaAtiva: 'nenhuma' | 'login' | 'cadastro' = 'nenhuma';

  constructor() {

    // RECEBER ATUALIZAÇÕES DO CARRINHO COMPARTILHADO
    this.carrinhoService.itens$
      .pipe(takeUntilDestroyed())
      .subscribe(itens => {
        this.carrinho = itens;
      });

    if (this.route.snapshot.data['abrirLogin']) {
      this.telaAtiva = 'login';
    }
  }

  ligarMaquinaDoMisterio(): void {
    this.telaAtiva = 'login';
  }

  entrar(): void {
    alert('Encontramos uma pista! Digite seu usuário e senha para acessar os arquivos do caso. 🔍📁');
    this.router.navigate(['/login']);
  }

  logout(): void {
    this.authService.logout();
    alert('Sessão encerrada com sucesso. Até a próxima investigação! 🚐💨');
    this.router.navigate(['']);
  }

  servico(): void {
    this.router.navigate(['/servicos']);
  }

  // CARRINHO COMPARTILHADO
  carrinho: ItemCarrinho[] = [];

  carrinhoAberto: boolean = false;
  confirmacaoCompraAberta = false;

  // ABRIR E FECHAR CARRINHO
  abrirFecharCarrinho(): void {
    this.carrinhoAberto = !this.carrinhoAberto;
  }

  // REMOVER PRODUTO DO CARRINHO
  removerDoCarrinho(indice: number): void {
    this.carrinhoService.removerProduto(indice);
  }

  // AUMENTAR QUANTIDADE NO CARRINHO
  aumentarItemCarrinho(indice: number): void {
    this.carrinhoService.aumentarQuantidade(indice);
  }

  // DIMINUIR QUANTIDADE NO CARRINHO
  diminuirItemCarrinho(indice: number): void {
    this.carrinhoService.diminuirQuantidade(indice);
  }

  // CALCULAR QUANTIDADE TOTAL
  get totalItens(): number {
    return this.carrinhoService.totalItens;
  }

  // CALCULAR VALOR TOTAL
  get valorTotal(): number {
    return this.carrinhoService.valorTotal;
  }

  finalizarCompra(): void {
    if (this.carrinho.length === 0) {
      alert('Seu carrinho está vazio!');
      return;
    }

    this.confirmacaoCompraAberta = true;
  }

  confirmarCompra(): void {
    this.confirmacaoCompraAberta = false;
    this.carrinhoAberto = false;
    this.router.navigate(['/sucesso-compra']);
  }

  // ADICIONAR PRODUTO AO CARRINHO
  adicionarAoCarrinho(
    nome: string,
    preco: number,
    quantidade: number
  ): void {

    this.carrinhoService.adicionarProduto(
      nome,
      preco,
      quantidade
    );

    // RESETAR A QUANTIDADE NO CATÁLOGO
    switch (nome) {
      case 'Ração Premium para Cães':
        this.quantidadeRacao = 1;
        break;

      case 'Brinquedo Interativo':
        this.quantidadeBrinquedo = 1;
        break;

      case 'Coleira Confortável':
        this.quantidadeColeira = 1;
        break;

      case 'Ração Especial para Gatos':
        this.quantidadeRacaoGato = 1;
        break;

      case 'Shampoo para pets':
        this.quantidadeShampoo = 1;
        break;

      case 'Escova para pelos':
        this.quantidadeEscova = 1;
        break;
    }

    this.carrinhoAberto = true;
  }

  // FORMATAR PREÇO EM REAL BRASILEIRO
  formatarPreco(valor: number): string {
    return valor.toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    });
  }
}
