
import { Component, Output, EventEmitter, inject } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../componentes/services/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.css']
})
export class LoginComponent {
  @Output() irParaCadastro = new EventEmitter<void>();
  @Output() fecharModal = new EventEmitter<void>();

  private authService = inject(AuthService);
  private router = inject(Router);

  usuarioDigitado = '';
  senhaDigitada = '';

  // CONTROLE DE VISIBILIDADE DA SENHA
  mostrarSenha: boolean = false;

  // ALTERNAR ENTRE MOSTRAR E OCULTAR
  alternarSenha(): void {
    this.mostrarSenha = !this.mostrarSenha;
  }

  // EXECUTAR LOGIN
  executarLogin(form: NgForm): void {

    if (form.invalid) {
      alert('Você precisa aceitar os Termos de Uso e a Política de Privacidade para entrar na van! 🚐🐾');
      return;
    }

    const sucesso = this.authService.login(
      this.usuarioDigitado,
      this.senhaDigitada
    );

    if (sucesso) {
      alert('Login efetuado com sucesso!');
      this.fecharModal.emit();
      this.router.navigate(['/biscoitos']);
    } else {
      alert('Usuário ou senha incorretos!');
    }
  }
}
