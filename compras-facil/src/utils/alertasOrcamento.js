/**
 * Arquivo: src/utils/alertasOrcamento.js
 * Papel na arquitetura: Regras de negócio da Sprint 2 para alertas de variação de preço
 * e acompanhamento do orçamento mensal de supermercado.
 * Conceitos demonstrados: Funções puras de análise financeira, reaproveitamento de utilitários
 * e separação entre cálculo e interface.
 */

import {
  calcularPrecoBase,
  formatarReais,
  gerarChaveProduto,
  hojeISO,
  ordenarMaisRecentePrimeiro,
} from './preco';

const LIMIAR_VARIACAO_PERCENTUAL = 5;

/**
 * Calcula o total gasto no mês atual (AAAA-MM) e compara com o orçamento mensal definido.
 */
export function calcularResumoMensal(compras, orcamentoMensal, dataReferenciaISO = hojeISO()) {
  const prefixoMes = String(dataReferenciaISO).slice(0, 7);

  const comprasDoMes = compras.filter(
    (compra) => typeof compra.data === 'string' && compra.data.startsWith(prefixoMes)
  );

  const totalGastoMes = comprasDoMes.reduce(
    (soma, compra) => soma + (Number(compra.preco) || 0),
    0
  );

  if (!orcamentoMensal || orcamentoMensal <= 0) {
    return {
      mesReferencia: prefixoMes,
      totalGastoMes,
      quantidadeComprasMes: comprasDoMes.length,
      percentualUsado: 0,
      saldoRestante: 0,
      status: 'sem_orcamento',
    };
  }

  const percentualUsado = Math.round((totalGastoMes / orcamentoMensal) * 100);
  const saldoRestante = orcamentoMensal - totalGastoMes;

  let status = 'ok';
  if (totalGastoMes > orcamentoMensal) {
    status = 'excedido';
  } else if (percentualUsado >= 80) {
    status = 'atencao';
  }

  return {
    mesReferencia: prefixoMes,
    totalGastoMes,
    quantidadeComprasMes: comprasDoMes.length,
    percentualUsado,
    saldoRestante,
    status,
  };
}

/**
 * Compara o registro mais recente de um produto com a compra imediatamente anterior.
 * Retorna alerta de alta, queda ou estabilidade com o percentual calculado.
 */
export function calcularVariacaoProduto(grupoProduto) {
  if (!grupoProduto || !Array.isArray(grupoProduto.compras) || grupoProduto.compras.length < 2) {
    return null;
  }

  const maisRecente = grupoProduto.compras[0];
  const anterior = grupoProduto.compras[1];

  if (!anterior.precoBase || anterior.precoBase <= 0) {
    return null;
  }

  const percentual = Math.round(
    ((maisRecente.precoBase - anterior.precoBase) / anterior.precoBase) * 100
  );

  if (percentual >= LIMIAR_VARIACAO_PERCENTUAL) {
    return {
      tipo: 'alta',
      percentual,
      mensagem: `Alerta de alta: subiu ${percentual}% em relação à compra anterior.`,
    };
  }

  if (percentual <= -LIMIAR_VARIACAO_PERCENTUAL) {
    return {
      tipo: 'queda',
      percentual,
      mensagem: `Boa economia: caiu ${Math.abs(percentual)}% em relação à compra anterior.`,
    };
  }

  return {
    tipo: 'estavel',
    percentual,
    mensagem: 'Preço estável em relação à compra anterior.',
  };
}

/**
 * Avalia se uma nova compra registrada representa alta de preço ou um novo recorde de economia.
 */
export function avaliarVariacaoNovaCompra(novaCompra, comprasExistentes) {
  const chaveNova = gerarChaveProduto(novaCompra);
  const historicoMesmoProduto = comprasExistentes
    .filter((item) => gerarChaveProduto(item) === chaveNova)
    .sort(ordenarMaisRecentePrimeiro);

  if (historicoMesmoProduto.length === 0) {
    return null;
  }

  const novaBase = calcularPrecoBase(
    novaCompra.preco,
    novaCompra.conteudo,
    novaCompra.unidade
  );
  const ultimaAnterior = historicoMesmoProduto[0];
  const anteriorBase = calcularPrecoBase(
    ultimaAnterior.preco,
    ultimaAnterior.conteudo,
    ultimaAnterior.unidade
  );

  if (!anteriorBase.precoBase || anteriorBase.precoBase <= 0) {
    return null;
  }

  const variacaoPercentual = Math.round(
    ((novaBase.precoBase - anteriorBase.precoBase) / anteriorBase.precoBase) * 100
  );

  if (variacaoPercentual >= LIMIAR_VARIACAO_PERCENTUAL) {
    return `Alerta de variação: este item ficou ${variacaoPercentual}% mais caro por ${novaBase.unidadeBase} do que na compra anterior (${formatarReais(anteriorBase.precoBase)}/${anteriorBase.unidadeBase}).`;
  }

  if (variacaoPercentual <= -LIMIAR_VARIACAO_PERCENTUAL) {
    return `Economia detectada: este item ficou ${Math.abs(variacaoPercentual)}% mais barato por ${novaBase.unidadeBase} do que na compra anterior!`;
  }

  return null;
}
