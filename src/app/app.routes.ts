
import { Routes } from '@angular/router';
import { authGuard, staffGuard } from './componentes/guards/auth.guard';

export const routes: Routes = [
  { path:'recuperar',loadComponent:()=>import('./pages/login/recovery.component').then(c=>c.RecoveryComponent) },
  { path: 'servicos', loadComponent: () => import('./pages/services/services.component').then(c => c.ServicesComponent) },
  { path: 'funcionario', canActivate: [authGuard, staffGuard], loadComponent: () => import('./pages/area-tutor/area-tutor.component').then(c => c.AreaTutorComponent) },

  // PÁGINA INICIAL
  {
    path: '',
    loadComponent: () =>
      import('./pages/home/home.component')
        .then(c => c.HomeComponent)
  },

  // LOGIN
  {
    path: 'login',
    loadComponent: () =>
      import('./pages/home/home.component')
        .then(c => c.HomeComponent),
    data: { abrirLogin: true }
  },

  {
    path: 'biscoitos',
    loadComponent: () =>
      import('./pages/biscoitos/biscoitos.component')
        .then(c => c.BiscoitosComponent)
  },

  {
    path: 'salsicha-cia',
    loadComponent: () =>
      import('./pages/salsicha-cia/salsicha-cia.component')
        .then(c => c.SalsichaCiaComponent)
  },

  {
    path: 'linha-antimonstro',
    loadComponent: () =>
      import('./pages/linha-antimonstro/linha-antimonstro.component')
        .then(c => c.LinhaAntimonstroComponent)
  },

  {
    path: 'maquina-misterio',
    loadComponent: () =>
      import('./pages/maquina-misterio/maquina-misterio.component')
        .then(c => c.MaquinaMisterioComponent)
  },

  {
    path: 'bau-disfarce',
    loadComponent: () =>
      import('./pages/bau-disfarce/bau-disfarce.component')
        .then(c => c.BauDisfarceComponent)
  },

  {
    path: 'area-tutor',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/area-tutor/area-tutor.component')
        .then(c => c.AreaTutorComponent)
  },

  {
    path: 'sucesso-compra',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./pages/sucesso-compra/sucesso-compra.component')
        .then(c => c.SucessoCompraComponent)
  },

  {
   path: 'produtos',
   loadComponent: () =>
      import('./paginas/produtos/produtos.component')
        .then(c => c.ProdutosComponent)
  },

  // ROTAS NÃO ENCONTRADAS
  {
    path: '**',
    redirectTo: ''
  }

];
