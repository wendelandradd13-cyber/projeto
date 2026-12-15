import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

export interface HistoricoPet { etapa: number; titulo: string; horario: Date; }

export interface Pet {
  nomePet: string; tutor: string; servico: string; etapa: number;
  statusTexto: string; observacao: string; ultimaAtualizacao: Date;
  previsao: string; historico: HistoricoPet[];
  fotoChegada: string; fotoBanho: string; fotoTosa: string; fotoDepois: string;
}

@Injectable({ providedIn: 'root' })
export class PetService {
  private petSubject = new BehaviorSubject<Pet>({
    nomePet: 'Scooby-Doo', tutor: 'Wendel', servico: 'Banho & Tosa Premium', etapa: 1,
    statusTexto: '🐾 Pet chegou ao Pet Shop.', observacao: 'Aguardando início do atendimento.',
    ultimaAtualizacao: new Date(), previsao: 'Atendimento previsto para iniciar em breve.',
    historico: [{ etapa: 1, titulo: 'Pet recebido no Pet Shop', horario: new Date() }],
    fotoChegada: 'etapa-chegada.png', fotoBanho: 'etapa-banho.png',
    fotoTosa: 'etapa-tosa.png', fotoDepois: 'etapa-pronto.png'
  });

  pet$ = this.petSubject.asObservable();
  getPet(): Pet { return this.petSubject.value; }

  atualizarEtapa(etapa: number): void {
    if (etapa < 1 || etapa > 7) return;
    const pet = this.getPet();
    const atualizacao = new Date();
    const estados: Record<number, [string, string, string, string]> = {
      1: ['🐾 Pet acabou de chegar ao Pet Shop.', 'O pet foi recebido e será preparado para o atendimento.', 'O banho será iniciado em breve.', 'Pet recebido'],
      2: ['🔎 Avaliação inicial em andamento.', 'A equipe está conferindo as condições do pet antes do serviço.', 'O banho será iniciado após a avaliação.', 'Avaliação inicial'],
      3: ['🛁 Pet está tomando banho.', 'O banho está sendo realizado com produtos especiais.', 'A tosa será iniciada após a secagem.', 'Banho iniciado'],
      4: ['💨 Pet está na secagem.', 'A secagem está sendo feita com cuidado e conforto.', 'A tosa será iniciada em seguida.', 'Secagem'],
      5: ['✂️ Pet está realizando a tosa.', 'O profissional está finalizando a tosa com cuidado.', 'A finalização será feita após a tosa.', 'Tosa iniciada'],
      6: ['✨ Pet está na finalização.', 'A equipe está conferindo os últimos detalhes do atendimento.', 'Disponível para retirada em breve.', 'Finalização'],
      7: ['🎉 Atendimento finalizado.', 'Seu pet está limpinho, cheiroso e pronto para ser retirado.', 'Disponível para retirada agora.', 'Pronto para retirada']
    };
    const [statusTexto, observacao, previsao, titulo] = estados[etapa];
    this.petSubject.next({ ...pet, etapa, statusTexto, observacao, previsao,
      ultimaAtualizacao: atualizacao,
      historico: [...pet.historico, { etapa, titulo, horario: atualizacao }] });
  }

  atualizarObservacao(texto: string): void { this.petSubject.next({ ...this.getPet(), observacao: texto, ultimaAtualizacao: new Date() }); }
  atualizarFotoChegada(foto: string): void { this.petSubject.next({ ...this.getPet(), fotoChegada: foto }); }
  atualizarFotoBanho(foto: string): void { this.petSubject.next({ ...this.getPet(), fotoBanho: foto }); }
  atualizarFotoTosa(foto: string): void { this.petSubject.next({ ...this.getPet(), fotoTosa: foto }); }
  atualizarFotoDepois(foto: string): void { this.petSubject.next({ ...this.getPet(), fotoDepois: foto }); }
}
