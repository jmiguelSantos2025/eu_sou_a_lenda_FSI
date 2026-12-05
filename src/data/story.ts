import type { GridPoint } from '../core/astar';

export interface NpcPalette {
  coat: string;
  coatLight: string;
  skin: string;
  hair: string;
  accent: string;
}

export interface StoryNpcDef {
  id: string;
  name: string;
  role: string;
  tile: GridPoint;
  palette: NpcPalette;
  lines: readonly string[];
  repeatLines: readonly string[];
}

export const STORY_NPCS: readonly StoryNpcDef[] = [
  {
    id: 'celia',
    name: 'Dona Celia',
    role: 'Vizinha',
    tile: { x: 10, y: 28 },
    palette: {
      coat: '#6b4f6e',
      coatLight: '#8a6a8c',
      skin: '#c99b74',
      hair: '#d8d2c4',
      accent: '#d9b44a',
    },
    lines: [
      'Voce voltou. Achei que a noite tivesse levado voce tambem.',
      'Meu marido saiu para buscar agua quando eles chegaram. Nao voltou.',
      'A casa do meio ainda tem mantimentos. Nao confie no silencio.',
    ],
    repeatLines: [
      'A casa do meio e a mais segura. Barrique as janelas antes do escuro.',
    ],
  },
  {
    id: 'bento',
    name: 'Seu Bento',
    role: 'Mecanico',
    tile: { x: 47, y: 27 },
    palette: {
      coat: '#3f5a6b',
      coatLight: '#5a7a8c',
      skin: '#a97a55',
      hair: '#2f2a25',
      accent: '#d9b44a',
    },
    lines: [
      'O gerador do posto morreu. Sem luz, eles chegam mais perto.',
      'Vi um ninho no norte. Se voce chegar perto, eles acordam.',
      'Se achar municao, nao desperdice. Uma bala vale mais que dez tacos.',
    ],
    repeatLines: ['O norte esta quente. Nao va sem balas.'],
  },
  {
    id: 'elias',
    name: 'Tecnico Elias',
    role: 'Radioamador',
    tile: { x: 23, y: 14 },
    palette: {
      coat: '#4a5a3f',
      coatLight: '#667a57',
      skin: '#c99b74',
      hair: '#3a2a20',
      accent: '#8fd07a',
    },
    lines: [
      'O radio so chia. Mas ontem ouvi uma voz: abrigo na escola.',
      'Nao sei se era verdade. De qualquer forma, nao ha escola neste bairro.',
      'Se o sol nascer, talvez a gente descubra.',
    ],
    repeatLines: ['O sinal volta as vezes. Fique atento ao amanhecer.'],
  },
  {
    id: 'lia',
    name: 'Lia',
    role: 'Sobrevivente',
    tile: { x: 30, y: 36 },
    palette: {
      coat: '#6b3f3f',
      coatLight: '#8c5a5a',
      skin: '#d8a982',
      hair: '#2f2a25',
      accent: '#e0b341',
    },
    lines: [
      'Eu vi eles saindo do bueiro quando o sol caiu.',
      'Meus pais foram para o sul. Se voce encontrar um radio, me avise.',
      'A comida e pouca. Guarde o que resta para a noite.',
    ],
    repeatLines: ['O sul esta silencioso demais. Isso me assusta.'],
  },
];
