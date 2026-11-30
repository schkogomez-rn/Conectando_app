/**
 * Arquivo: src/context/ComprasContext.js
 * Papel na arquitetura: Estado global de compras e orçamento mensal. Faz a ponte entre
 * as telas e o repositório (Fluxo: Tela -> ComprasContext -> comprasRepository -> AsyncStorage).
 * Conceitos demonstrados: Context API, Provider, hook customizado (useCompras),
 * useState, useEffect, useCallback e useMemo.
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  carregarCompras,
  carregarOrcamentoMensal,
  salvarCompras,
  salvarOrcamentoMensal,
} from '../storage/comprasRepository';
import { agruparPorProduto, hojeISO, ordenarMaisRecentePrimeiro } from '../utils/preco';

// CONCEITO: Contexto — permite compartilhar a lista de compras entre todas as abas e telas
// sem precisar passar props manualmente por vários níveis (evita prop drilling).
const ComprasContext = createContext(null);

export function ComprasProvider({ children }) {
  // CONCEITO: Estado (useState) — guarda os dados reativos que disparam re-renderização na interface.
  const [compras, setCompras] = useState([]);
  const [orcamentoMensal, setOrcamentoMensalState] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erroPersistencia, setErroPersistencia] = useState('');

  // CONCEITO: Efeito (useEffect) — executa uma única vez na abertura do app ([] no array de dependências)
  // para hidratar o estado com os dados persistidos no AsyncStorage.
  useEffect(() => {
    let ativo = true;

    async function inicializarDados() {
      try {
        const [comprasSalvas, orcamentoSalvo] = await Promise.all([
          carregarCompras(),
          carregarOrcamentoMensal(),
        ]);

        if (ativo) {
          setCompras(comprasSalvas);
          setOrcamentoMensalState(orcamentoSalvo);
        }
      } catch (erro) {
        if (ativo) {
          setErroPersistencia('Não foi possível carregar os registros salvos.');
        }
      } finally {
        if (ativo) {
          setCarregando(false);
        }
      }
    }

    inicializarDados();

    // Limpeza do efeito para evitar atualizar estado se o componente for desmontado.
    return () => {
      ativo = false;
    };
  }, []);

  /**
   * Adiciona uma nova compra, persiste no repositório e atualiza o estado global.
   * Por que useCallback? Mantém a mesma referência da função entre renderizações,
   * evitando recriar handlers e re-renderizar componentes filhos sem necessidade.
   */
  const adicionarCompra = useCallback(async (dadosNovaCompra) => {
    setErroPersistencia('');

    const novaCompra = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      nome: dadosNovaCompra.nome.trim(),
      marca: (dadosNovaCompra.marca || '').trim(),
      mercado: dadosNovaCompra.mercado.trim(),
      preco: Number(dadosNovaCompra.preco),
      conteudo: Number(dadosNovaCompra.conteudo),
      unidade: dadosNovaCompra.unidade,
      codigoBarras: (dadosNovaCompra.codigoBarras || '').trim(),
      data: dadosNovaCompra.data || hojeISO(),
    };

    const listaAtualizada = [novaCompra, ...compras];
    await salvarCompras(listaAtualizada);
    setCompras(listaAtualizada);
    return novaCompra;
  }, [compras]);

  /**
   * Remove uma compra pelo id e sincroniza o resultado no AsyncStorage.
   */
  const removerCompra = useCallback(async (idCompra) => {
    setErroPersistencia('');
    const listaAtualizada = compras.filter((item) => item.id !== idCompra);
    await salvarCompras(listaAtualizada);
    setCompras(listaAtualizada);
  }, [compras]);

  /**
   * Atualiza e persiste o orçamento mensal escolhido pelo usuário (Sprint 2).
   */
  const definirOrcamentoMensal = useCallback(async (novoValor) => {
    setErroPersistencia('');
    const valorValido = Number.isFinite(novoValor) && novoValor > 0 ? novoValor : 0;
    await salvarOrcamentoMensal(valorValido);
    setOrcamentoMensalState(valorValido);
  }, []);

  // Por que useMemo no agrupamento?
  // Agrupar e ordenar percorre todas as compras; com useMemo, esse cálculo só roda novamente
  // quando o array "compras" mudar de fato, preservando a fluidez da interface.
  const produtosAgrupados = useMemo(() => agruparPorProduto(compras), [compras]);

  const comprasOrdenadas = useMemo(
    () => [...compras].sort(ordenarMaisRecentePrimeiro),
    [compras]
  );

  // Busca um produto agrupado pela chave serializável recebida em route.params.
  const buscarProdutoPorChave = useCallback(
    (chaveProduto) => produtosAgrupados.find((grupo) => grupo.chave === chaveProduto) || null,
    [produtosAgrupados]
  );

  const valorContexto = useMemo(
    () => ({
      compras: comprasOrdenadas,
      produtosAgrupados,
      orcamentoMensal,
      carregando,
      erroPersistencia,
      adicionarCompra,
      removerCompra,
      definirOrcamentoMensal,
      buscarProdutoPorChave,
    }),
    [
      comprasOrdenadas,
      produtosAgrupados,
      orcamentoMensal,
      carregando,
      erroPersistencia,
      adicionarCompra,
      removerCompra,
      definirOrcamentoMensal,
      buscarProdutoPorChave,
    ]
  );

  return <ComprasContext.Provider value={valorContexto}>{children}</ComprasContext.Provider>;
}

/**
 * Hook customizado para consumir o ComprasContext com segurança.
 */
export function useCompras() {
  const contexto = useContext(ComprasContext);
  if (!contexto) {
    throw new Error('useCompras deve ser usado dentro de um ComprasProvider.');
  }
  return contexto;
}
