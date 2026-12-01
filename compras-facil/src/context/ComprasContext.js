/**
 * Arquivo: src/context/ComprasContext.js
 * Papel na arquitetura: Estado global de compras, orçamento mensal e mercados do usuário logado.
 * Faz a ponte offline-first entre as telas, o repositório local (AsyncStorage isolado por user_id)
 * e o banco externo na nuvem (Supabase com RLS por auth.uid()).
 * Conceitos demonstrados: Context API, integração entre AuthContext e ComprasContext,
 * useState, useEffect, useCallback, useMemo, useRef e sincronização autenticada.
 */

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { MERCADOS_NATAL } from '../data/mercadosNatal';
import {
  buscarOrcamentoRemoto,
  enviarComprasEmLote,
  listarComprasRemotas,
  listarMercadosRemotos,
  removerCompraRemota,
  salvarCompraRemota,
  salvarOrcamentoRemoto,
  supabaseEstaConfigurado,
} from '../services/supabaseService';
import {
  carregarCompras,
  carregarOrcamentoMensal,
  salvarCompras,
  salvarOrcamentoMensal,
} from '../storage/comprasRepository';
import { agruparPorProduto, hojeISO, ordenarMaisRecentePrimeiro } from '../utils/preco';
import { useAuth } from './AuthContext';

// CONCEITO: Contexto — compartilha compras, orçamento, mercados e estado da nuvem
// entre todas as telas protegidas sem prop drilling.
const ComprasContext = createContext(null);

