import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { RodapeComponent } from '../../componentes/rodape/rodape.component';
import { PetService, Pet } from '../../componentes/services/pet.service';
import { AuthService } from '../../componentes/services/auth.service';

@Component({
  selector: 'app-area-tutor', standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, RodapeComponent],
  templateUrl: './area-tutor.component.html', styleUrls: ['./area-tutor.component.css']
})
export class AreaTutorComponent implements OnInit {
  private router = inject(Router);
  private petService = inject(PetService);
  private authService = inject(AuthService);
  petSessao!: Pet;
  mensagemDownload = '';
  mensagemTutor = '';
  textoMensagem = '';

  ngOnInit(): void { this.petService.pet$.subscribe(pet => this.petSessao = pet); }

  get fotoAtual(): string {
    if (!this.petSessao) return '';
    if (this.petSessao.etapa === 1 || this.petSessao.etapa === 2) return this.petSessao.fotoChegada || 'etapa-chegada.png';
    if (this.petSessao.etapa === 3 || this.petSessao.etapa === 4) return this.petSessao.fotoBanho || 'etapa-banho.png';
    if (this.petSessao.etapa === 5 || this.petSessao.etapa === 6) return this.petSessao.fotoTosa || 'etapa-tosa.png';
    return this.petSessao.fotoDepois || 'etapa-pronto.png';
  }

  get tituloEtapa(): string {
    const titulos = ['', '🐾 Seu pet acabou de chegar ao Pet Shop', '🔎 A equipe está fazendo a avaliação inicial',
      '🛁 Seu pet está tomando banho', '💨 Seu pet está na secagem', '✂️ Seu pet está na tosa',
      '✨ Seu pet está na finalização', '🎉 Seu pet está pronto para retirada'];
    return this.petSessao ? titulos[this.petSessao.etapa] : '';
  }

  mostrarEtapa(etapa: number): void { if (this.petSessao) this.petService.atualizarEtapa(etapa); }

  baixarFotos(): void {
    ['etapa-chegada.png', 'etapa-banho.png', 'etapa-tosa.png', 'etapa-pronto.png'].forEach((foto, index) => {
      window.setTimeout(() => { const link = document.createElement('a'); link.href = foto; link.download = foto; link.click(); }, index * 250);
    });
    this.mensagemDownload = 'Download do álbum iniciado.';
    window.setTimeout(() => this.mensagemDownload = '', 5000);
  }

  enviarMensagem(): void {
    if (!this.textoMensagem.trim()) return;
    this.mensagemTutor = 'Mensagem enviada para a equipe do Pet Shop.';
    this.textoMensagem = '';
    window.setTimeout(() => this.mensagemTutor = '', 5000);
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['']);
  }
}
