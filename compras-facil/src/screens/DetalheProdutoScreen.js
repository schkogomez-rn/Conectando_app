/**
 * Arquivo: src/screens/DetalheProdutoScreen.js
 * Papel na arquitetura: Tela da pilha (Stack) que mostra o histórico de preços de um único
 * produto (mais recente primeiro), destacando o registro de menor preço por unidade base.
 * Conceitos demonstrados: Leitura de route.params, busca por chave no Contexto,
 * FlatList com cabeçalho e EstadoVazio.
 */

import React, { useMemo } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EstadoVazio } from '../components/EstadoVazio';
import { useCompras } from '../context/ComprasContext';
import { bordas, cores, espacamentos, TAMANHO_MINIMO_TOQUE, tipografia } from '../theme';
import { calcularVariacaoProduto } from '../utils/alertasOrcamento';
import { formatarDataBR, formatarReais } from '../utils/preco';

export function DetalheProdutoScreen({ route, navigation }) {
  // CONCEITO: route.params — recebemos apenas a chave serializável do produto e buscamos
  // os dados atualizados diretamente no Contexto.
  const chaveProduto = route?.params?.chaveProduto;
  const { buscarProdutoPorChave } = useCompras();

  const produto = useMemo(
    () => buscarProdutoPorChave(chaveProduto),
    [buscarProdutoPorChave, chaveProduto]
  );

  const variacao = useMemo(
    () => (produto ? calcularVariacaoProduto(produto) : null),
    [produto]
  );

  if (!produto) {
    return (
      <SafeAreaView style={styles.container} edges={['bottom']}>
        <EstadoVazio
          icone="alert-circle-outline"
          titulo="Produto não encontrado"
          mensagem="Os registros deste produto podem ter sido removidos do histórico."
          textoBotao="Voltar para Comparar"
          aoPressionarBotao={() => navigation.goBack()}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <FlatList
        data={produto.compras}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.conteudoLista}
        ListHeaderComponent={
          <View style={styles.cabecalho}>
            <Text style={styles.titulo}>{produto.nome}</Text>
            {produto.marca ? <Text style={styles.marca}>{produto.marca}</Text> : null}
            {produto.codigoBarras ? (
              <Text style={styles.codigo}>Código de barras: {produto.codigoBarras}</Text>
            ) : null}

            <View style={styles.destaqueResumo}>
              <Ionicons name="trophy" size={20} color={cores.sucesso} />
              <View style={styles.blocoTextoResumo}>
                <Text style={styles.rotuloMelhor}>Melhor preço encontrado</Text>
                <Text style={styles.valorMelhor}>
                  {formatarReais(produto.melhorCompra.precoBase)} / {produto.unidadeBase} em{' '}
                  {produto.melhorCompra.mercado}
                </Text>
              </View>
            </View>

            {variacao ? (
              <View
                style={[
                  styles.caixaVariacao,
                  variacao.tipo === 'alta' && styles.variacaoAlta,
                  variacao.tipo === 'queda' && styles.variacaoQueda,
                ]}
              >
                <Ionicons
                  name={
                    variacao.tipo === 'alta'
                      ? 'trending-up'
                      : variacao.tipo === 'queda'
                      ? 'trending-down'
                      : 'remove-outline'
                  }
                  size={16}
                  color={
                    variacao.tipo === 'alta'
                      ? cores.erro
                      : variacao.tipo === 'queda'
                      ? cores.sucesso
                      : cores.textoSecundario
                  }
                />
                <Text style={styles.textoVariacao}>{variacao.mensagem}</Text>
              </View>
            ) : null}

            <Pressable
              onPress={() => {
                const maisRecente = produto.compras[0] || produto.melhorCompra;
                navigation.navigate('AbasPrincipais', {
                  screen: 'Registrar',
                  params: {
                    produtoParaAtualizar: {
                      codigoBarras: produto.codigoBarras || '',
                      nome: produto.nome,
                      marca: produto.marca || '',
                      conteudo: maisRecente?.conteudo || '',
                      unidade: maisRecente?.unidade || 'un',
                    },
                    atualizadoEm: Date.now(),
                  },
                });
              }}
              accessibilityRole="button"
              accessibilityLabel={`Registrar atualização de preço para ${produto.nome}`}
              style={({ pressed }) => [
                styles.botaoAtualizarPreco,
                pressed && styles.botaoPressionado,
              ]}
            >
              <Ionicons name="add-circle-outline" size={20} color={cores.textoClaro} />
              <Text style={styles.textoBotaoAtualizar}>Atualizar preço deste produto</Text>
            </Pressable>

            <Text style={styles.tituloHistorico}>
              Histórico de preços (mais recente primeiro)
            </Text>
          </View>
        }
        renderItem={({ item }) => {
          const ehMelhor = item.id === produto.melhorCompra.id;

          return (
            <View style={[styles.itemHistorico, ehMelhor && styles.itemMelhor]}>
              <View style={styles.topoItem}>
                <Text style={styles.mercado}>{item.mercado}</Text>
                {ehMelhor ? (
                  <View style={styles.seloMelhor}>
                    <Text style={styles.textoSeloMelhor}>Melhor preço</Text>
                  </View>
                ) : null}
              </View>

              <Text style={styles.precoBase}>
                {formatarReais(item.precoBase)} / {item.unidadeBase}
              </Text>

              <Text style={styles.detalhes}>
                Pago: {formatarReais(item.preco)} por {item.conteudo} {item.unidade} ·{' '}
                {formatarDataBR(item.data)}
              </Text>
            </View>
          );
        }}
        ListEmptyComponent={
          <EstadoVazio
            icone="receipt-outline"
            titulo="Sem registros"
            mensagem="Ainda não há compras registradas para este produto."
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: cores.fundo,
  },
  conteudoLista: {
    padding: espacamentos.lg,
    paddingBottom: espacamentos.xl,
  },
  cabecalho: {
    marginBottom: espacamentos.md,
  },
  titulo: {
    fontSize: tipografia.titulo,
    fontWeight: '800',
    color: cores.texto,
  },
  marca: {
    fontSize: tipografia.corpo,
    color: cores.textoSecundario,
    marginTop: 2,
  },
  codigo: {
    fontSize: tipografia.micro,
    color: cores.textoSecundario,
    marginTop: 4,
  },
  destaqueResumo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.md,
    backgroundColor: cores.sucessoClaro,
    padding: espacamentos.md,
    borderRadius: bordas.media,
    marginTop: espacamentos.md,
  },
  blocoTextoResumo: {
    flex: 1,
  },
  rotuloMelhor: {
    fontSize: tipografia.micro,
    fontWeight: '700',
    color: cores.sucesso,
  },
  valorMelhor: {
    fontSize: tipografia.corpo,
    fontWeight: '700',
    color: cores.texto,
    marginTop: 2,
  },
  caixaVariacao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
    backgroundColor: cores.superficie,
    padding: espacamentos.sm,
    borderRadius: bordas.pequena,
    marginTop: espacamentos.sm,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  variacaoAlta: {
    backgroundColor: cores.erroClaro,
    borderColor: cores.erro,
  },
  variacaoQueda: {
    backgroundColor: cores.sucessoClaro,
    borderColor: cores.sucesso,
  },
  textoVariacao: {
    flex: 1,
    fontSize: tipografia.pequeno,
    color: cores.texto,
    fontWeight: '600',
  },
  botaoAtualizarPreco: {
    marginTop: espacamentos.md,
    minHeight: TAMANHO_MINIMO_TOQUE,
    borderRadius: bordas.media,
    backgroundColor: cores.primaria,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacamentos.sm,
    paddingHorizontal: espacamentos.lg,
  },
  botaoPressionado: {
    opacity: 0.85,
  },
  textoBotaoAtualizar: {
    color: cores.textoClaro,
    fontSize: tipografia.corpo,
    fontWeight: '700',
  },
  tituloHistorico: {
    fontSize: tipografia.pequeno,
    fontWeight: '700',
    color: cores.textoSecundario,
    marginTop: espacamentos.lg,
  },
  itemHistorico: {
    backgroundColor: cores.superficie,
    borderRadius: bordas.media,
    padding: espacamentos.md,
    marginBottom: espacamentos.sm,
    borderWidth: 1,
    borderColor: cores.borda,
  },
  itemMelhor: {
    borderColor: cores.sucesso,
    borderWidth: 2,
  },
  topoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: espacamentos.sm,
  },
  mercado: {
    fontSize: tipografia.corpo,
    fontWeight: '700',
    color: cores.texto,
    flex: 1,
  },
  seloMelhor: {
    backgroundColor: cores.sucessoClaro,
    paddingHorizontal: espacamentos.sm,
    paddingVertical: 3,
    borderRadius: bordas.pilula,
  },
  textoSeloMelhor: {
    fontSize: tipografia.micro,
    fontWeight: '700',
    color: cores.sucesso,
  },
  precoBase: {
    fontSize: tipografia.subtitulo,
    fontWeight: '800',
    color: cores.primaria,
    marginTop: espacamentos.xs,
  },
  detalhes: {
    fontSize: tipografia.pequeno,
    color: cores.textoSecundario,
    marginTop: 4,
  },
});
