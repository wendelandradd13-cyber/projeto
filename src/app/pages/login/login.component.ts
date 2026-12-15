import { Component, Output, EventEmitter, inject, ChangeDetectionStrategy } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../componentes/services/auth.service';
@Component({selector:'app-login',standalone:true,imports:[FormsModule],templateUrl:'./login.component.html',changeDetection: ChangeDetectionStrategy.Eager,
styleUrls:['./login.component.css']})
export class LoginComponent {
 @Output() irParaCadastro=new EventEmitter<void>();
 @Output() fecharModal=new EventEmitter<void>();
 private auth=inject(AuthService);private router=inject(Router);private route=inject(ActivatedRoute);
 usuarioDigitado='';senhaDigitada='';mostrarSenha=false;erro='';carregando=false;
 alternarSenha(){this.mostrarSenha=!this.mostrarSenha;}
 async executarLogin(form:NgForm){
  if(this.carregando)return;
  if(form.invalid){this.erro='Preencha e-mail, senha e confirme os campos obrigatórios.';return;}
  this.carregando=true;this.erro='';
  try {
   await this.auth.login(this.usuarioDigitado,this.senhaDigitada);
   this.fecharModal.emit();
   const destination=this.route.snapshot.queryParamMap.get('returnUrl');
   await this.router.navigateByUrl(this.auth.isAdmin?'/funcionario':(['/area-tutor','/servicos','/sucesso-compra'].includes(destination||'')?destination!:'/area-tutor'));
  }catch(e){this.erro=(e as Error).message;}finally{this.carregando=false;}
 }
}
