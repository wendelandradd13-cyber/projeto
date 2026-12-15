import { Component, inject, OnInit, OnDestroy, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HubConnection, HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr';
import { AuthService } from '../../componentes/services/auth.service';

interface Pet { id:number;name:string;notes:string;owner?:{name:string}; }
interface Service {id:number;name:string;priceCents:number;durationMinutes:number;}
interface Appointment {
 id:number;pet:Pet;service:Service;scheduledAt:string;stage:number;version:number;
 collected:boolean;cancelled:boolean;rating:number|null;notes:string;updatedAt:string;
 history:{id:number;description:string;author:string;at:string}[];
 messages:{id:number;author:string;text:string;at:string}[];
 photos:{id:number;stage:number;caption:string;at:string}[];
}
@Component({selector:'app-area-tutor',standalone:true,imports:[CommonModule,FormsModule,RouterLink],
 templateUrl:'./area-tutor.component.html',changeDetection: ChangeDetectionStrategy.Eager,
styleUrl:'./area-tutor.component.css'})
export class AreaTutorComponent implements OnInit,OnDestroy {
 auth=inject(AuthService);private router=inject(Router);
 pets:Pet[]=[];services:Service[]=[];appointments:Appointment[]=[];slots:string[]=[];
 selected:Appointment|null=null;petId=0;serviceId=0;slot='';petName='';petNotes='';editingPet=0;
 message='';note='';rating=5;filter='active';search='';
 error='';notice='';busy=false;loading=true;connection='Conectando…';
 photoUrls:Record<number,string>={};private hub?:HubConnection;private timer?:ReturnType<typeof setInterval>;
 rescheduleSlot='';
 currentPassword='';newPassword='';
 orders:{id:number;status:string;createdAt:string;totalCents:number;items:{id:number;name:string;quantity:number}[]}[]=[];
 products:{id:number;name:string;stock:number;priceCents:number;version:number}[]=[];
 private destroyed=false;private selectionVersion=0;
 stages=['Agendado','Chegada','Avaliação','Banho','Secagem','Tosa','Finalização','Pronto para retirada'];
 get staff(){return this.auth.isAdmin;}
 get visibleAppointments(){return this.appointments.filter(a=>(this.filter==='all'||(this.filter==='done'?(a.collected||a.cancelled):!a.collected&&!a.cancelled))&&
 (a.pet.name+' '+(a.pet.owner?.name||'')+' '+a.service.name).toLowerCase().includes(this.search.toLowerCase()));}
 async ngOnInit(){
  await this.refresh();
  if(this.destroyed)return;
  this.hub=new HubConnectionBuilder().withUrl('/hubs/atendimentos',{accessTokenFactory:()=>this.auth.token}).withAutomaticReconnect().build();
  this.hub.on('Updated',()=>{void this.refresh();});
  this.hub.onreconnecting(()=>{this.connection='Reconectando — atualizações a cada 30 segundos';});
  this.hub.onreconnected(async()=>{this.connection='Ao vivo';if(this.selected)await this.watch(this.selected.id);await this.refresh();});
  this.hub.onclose(()=>{this.connection='Sem conexão ao vivo — atualizações a cada 30 segundos';});
  try{await this.hub.start();this.connection='Ao vivo';if(this.selected)await this.watch(this.selected.id);}
  catch{this.connection='Atualizações a cada 30 segundos';}
  if(this.destroyed){void this.hub.stop();return;}
  this.timer=setInterval(()=>{void this.refresh();if(this.hub?.state===HubConnectionState.Disconnected)void this.reconnect();},30000);
 }
 private async reconnect(){try{await this.hub?.start();this.connection='Ao vivo';if(this.selected)await this.watch(this.selected.id);}catch{/* O próximo ciclo tenta novamente. */}}
 private async watch(id:number){if(this.hub?.state===HubConnectionState.Connected)await this.hub.invoke('Watch',id);}
 async refresh(){
  try{
   const [pets,services,appointments,slots,orders]=await Promise.all([
    this.auth.request<Pet[]>('/pets'),this.auth.request<Service[]>('/servicos'),
    this.auth.request<Appointment[]>('/atendimentos'),this.auth.request<string[]>('/horarios'),this.auth.request<typeof this.orders>('/pedidos')]);
   if(this.destroyed)return;
   this.pets=pets;this.services=services;this.appointments=appointments;this.slots=slots;this.orders=orders;
   if(this.staff&&!this.products.length)this.products=await this.auth.request('/produtos');
   if(!this.petId)this.petId=pets[0]?.id||0;if(!this.serviceId)this.serviceId=services[0]?.id||0;
   if(this.selected){const updated=appointments.find(a=>a.id===this.selected!.id);if(updated){if(this.selected.stage<7&&updated.stage===7)this.notice=updated.pet.name+' está pronto para retirada!';this.selected=updated;await this.loadPhotos(updated);}}
  }catch(e){this.error=(e as Error).message;if(!this.auth.isAuthenticated)void this.router.navigate(['/login']);}
  finally{this.loading=false;}
 }
 async select(a:Appointment){
  const old=this.selected?.id;this.selected=a;this.note='';this.notice='';this.selectionVersion++;
  this.releasePhotos();
  try{if(old&&this.hub?.state===HubConnectionState.Connected)await this.hub.invoke('Leave',old);await this.watch(a.id);await this.loadPhotos(a);}
  catch(e){this.error='Não foi possível abrir as atualizações. Tente atualizar.';}
 }
 private async loadPhotos(a:Appointment){
  const generation=this.selectionVersion;
  for(const photo of a.photos){
   if(this.photoUrls[photo.id])continue;
   const response=await fetch('/api/atendimentos/'+a.id+'/fotos/'+photo.id,{headers:{Authorization:'Bearer '+this.auth.token}});
   if(!response.ok)continue;
   const blob=await response.blob();
   if(this.destroyed||generation!==this.selectionVersion||this.selected?.id!==a.id)return;
   if(!this.photoUrls[photo.id])this.photoUrls[photo.id]=URL.createObjectURL(blob);
  }
 }
 async act(action:()=>Promise<unknown>,success:string){
  if(this.busy)return;this.busy=true;this.error='';this.notice='';
  try{await action();this.notice=success;await this.refresh();}catch(e){this.error=(e as Error).message;}
  finally{this.busy=false;}
 }
 savePet(){
  if(!this.petName.trim())return;
  void this.act(async()=>{await this.auth.request('/pets'+(this.editingPet?'/'+this.editingPet:''),{method:this.editingPet?'PUT':'POST',body:JSON.stringify({name:this.petName,notes:this.petNotes})});this.cancelPet();},'Pet salvo.');
 }
 editPet(p:Pet){this.editingPet=p.id;this.petName=p.name;this.petNotes=p.notes;}
 cancelPet(){this.editingPet=0;this.petName='';this.petNotes='';}
 deletePet(p:Pet){if(window.confirm('Excluir '+p.name+'? Pets com histórico serão preservados.'))void this.act(()=>this.auth.request('/pets/'+p.id,{method:'DELETE'}),'Pet excluído.');}
 book(){
  if(!this.slot||!this.petId||!this.serviceId)return;
  void this.act(async()=>{const r=await this.auth.request<{id:number}>('/atendimentos',{method:'POST',body:JSON.stringify({petId:this.petId,serviceId:this.serviceId,scheduledAt:this.slot})});this.slot='';await this.refresh();const a=this.appointments.find(x=>x.id===r.id);if(a)await this.select(a);},'Agendamento confirmado.');
 }
 advance(){const a=this.selected;if(!a)return;void this.act(()=>this.auth.request('/atendimentos/'+a.id+'/etapa',{method:'PUT',body:JSON.stringify({stage:a.stage+1,version:a.version,notes:this.note})}),'Etapa atualizada.');}
 saveNote(){const a=this.selected;if(!a||!this.note.trim())return;void this.act(async()=>{await this.auth.request('/atendimentos/'+a.id+'/observacoes',{method:'POST',body:JSON.stringify({text:this.note})});this.note='';},'Observação registrada.');}
 sendMessage(){const a=this.selected;if(!a||!this.message.trim())return;void this.act(async()=>{await this.auth.request('/atendimentos/'+a.id+'/mensagens',{method:'POST',body:JSON.stringify({text:this.message})});this.message='';},'Mensagem enviada.');}
 upload(event:Event){const input=event.target as HTMLInputElement;const file=input.files?.[0];const a=this.selected;if(!file||!a)return;
  if(file.size>5000000){this.error='Escolha uma imagem de até 5 MB.';input.value='';return;}
  const body=new FormData();body.append('file',file);
  void this.act(async()=>{await this.auth.request('/atendimentos/'+a.id+'/fotos',{method:'POST',body});input.value='';},'Foto adicionada ao álbum.');
 }
 album(){if(this.selected)void this.act(()=>this.auth.download('/atendimentos/'+this.selected!.id+'/album','album-'+this.selected!.pet.name+'.zip'),'Álbum baixado.');}
 collect(){if(this.selected&&window.confirm('Confirmar que o pet já foi retirado?'))void this.act(()=>this.auth.request('/atendimentos/'+this.selected!.id+'/retirada',{method:'POST'}),'Retirada confirmada.');}
 rate(){if(this.selected)void this.act(()=>this.auth.request('/atendimentos/'+this.selected!.id+'/avaliacao',{method:'POST',body:JSON.stringify({rating:+this.rating})}),'Obrigado pela avaliação!');}
 logout(){this.auth.logout();void this.router.navigate(['/']);}
 changePassword(){void this.act(async()=>{await this.auth.request('/auth/password',{method:'PUT',body:JSON.stringify({currentPassword:this.currentPassword,password:this.newPassword})});this.logout();},'Senha alterada. Entre novamente.');}
 cancel(){const a=this.selected;if(a&&window.confirm('Cancelar o agendamento de '+a.pet.name+'?'))void this.act(()=>this.auth.request('/atendimentos/'+a.id+'/cancelamento',{method:'POST',body:JSON.stringify({version:a.version})}),'Agendamento cancelado.');}
 reschedule(){const a=this.selected;if(a&&this.rescheduleSlot)void this.act(async()=>{await this.auth.request('/atendimentos/'+a.id+'/horario',{method:'PUT',body:JSON.stringify({scheduledAt:this.rescheduleSlot,version:a.version})});this.rescheduleSlot='';},'Horário alterado.');}
 saveProduct(p:typeof this.products[number]){void this.act(async()=>{await this.auth.request('/produtos/'+p.id,{method:'PUT',body:JSON.stringify({priceCents:+p.priceCents,stock:+p.stock,version:p.version})});this.products=await this.auth.request('/produtos');},'Produto atualizado.');}
 private releasePhotos(){Object.values(this.photoUrls).forEach(u=>URL.revokeObjectURL(u));this.photoUrls={};}
 ngOnDestroy(){this.destroyed=true;clearInterval(this.timer);void this.hub?.stop();this.releasePhotos();}
}