export function ComprasProvider({ children }) {
  const { usuario, estaAutenticado, obterTokenValido } = useAuth();
  const userId = usuario?.id || null;

  // CONCEITO: Estado (useState) — guarda os dados reativos que disparam re-renderização na interface.
  const [compras, setCompras] = useState([]);
  const [orcamentoMensal, setOrcamentoMensalState] = useState(0);
  const [mercados, setMercados] = useState(MERCADOS_NATAL);
  const [mercadosVemDaNuvem, setMercadosVemDaNuvem] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [sincronizando, setSincronizando] = useState(false);
  const [erroPersistencia, setErroPersistencia] = useState('');
  const [statusNuvem, setStatusNuvem] = useState('local');
  const [mensagemNuvem, setMensagemNuvem] = useState('Aguardando login...');

  const comprasRef = useRef([]);
  const orcamentoRef = useRef(0);
  const idsPendentesEnvioRef = useRef(new Set());

  useEffect(() => {
    comprasRef.current = compras;
  }, [compras]);

  useEffect(() => {
    orcamentoRef.current = orcamentoMensal;
  }, [orcamentoMensal]);

  /**
   * Sincroniza compras, orçamento e mercados do usuário autenticado com o Supabase.
   * Mantém o AsyncStorage (isolado por userId) sempre atualizado como cache local offline.
   */
  const sincronizarComNuvem = useCallback(async () => {
    if (!estaAutenticado || !userId) {
      return false;
    }

    if (!supabaseEstaConfigurado()) {
      setStatusNuvem('local');
      setMensagemNuvem('Modo local (configure o .env para sincronizar com o Supabase)');
      return false;
    }

    const accessToken = await obterTokenValido();
    if (!accessToken) {
      setStatusNuvem('erro');
      setMensagemNuvem('Sessão expirada. Faça login novamente.');
      return false;
    }

    setSincronizando(true);
    setStatusNuvem('sincronizando');
    setMensagemNuvem('Sincronizando com o Supabase...');

    try {
      // 1) Envia compras criadas enquanto o aparelho estava sem internet.
      if (idsPendentesEnvioRef.current.size > 0) {
        const pendentes = comprasRef.current.filter((item) =>
          idsPendentesEnvioRef.current.has(item.id)
        );
        if (pendentes.length > 0) {
          await enviarComprasEmLote(pendentes, accessToken, userId);
        }
        idsPendentesEnvioRef.current.clear();
      }

      // 2) Busca os dados autenticados do usuário em paralelo (RLS filtra por auth.uid()).
      const [comprasRemotas, orcamentoRemoto, mercadosRemotos] = await Promise.all([
        listarComprasRemotas(accessToken),
        buscarOrcamentoRemoto(accessToken, userId),
        listarMercadosRemotos(accessToken),
      ]);

      // 3) Se houver registros locais do usuário ainda não enviados para a nuvem vazia, sobe agora.
      let comprasFinais = comprasRemotas;
      if (comprasRemotas.length === 0 && comprasRef.current.length > 0) {
        await enviarComprasEmLote(comprasRef.current, accessToken, userId);
        comprasFinais = comprasRef.current;
      }

      await salvarCompras(comprasFinais, userId);
      setCompras(comprasFinais);

      let orcamentoFinal = orcamentoRemoto;
      if (orcamentoRemoto === 0 && orcamentoRef.current > 0) {
        await salvarOrcamentoRemoto(orcamentoRef.current, accessToken, userId);
        orcamentoFinal = orcamentoRef.current;
      }

      await salvarOrcamentoMensal(orcamentoFinal, userId);
      setOrcamentoMensalState(orcamentoFinal);

      if (mercadosRemotos.length > 0) {
        setMercados(mercadosRemotos);
        setMercadosVemDaNuvem(true);
      } else {
        setMercados(MERCADOS_NATAL);
        setMercadosVemDaNuvem(false);
      }

      setStatusNuvem('conectado');
      setMensagemNuvem(`Sincronizado (${usuario?.email || 'conta ativa'})`);
      return true;
    } catch (erro) {
      console.warn('Falha na sincronização com o Supabase:', erro);
      setStatusNuvem('erro');
      setMensagemNuvem(
        erro?.message || 'Sem conexão com o Supabase — exibindo dados salvos no aparelho.'
      );
      return false;
    } finally {
      setSincronizando(false);
    }
  }, [estaAutenticado, obterTokenValido, userId, usuario?.email]);

  // CONCEITO: Efeito reativo à autenticação — limpa dados em memória ao fazer logout e carrega
  // o cache + nuvem isolados do novo usuário ao fazer login.
  useEffect(() => {
    let ativo = true;

    if (!estaAutenticado || !userId) {
      comprasRef.current = [];
      orcamentoRef.current = 0;
      idsPendentesEnvioRef.current.clear();
      setCompras([]);
      setOrcamentoMensalState(0);
      setMercados(MERCADOS_NATAL);
      setMercadosVemDaNuvem(false);
      setCarregando(false);
      setStatusNuvem('local');
      setMensagemNuvem('Faça login para sincronizar com o Supabase');
      return () => {
        ativo = false;
      };
    }

    async function inicializarDadosUsuario() {
      setCarregando(true);
      setErroPersistencia('');

      try {
        const [comprasSalvas, orcamentoSalvo] = await Promise.all([
          carregarCompras(userId),
          carregarOrcamentoMensal(userId),
        ]);

        if (ativo) {
          comprasRef.current = comprasSalvas;
          orcamentoRef.current = orcamentoSalvo;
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

      if (ativo && supabaseEstaConfigurado()) {
        await sincronizarComNuvem();
      }
    }

    inicializarDadosUsuario();

    return () => {
      ativo = false;
    };
  }, [estaAutenticado, sincronizarComNuvem, userId]);

  /**
   * Adiciona uma nova compra: grava primeiro no AsyncStorage do usuário (offline-first)
   * e envia em seguida para o Supabase com o JWT autenticado.
   */
  const adicionarCompra = useCallback(
    async (dadosNovaCompra) => {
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

      const listaAtualizada = [novaCompra, ...comprasRef.current];
      await salvarCompras(listaAtualizada, userId);
      setCompras(listaAtualizada);

      if (estaAutenticado && userId && supabaseEstaConfigurado()) {
        try {
          const accessToken = await obterTokenValido();
          await salvarCompraRemota(novaCompra, accessToken, userId);
          setStatusNuvem('conectado');
          setMensagemNuvem(`Sincronizado (${usuario?.email || 'conta ativa'})`);
        } catch (erro) {
          console.warn('Compra salva apenas localmente; será enviada ao sincronizar:', erro);
          idsPendentesEnvioRef.current.add(novaCompra.id);
          setStatusNuvem('erro');
          setMensagemNuvem('Salvo no aparelho (puxe para sincronizar com o Supabase).');
        }
      }

      return novaCompra;
    },
    [estaAutenticado, obterTokenValido, userId, usuario?.email]
  );

  /**
   * Remove uma compra pelo id no cache local do usuário e no Supabase.
   */
  const removerCompra = useCallback(
    async (idCompra) => {
      setErroPersistencia('');
      const listaAtualizada = comprasRef.current.filter((item) => item.id !== idCompra);
      await salvarCompras(listaAtualizada, userId);
      setCompras(listaAtualizada);
      idsPendentesEnvioRef.current.delete(idCompra);

      if (estaAutenticado && userId && supabaseEstaConfigurado()) {
        try {
          const accessToken = await obterTokenValido();
          await removerCompraRemota(idCompra, accessToken);
          setStatusNuvem('conectado');
          setMensagemNuvem(`Sincronizado (${usuario?.email || 'conta ativa'})`);
        } catch (erro) {
          console.warn('Erro ao remover compra no Supabase:', erro);
          setStatusNuvem('erro');
          setMensagemNuvem('Removido localmente; verifique a conexão com o Supabase.');
        }
      }
    },
    [estaAutenticado, obterTokenValido, userId, usuario?.email]
  );

  /**
   * Atualiza e persiste o orçamento mensal do usuário no AsyncStorage e no Supabase.
   */
  const definirOrcamentoMensal = useCallback(
    async (novoValor) => {
      setErroPersistencia('');
      const valorValido = Number.isFinite(novoValor) && novoValor > 0 ? novoValor : 0;
      await salvarOrcamentoMensal(valorValido, userId);
      setOrcamentoMensalState(valorValido);

      if (estaAutenticado && userId && supabaseEstaConfigurado()) {
        try {
          const accessToken = await obterTokenValido();
          await salvarOrcamentoRemoto(valorValido, accessToken, userId);
          setStatusNuvem('conectado');
          setMensagemNuvem(`Sincronizado (${usuario?.email || 'conta ativa'})`);
        } catch (erro) {
          console.warn('Erro ao salvar orçamento no Supabase:', erro);
          setStatusNuvem('erro');
          setMensagemNuvem('Orçamento salvo no aparelho (sem conexão com a nuvem).');
        }
      }
    },
    [estaAutenticado, obterTokenValido, userId, usuario?.email]
  );

  // Por que useMemo no agrupamento?
  // Agrupar e ordenar percorre todas as compras; com useMemo, esse cálculo só roda novamente
  // quando o array "compras" mudar de fato, preservando a fluidez da interface.
  const produtosAgrupados = useMemo(() => agruparPorProduto(compras), [compras]);

  const comprasOrdenadas = useMemo(
    () => [...compras].sort(ordenarMaisRecentePrimeiro),
    [compras]
  );

  const buscarProdutoPorChave = useCallback(
    (chaveProduto) => produtosAgrupados.find((grupo) => grupo.chave === chaveProduto) || null,
    [produtosAgrupados]
  );

  const valorContexto = useMemo(
    () => ({
      compras: comprasOrdenadas,
      produtosAgrupados,
      orcamentoMensal,
      mercados,
      mercadosVemDaNuvem,
      carregando,
      sincronizando,
      statusNuvem,
      mensagemNuvem,
      erroPersistencia,
      adicionarCompra,
      removerCompra,
      definirOrcamentoMensal,
      buscarProdutoPorChave,
      sincronizarComNuvem,
    }),
    [
      comprasOrdenadas,
      produtosAgrupados,
      orcamentoMensal,
      mercados,
      mercadosVemDaNuvem,
      carregando,
      sincronizando,
      statusNuvem,
      mensagemNuvem,
      erroPersistencia,
      adicionarCompra,
      removerCompra,
      definirOrcamentoMensal,
      buscarProdutoPorChave,
      sincronizarComNuvem,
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
