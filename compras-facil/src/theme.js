/**
 * Arquivo: src/theme.js
 * Papel na arquitetura: Centraliza a identidade visual do app (cores, espaçamentos,
 * raios de borda e tamanhos de fonte) para evitar valores "mágicos" espalhados nas telas.
 * Conceitos demonstrados: Design tokens, organização modular e acessibilidade (alvo mínimo de toque).
 */

// CONCEITO: Centralização de tema — alterar uma cor aqui atualiza o app inteiro de forma consistente.
export const cores = {
  primaria: '#1B7F5C',
  primariaClara: '#E6F4EE',
  primariaEscura: '#125940',
  destaque: '#D97706',
  destaqueClaro: '#FEF3C7',
  fundo: '#F4F6F8',
  superficie: '#FFFFFF',
  borda: '#DCE2E8',
  texto: '#1A242F',
  textoSecundario: '#5A6775',
  textoClaro: '#FFFFFF',
  erro: '#C62828',
  erroClaro: '#FDECEC',
  sucesso: '#15803D',
  sucessoClaro: '#DCFCE7',
  inativo: '#8A96A3',
};

export const espacamentos = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
};

export const bordas = {
  pequena: 8,
  media: 12,
  grande: 16,
  pilula: 999,
};

export const tipografia = {
  titulo: 22,
  subtitulo: 17,
  corpo: 15,
  pequeno: 13,
  micro: 12,
};

// CONCEITO: Acessibilidade mobile — Apple HIG e Material Design exigem área mínima de 44 px para toque confortável.
export const TAMANHO_MINIMO_TOQUE = 44;
