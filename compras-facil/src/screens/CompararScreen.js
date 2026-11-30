/**
 * Arquivo: src/screens/CompararScreen.js
 * Papel na arquitetura: Tela principal (aba Comparar). Exibe os produtos agrupados com o
 * selo "Melhor preço" calculado por unidade base e abre DetalheProduto ao tocar em um cartão.
 * Conceitos demonstrados: Consumo de Contexto (useCompras), FlatList com keyExtractor e
 * ListEmptyComponent, navegação para Stack passando apenas a chave serializável, ActivityIndicator.
 */

import React, { useMemo } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CartaoProduto } from '../components/CartaoProduto';
import { EstadoVazio } from '../components/EstadoVazio';
import { ResumoOrcamento } from '../components/ResumoOrcamento';
import { useCompras } from '../context/ComprasContext';
import { bordas, cores, espacamentos, tipografia } from '../theme';
import { calcularVariacaoProduto } from '../utils/alertasOrcamento';

export function CompararScreen({ navigation }) {
  const {
    compras,
    produtosAgrupados,
    orcamentoMensal,
    definirOrcamentoMensal,
    carregando,
    erroPersistencia,
  } = useCompras();

  // Calcula o mapa de variação de preço (Sprint 2) apenas quando a lista agrupada mudar.
  const variacoesPorChave = useMemo(() => {
    const mapa = {};
    for (const grupo of produtosAgrupados) {
      const variacao = calcularVariacaoProduto(grupo);
      if (variacao) {
        mapa[grupo.chave] = variacao;
      }
    }
    return mapa;
  }, [produtosAgrupados]);

  const totalProdutosEmAlta = useMemo(
    () =>
      Object.values(variacoesPorChave).filter((variacao) => variacao.tipo === 'alta').length,
    [variacoesPorChave]
  );

  function abrirDetalheProduto(chaveProduto) {
    // CONCEITO: Navegação com parâmetros serializáveis — passamos APENAS a chave do produto
    // em route.params (nunca o objeto inteiro). Assim evitamos dados desatualizados se uma
    // compra for excluída ou editada enquanto a tela de detalhe estiver aberta.
    navigation.navigate('DetalheProduto', { chaveProduto });
  }

  if (carregando) {
    return (
      <SafeAreaView style={styles.centralizado} edges={['bottom']}>
        <ActivityIndicator size="large" color={cores.primaria} />
        <Text style={styles.textoCarregando}>Carregando suas compras...</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {erroPersistencia ? (
        <View style={styles.bannerErro}>
          <Text style={styles.textoErro}>{erroPersistencia}</Text>
        </View>
      ) : null}

      {/* CONCEITO: FlatList — renderiza apenas os itens visíveis na tela para manter boa
          performance, exigindo keyExtractor único e ListEmptyComponent para o estado vazio. */}
      <FlatList
        data={produtosAgrupados}
        keyExtractor={(item) => item.chave}
        contentContainerStyle={
          produtosAgrupados.length === 0 ? styles.listaVazia : styles.conteudoLista
        }
        ListHeaderComponent={
          <ResumoOrcamento
            compras={compras}
            orcamentoMensal={orcamentoMensal}
            aoSalvarOrcamento={definirOrcamentoMensal}
            totalProdutosEmAlta={totalProdutosEmAlta}
          />
        }
        renderItem={({ item }) => (
          <CartaoProduto
            produto={item}
            variacao={variacoesPorChave[item.chave]}
            aoPressionar={() => abrirDetalheProduto(item.chave)}
          />
        )}
        ListEmptyComponent={
          <EstadoVazio
            icone="pricetag-outline"
            titulo="Nenhum produto para comparar"
            mensagem="Registre o que você pagou no supermercado para descobrir qual mercado e qual embalagem saem mais baratos por kg ou por litro."
            textoBotao="Registrar primeira compra"
            aoPressionarBotao={() => navigation.navigate('Registrar')}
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
  centralizado: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: cores.fundo,
    gap: espacamentos.sm,
  },
  textoCarregando: {
    fontSize: tipografia.corpo,
    color: cores.textoSecundario,
  },
  conteudoLista: {
    padding: espacamentos.lg,
    paddingBottom: espacamentos.xl,
  },
  listaVazia: {
    flexGrow: 1,
    padding: espacamentos.lg,
  },
  bannerErro: {
    marginHorizontal: espacamentos.lg,
    marginTop: espacamentos.md,
    padding: espacamentos.md,
    backgroundColor: cores.erroClaro,
    borderRadius: bordas.media,
  },
  textoErro: {
    color: cores.erro,
    fontSize: tipografia.pequeno,
    fontWeight: '600',
  },
});
