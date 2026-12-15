import { Component, Output, EventEmitter, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { AuthService } from '../../componentes/services/auth.service';
@Component({selector:'app-cadastro',standalone:true,imports:[FormsModule],templateUrl:'./cadastro.component.html',changeDetection: ChangeDetectionStrategy.Eager,
styleUrls:['./cadastro.component.css']})
export class CadastroComponent {
 @Output() irParaLogin=new EventEmitter<void>();@Output() fecharModal=new EventEmitter<void>();
 private auth=inject(AuthService);
 nomeDigitado='';nomePetDigitado='';emailDigitado='';senhaDigitada='';mostrarSenha=false;aceitouTermos=false;erro='';carregando=false;
 alternarSenha(){this.mostrarSenha=!this.mostrarSenha;}
 async executarCadastro(form:NgForm){
  if(this.carregando)return;
  if(form.invalid||!this.aceitouTermos){this.erro='Preencha todos os campos e confirme os termos.';return;}
  this.carregando=true;this.erro='';
  try{
   await this.auth.request('/auth/register',{method:'POST',body:JSON.stringify({name:this.nomeDigitado,email:this.emailDigitado,password:this.senhaDigitada,petName:this.nomePetDigitado})});
   form.resetForm();this.irParaLogin.emit();
  }catch(e){this.erro=(e as Error).message;}finally{this.carregando=false;}
 }
}
