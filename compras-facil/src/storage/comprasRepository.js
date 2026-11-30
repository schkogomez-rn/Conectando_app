/**
 * Arquivo: src/storage/comprasRepository.js
 * Papel na arquitetura: Camada de persistência (Padrão Repositório). É o ÚNICO arquivo
 * do projeto autorizado a importar e conversar com o AsyncStorage.
 * Conceitos demonstrados: Persistência local, Padrão Repositório, versionamento de chave,
 * serialização JSON e tratamento de erro com try/catch.
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

// CONCEITO: Persistência com chave versionada — o sufixo ":v1" permite migrar o formato
// dos dados no futuro sem quebrar instalações antigas do app.
const CHAVE_COMPRAS = '@comprasfacil:compras:v1';
const CHAVE_ORCAMENTO = '@comprasfacil:orcamento:v1';

// Por que isolar o AsyncStorage aqui?
// Se amanhã trocarmos o AsyncStorage por SQLite ou uma API REST, alteramos apenas este arquivo,
// sem precisar mexer em nenhuma tela nem no Contexto.

/**
 * Lê todas as compras salvas no dispositivo.
 * Retorna uma lista vazia se não houver dados ou se ocorrer erro de leitura/JSON corrompido.
 */
export async function carregarCompras() {
  // CONCEITO: Tratamento de erro — leitura de disco pode falhar ou conter JSON inválido;
  // o try/catch impede que o app feche inesperadamente na inicialização.
  try {
    const textoSalvo = await AsyncStorage.getItem(CHAVE_COMPRAS);
    if (!textoSalvo) {
      return [];
    }

    const dados = JSON.parse(textoSalvo);
    return Array.isArray(dados) ? dados : [];
  } catch (erro) {
    console.warn('Falha ao ler compras do AsyncStorage:', erro);
    return [];
  }
}

/**
 * Grava a lista completa de compras no AsyncStorage em formato JSON.
 */
export async function salvarCompras(listaCompras) {
  try {
    const textoJson = JSON.stringify(listaCompras);
    await AsyncStorage.setItem(CHAVE_COMPRAS, textoJson);
  } catch (erro) {
    console.warn('Falha ao salvar compras no AsyncStorage:', erro);
    throw new Error('Não foi possível salvar os dados no aparelho.');
  }
}

/**
 * Lê o valor do orçamento mensal configurado pelo usuário (Sprint 2).
 * Mantido no mesmo repositório para que o AsyncStorage continue isolado em um único arquivo.
 */
export async function carregarOrcamentoMensal() {
  try {
    const textoSalvo = await AsyncStorage.getItem(CHAVE_ORCAMENTO);
    if (!textoSalvo) {
      return 0;
    }

    const valor = Number(JSON.parse(textoSalvo));
    return Number.isFinite(valor) && valor > 0 ? valor : 0;
  } catch (erro) {
    console.warn('Falha ao ler orçamento mensal:', erro);
    return 0;
  }
}

/**
 * Salva o valor do orçamento mensal no dispositivo (Sprint 2).
 */
export async function salvarOrcamentoMensal(valorOrcamento) {
  try {
    const numeroSeguro = Number.isFinite(valorOrcamento) && valorOrcamento > 0 ? valorOrcamento : 0;
    await AsyncStorage.setItem(CHAVE_ORCAMENTO, JSON.stringify(numeroSeguro));
  } catch (erro) {
    console.warn('Falha ao salvar orçamento mensal:', erro);
    throw new Error('Não foi possível salvar o orçamento mensal.');
  }
}
