import { Component, inject, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../componentes/services/auth.service';
@Component({selector:'app-services', standalone:true, imports:[CommonModule,RouterLink], changeDetection: ChangeDetectionStrategy.Eager,
 styles:[`.services-nav{display:flex;align-items:center;gap:12px;margin-bottom:32px;padding:10px 14px;width:fit-content;background:#fff;border:1px solid #e4e0d5;border-radius:999px;box-shadow:0 5px 16px rgba(36,87,71,.08)}.services-nav a{padding:9px 16px;color:#245747;border-radius:999px;font-weight:700;text-decoration:none;transition:all .2s ease}.services-nav a:hover{color:#fff;background:#245747;transform:translateY(-1px)}`], template: `
 <main class="container py-5">
 <nav class="services-nav" aria-label="Navegação principal"><a routerLink="/">Início</a><a routerLink="/produtos">Produtos</a><a routerLink="/servicos">Serviços</a></nav>
 <h1 class="mt-4">Cuidado com o seu pet, de perto</h1>
 <p>Agende o atendimento e acompanhe cada etapa, com fotos e mensagens da equipe.</p>
 @if(error){<p role="alert">{{error}}</p><button (click)="load()">Tentar novamente</button>}
 @if(loading){<p role="status">Carregando serviços…</p>}
 <div class="row g-3 my-3">@for(s of services;track s.id){<article class="col-md-6"><div class="border rounded p-4 h-100">
 <h2>{{s.name}}</h2><p>{{s.durationMinutes}} minutos • {{s.priceCents/100 | currency:'BRL'}}</p>
 <a class="btn btn-success" [routerLink]="auth.isAuthenticated ? (auth.isAdmin?'/funcionario':'/area-tutor') : '/login'" [queryParams]="{returnUrl:'/area-tutor'}">{{auth.isAdmin?'Abrir painel':'Agendar atendimento'}}</a>
 </div></article>}</div>
 <p>As atualizações são registradas pela equipe durante o serviço. As fotos ficam disponíveis apenas para o tutor e a equipe.</p>
 </main>`})
export class ServicesComponent implements OnInit {
 auth=inject(AuthService);services:{id:number;name:string;durationMinutes:number;priceCents:number}[]=[];error='';loading=false;
 ngOnInit(){void this.load();}
 async load(){this.error='';this.loading=true;try{this.services=await this.auth.request('/servicos');}catch(e){this.error=(e as Error).message;}finally{this.loading=false;}}
}
