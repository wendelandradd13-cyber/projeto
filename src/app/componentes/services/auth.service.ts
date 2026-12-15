import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
export interface User { username:string; token:string; role:'admin'|'user'; expiresAt:string; }
@Injectable({providedIn:'root'})
export class AuthService {
 private subject=new BehaviorSubject<User|null>(null);
 currentUser$=this.subject.asObservable();
 constructor() {
  if(typeof sessionStorage!=='undefined') {
   try { const u=JSON.parse(sessionStorage.getItem('shop_session')||'null');if(u?.token&&Date.parse(u.expiresAt)>Date.now())this.subject.next(u); }
   catch { sessionStorage.removeItem('shop_session'); }
  }
 }
 get token(){return this.isAuthenticated?this.subject.value!.token:'';}
 get isAuthenticated(){return !!this.subject.value&&Date.parse(this.subject.value.expiresAt)>Date.now();}
 get isAdmin(){return this.isAuthenticated&&this.subject.value?.role==='admin';}
 async login(email:string,password:string):Promise<boolean> {
  const user=await this.request<User>('/auth/login',{method:'POST',body:JSON.stringify({email:email.trim(),password})});
  this.subject.next(user);if(typeof sessionStorage!=='undefined')sessionStorage.setItem('shop_session',JSON.stringify(user));return true;
 }
 logout(){this.subject.next(null);if(typeof sessionStorage!=='undefined')sessionStorage.removeItem('shop_session');}
 async request<T>(path:string,init:RequestInit={}):Promise<T> {
  const headers=new Headers(init.headers);
  if(!(init.body instanceof FormData))headers.set('Content-Type','application/json');
  if(this.token)headers.set('Authorization','Bearer '+this.token);
  let response:Response;
  try{response=await fetch('/api'+path,{...init,headers});}
  catch{throw new Error('Não foi possível conectar ao servidor. Tente novamente.');}
  if(!response.ok){
   const data=await response.json().catch(()=>({}));
   if(response.status===401&&!path.endsWith('/login'))this.logout();
   throw new Error(data.message||Object.values(data.errors||{}).flat().join(' ')||(response.status===429?'Muitas tentativas. Aguarde um minuto.':response.status===401?'Sua sessão expirou. Entre novamente.':'Não foi possível concluir. Atualize a tela e tente novamente.'));
  }
  if(response.status===204||response.headers.get('content-length')==='0')return undefined as T;
  return response.json().catch(()=>undefined);
 }
 async download(path:string,name:string) {
  const response=await fetch('/api'+path,{headers:{Authorization:'Bearer '+this.token}});
  if(!response.ok)throw new Error('Não foi possível baixar o arquivo.');
  const url=URL.createObjectURL(await response.blob());const a=document.createElement('a');a.href=url;a.download=name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }
}
