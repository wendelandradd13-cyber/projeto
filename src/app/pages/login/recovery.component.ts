import { Component, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../componentes/services/auth.service';
@Component({selector:'app-recovery',imports:[FormsModule,RouterLink],changeDetection: ChangeDetectionStrategy.Eager,
template:`
 <main class="container py-5" style="max-width:560px"><a routerLink="/login">← Voltar ao login</a><h1 class="mt-4">Recuperar acesso</h1>
 @if(message){<p role="status">{{message}}</p>}@if(error){<p role="alert">{{error}}</p>}
 <form (ngSubmit)="submit()">@if(token){<label class="d-block">Nova senha<input class="form-control my-2" type="password" name="password" [(ngModel)]="password" minlength="10" maxlength="128" autocomplete="new-password" required></label><p>Use pelo menos 10 caracteres.</p>}
 @else{<label class="d-block">E-mail cadastrado<input class="form-control my-2" type="email" name="email" [(ngModel)]="email" required></label>}
 <button class="btn btn-success" [disabled]="busy">{{token?'Salvar nova senha':'Enviar instruções'}}</button></form></main>`})
export class RecoveryComponent {
 auth=inject(AuthService);email='';password='';message='';error='';busy=false;
 token=typeof location==='undefined'?'':new URLSearchParams(location.hash.slice(1)).get('token')||'';
 async submit(){if(this.busy)return;this.busy=true;this.error='';
  try{const result=await this.auth.request<{message:string}>(this.token?'/auth/reset-password':'/auth/forgot-password',{method:'POST',body:JSON.stringify(this.token?{token:this.token,password:this.password}:{email:this.email})});this.message=result.message;this.password='';}
  catch(e){this.error=(e as Error).message;}finally{this.busy=false;}
 }
}
