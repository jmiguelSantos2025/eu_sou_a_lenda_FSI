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
      'Voce ainda está vivo ainda??? como isso é possivel? achei que eu era a unica!!!.',
      'Volte para me buscar e colocar barricadas por favor!!!',
      'Talvez eu não tenha tanto tempo',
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
      'O gerador que estava dentro do posto quebrou, e agora???',
      'Vi varios vampiros por aqui, não sei se sobrevivo outra noite',
      'Poupe os itens que voce achar no mapa',
    ],
    repeatLines: ['Nao va sem balas.'],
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
      'O radio so chia, parece que eles dominaram o mundo',
      'Quem sabe nós sejamos os ultimos aqui......',
      'Se o sol nascer, não sei se o verei novamente',
    ],
    repeatLines: ['CORRA DAQUI!!!!'],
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
      'Talvez o fim esteja mais proximo do que voce consiga aceitar...',
      'EU SOU APENAS UMA SOMBRA DO SEU PASSADO',
      'Eu nunca estive aqui..',
    ],
    repeatLines: ['Fuja!!!'],
  },
];
