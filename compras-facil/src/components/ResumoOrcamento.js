/**
 * Arquivo: src/components/ResumoOrcamento.js
 * Papel na arquitetura: Cartão da Sprint 2 exibido no topo da aba Comparar para acompanhar
 * o orçamento mensal de supermercado e sinalizar produtos que tiveram alta de preço.
 * Conceitos demonstrados: Componentização, estado local para edição inline, uso de CampoTexto,
 * barra de progresso visual e acessibilidade.
 */

import React, { useMemo, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CampoTexto } from './CampoTexto';
import { bordas, cores, espacamentos, TAMANHO_MINIMO_TOQUE, tipografia } from '../theme';
import { calcularResumoMensal } from '../utils/alertasOrcamento';
import { converterNumeroDecimal, formatarReais } from '../utils/preco';

export function ResumoOrcamento({
  compras,
  orcamentoMensal,
  aoSalvarOrcamento,
  totalProdutosEmAlta = 0,
}) {
  const [editando, setEditando] = useState(false);
  const [valorDigitado, setValorDigitado] = useState(
    orcamentoMensal > 0 ? String(orcamentoMensal).replace('.', ',') : ''
  );

  const resumo = useMemo(
    () => calcularResumoMensal(compras, orcamentoMensal),
    [compras, orcamentoMensal]
  );

  const larguraBarra = Math.min(resumo.percentualUsado, 100);

  function abrirEdicao() {
    setValorDigitado(orcamentoMensal > 0 ? String(orcamentoMensal).replace('.', ',') : '');
    setEditando(true);
  }

  async function salvar() {
    const numero = converterNumeroDecimal(valorDigitado);
    if (!valorDigitado.trim()) {
      await aoSalvarOrcamento(0);
      setEditando(false);
      return;
    }

    if (!Number.isFinite(numero) || numero < 0) {
      Alert.alert('Valor inválido', 'Informe um orçamento válido em reais (ex.: 800,00).');
      return;
    }

    try {
      await aoSalvarOrcamento(numero);
      setEditando(false);
    } catch (erro) {
      Alert.alert('Erro', erro.message || 'Não foi possível salvar o orçamento.');
    }
  }

  return (
    <View style={styles.cartao}>
      <View style={styles.cabecalho}>
        <View style={styles.blocoTitulo}>
          <Ionicons name="wallet-outline" size={20} color={cores.primaria} />
          <Text style={styles.titulo}>Orçamento do mês ({resumo.mesReferencia})</Text>
        </View>

        <Pressable
          onPress={editando ? () => setEditando(false) : abrirEdicao}
          accessibilityRole="button"
          accessibilityLabel={editando ? 'Cancelar edição do orçamento' : 'Definir orçamento mensal'}
          style={styles.botaoEditar}
        >
          <Text style={styles.textoEditar}>{editando ? 'Fechar' : 'Definir'}</Text>
        </Pressable>
      </View>

      <Text style={styles.gastoAtual}>
        Gasto no mês: <Text style={styles.valorDestaque}>{formatarReais(resumo.totalGastoMes)}</Text>
        {orcamentoMensal > 0 ? ` de ${formatarReais(orcamentoMensal)}` : ''}
      </Text>

      {orcamentoMensal > 0 ? (
        <>
          <View style={styles.trilhaProgresso}>
            <View
              style={[
                styles.barraProgresso,
                { width: `${larguraBarra}%` },
                resumo.status === 'atencao' && styles.barraAtencao,
                resumo.status === 'excedido' && styles.barraExcedido,
              ]}
            />
          </View>

          <Text
            style={[
              styles.legendaStatus,
              resumo.status === 'atencao' && styles.textoAtencao,
              resumo.status === 'excedido' && styles.textoExcedido,
            ]}
          >
            {resumo.status === 'excedido'
              ? `Orçamento excedido em ${formatarReais(Math.abs(resumo.saldoRestante))} (${resumo.percentualUsado}%).`
              : resumo.status === 'atencao'
              ? `Atenção: você já usou ${resumo.percentualUsado}% do orçamento. Restam ${formatarReais(resumo.saldoRestante)}.`
              : `${resumo.percentualUsado}% utilizado · Restam ${formatarReais(resumo.saldoRestante)}.`}
          </Text>
        </>
      ) : (
        <Text style={styles.legendaStatus}>
          Toque em "Definir" para acompanhar seu limite mensal de gastos.
        </Text>
      )}

      {editando ? (
        <View style={styles.caixaEdicao}>
          <CampoTexto
            rotulo="Limite mensal (R$)"
            valor={valorDigitado}
            aoMudarTexto={setValorDigitado}
            placeholder="Ex.: 900,00"
            keyboardType="decimal-pad"
            dica="Deixe vazio e salve para remover o limite."
          />
          <Pressable
            onPress={salvar}
            accessibilityRole="button"
            accessibilityLabel="Salvar orçamento mensal"
            style={({ pressed }) => [
              styles.botaoSalvar,
              pressed && styles.botaoPressionado,
            ]}
          >
            <Text style={styles.textoBotaoSalvar}>Salvar orçamento</Text>
          </Pressable>
        </View>
      ) : null}

      {totalProdutosEmAlta > 0 ? (
        <View style={styles.bannerAlta}>
          <Ionicons name="warning-outline" size={16} color={cores.destaque} />
          <Text style={styles.textoBannerAlta}>
            {totalProdutosEmAlta}{' '}
            {totalProdutosEmAlta === 1
              ? 'produto subiu de preço na última compra.'
              : 'produtos subiram de preço na última compra.'}
          </Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  cartao: {
    backgroundColor: cores.superficie,
    borderRadius: bordas.grande,
    padding: espacamentos.lg,
    marginBottom: espacamentos.lg,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacamentos.sm,
  },
  blocoTitulo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
  },
  titulo: {
    fontSize: tipografia.corpo,
    fontWeight: '700',
    color: cores.texto,
  },
  botaoEditar: {
    minHeight: TAMANHO_MINIMO_TOQUE,
    minWidth: TAMANHO_MINIMO_TOQUE,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  textoEditar: {
    fontSize: tipografia.pequeno,
    fontWeight: '700',
    color: cores.primaria,
  },
  gastoAtual: {
    fontSize: tipografia.pequeno,
    color: cores.textoSecundario,
    marginTop: 2,
  },
  valorDestaque: {
    fontWeight: '800',
    color: cores.texto,
  },
  trilhaProgresso: {
    height: 10,
    backgroundColor: cores.fundo,
    borderRadius: bordas.pilula,
    overflow: 'hidden',
    marginTop: espacamentos.sm,
  },
  barraProgresso: {
    height: '100%',
    backgroundColor: cores.primaria,
    borderRadius: bordas.pilula,
  },
  barraAtencao: {
    backgroundColor: cores.destaque,
  },
  barraExcedido: {
    backgroundColor: cores.erro,
  },
  legendaStatus: {
    fontSize: tipografia.micro,
    color: cores.textoSecundario,
    marginTop: espacamentos.xs,
  },
  textoAtencao: {
    color: cores.destaque,
    fontWeight: '700',
  },
  textoExcedido: {
    color: cores.erro,
    fontWeight: '700',
  },
  caixaEdicao: {
    marginTop: espacamentos.md,
    paddingTop: espacamentos.md,
    borderTopWidth: 1,
    borderTopColor: cores.fundo,
  },
  botaoSalvar: {
    minHeight: TAMANHO_MINIMO_TOQUE,
    borderRadius: bordas.media,
    backgroundColor: cores.primaria,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botaoPressionado: {
    opacity: 0.85,
  },
  textoBotaoSalvar: {
    color: cores.textoClaro,
    fontWeight: '700',
    fontSize: tipografia.corpo,
  },
  bannerAlta: {
    marginTop: espacamentos.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: cores.destaqueClaro,
    paddingHorizontal: espacamentos.sm,
    paddingVertical: espacamentos.sm,
    borderRadius: bordas.pequena,
  },
  textoBannerAlta: {
    flex: 1,
    fontSize: tipografia.micro,
    color: cores.texto,
    fontWeight: '600',
  },
});
