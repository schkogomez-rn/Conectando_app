/**
 * Arquivo: src/data/mercadosNatal.js
 * Papel na arquitetura: Fonte de dados local (Sprint 2) com supermercados de exemplo em Natal/RN
 * para a aba Mercados, incluindo bairro, endereço ilustrativo e coordenadas para abrir no mapa.
 * Conceitos demonstrados: Separação de dados estáticos em src/data e transparência com dados de exemplo.
 */

// CONCEITO: Fonte de dados local — lista estática marcada claramente como "dados de exemplo"
// para demonstrar filtros e integração com mapas mesmo sem depender de API paga.
export const AVISO_DADOS_EXEMPLO =
  'Dados de exemplo para apresentação em aula (endereços e horários ilustrativos de Natal/RN).';

export const MERCADOS_NATAL = [
  {
    id: 'm1',
    nome: 'Nordestão Tirol',
    rede: 'Nordestão',
    bairro: 'Tirol',
    endereco: 'Av. Salgado Filho, 1650 - Tirol, Natal/RN',
    horario: '07h às 22h (exemplo)',
    latitude: -5.7989,
    longitude: -35.2036,
  },
  {
    id: 'm2',
    nome: 'Nordestão Petrópolis',
    rede: 'Nordestão',
    bairro: 'Petrópolis',
    endereco: 'Av. Campos Sales, 600 - Petrópolis, Natal/RN',
    horario: '07h às 22h (exemplo)',
    latitude: -5.7867,
    longitude: -35.1972,
  },
  {
    id: 'm3',
    nome: 'Supermercado Favorito Ponta Negra',
    rede: 'Favorito',
    bairro: 'Ponta Negra',
    endereco: 'Av. Eng. Roberto Freire, 2920 - Ponta Negra, Natal/RN',
    horario: '07h às 21h30 (exemplo)',
    latitude: -5.8758,
    longitude: -35.1782,
  },
  {
    id: 'm4',
    nome: 'Atacadão Lagoa Nova',
    rede: 'Atacadão',
    bairro: 'Lagoa Nova',
    endereco: 'Av. Prudente de Morais, 4200 - Lagoa Nova, Natal/RN',
    horario: '07h às 22h (exemplo)',
    latitude: -5.8226,
    longitude: -35.2111,
  },
  {
    id: 'm5',
    nome: 'Assaí Atacadista Capim Macio',
    rede: 'Assaí',
    bairro: 'Capim Macio',
    endereco: 'Av. Eng. Roberto Freire, 1450 - Capim Macio, Natal/RN',
    horario: '07h às 22h (exemplo)',
    latitude: -5.8547,
    longitude: -35.2008,
  },
  {
    id: 'm6',
    nome: 'Supermercado RedeMais Alecrim',
    rede: 'RedeMais',
    bairro: 'Alecrim',
    endereco: 'Av. Coronel Estevam, 1180 - Alecrim, Natal/RN',
    horario: '07h às 20h (exemplo)',
    latitude: -5.7966,
    longitude: -35.2185,
  },
  {
    id: 'm7',
    nome: 'Supermercado Queiroz Potengi',
    rede: 'Queiroz',
    bairro: 'Potengi',
    endereco: 'Av. Dr. João Medeiros Filho, 2100 - Potengi, Natal/RN',
    horario: '07h às 21h (exemplo)',
    latitude: -5.7443,
    longitude: -35.2498,
  },
];

export const BAIRROS_NATAL = [
  'Todos',
  ...Array.from(new Set(MERCADOS_NATAL.map((mercado) => mercado.bairro))),
];
