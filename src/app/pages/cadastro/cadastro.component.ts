
import { Component, Output, EventEmitter } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

@Component({
  selector: 'app-cadastro',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './cadastro.component.html',
  styleUrls: ['./cadastro.component.css']
})
export class CadastroComponent {

  // Eventos enviados para o componente pai
  @Output() irParaLogin = new EventEmitter<void>();
  @Output() fecharModal = new EventEmitter<void>();

  // Dados do cadastro
  nomeDigitado = '';
  nomePetDigitado = '';
  emailDigitado = '';
  senhaDigitada = '';

  // Controle de senha e termos
  mostrarSenha = false;
  aceitouTermos = false;

  // Validar e executar o cadastro
  executarCadastro(formulario: NgForm): void {

    if (formulario.invalid || !this.aceitouTermos) {
      alert('Por favor, preencha todos os campos e aceite os termos.');
      return;
    }

    alert('Cadastro realizado com sucesso! Agora você pode entrar.');

    // Limpar os campos
    formulario.resetForm();

    // Fechar cadastro e abrir login
    this.fecharModal.emit();
    this.irParaLogin.emit();
  }

  // Mostrar ou ocultar senha
  alternarSenha(): void {
    this.mostrarSenha = !this.mostrarSenha;
  }

}
