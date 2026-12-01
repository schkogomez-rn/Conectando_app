/**
 * Arquivo: src/screens/CompararScreen.js
 * Papel na arquitetura: Tela principal (aba Comparar). Exibe os produtos agrupados com o
 * selo "Melhor preço" calculado por unidade base, status de sincronização com o Supabase
 * (pull-to-refresh) e abre DetalheProduto ao tocar em um cartão.
 * Conceitos demonstrados: Consumo de Contexto (useCompras), FlatList com keyExtractor,
 * ListEmptyComponent e pull-to-refresh, navegação passando apenas a chave serializável.
 */

import React, { useMemo } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CartaoProduto } from '../components/CartaoProduto';
import { EstadoVazio } from '../components/EstadoVazio';
import { ResumoOrcamento } from '../components/ResumoOrcamento';
import { useCompras } from '../context/ComprasContext';
import { bordas, cores, espacamentos, TAMANHO_MINIMO_TOQUE, tipografia } from '../theme';
import { calcularVariacaoProduto } from '../utils/alertasOrcamento';

export function CompararScreen({ navigation }) {
  const {
    compras,
    produtosAgrupados,
    orcamentoMensal,
    definirOrcamentoMensal,
    carregando,
    sincronizando,
    statusNuvem,
    mensagemNuvem,
    sincronizarComNuvem,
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

  const iconeNuvem =
    statusNuvem === 'conectado'
      ? 'cloud-done-outline'
      : statusNuvem === 'erro'
      ? 'cloud-offline-outline'
      : 'cloud-outline';

  const corIconeNuvem =
    statusNuvem === 'conectado'
      ? cores.sucesso
      : statusNuvem === 'erro'
      ? cores.erro
      : cores.textoSecundario;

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
          performance, com keyExtractor, ListEmptyComponent e pull-to-refresh para o Supabase. */}
      <FlatList
        data={produtosAgrupados}
        keyExtractor={(item) => item.chave}
        refreshing={sincronizando}
        onRefresh={sincronizarComNuvem}
        contentContainerStyle={
          produtosAgrupados.length === 0 ? styles.listaVazia : styles.conteudoLista
        }
        ListHeaderComponent={
          <View>
            <Pressable
              onPress={sincronizarComNuvem}
              disabled={sincronizando}
              accessibilityRole="button"
              accessibilityLabel="Sincronizar compras com o banco de dados Supabase"
              style={({ pressed }) => [
                styles.barraNuvem,
                statusNuvem === 'conectado' && styles.barraNuvemConectado,
                statusNuvem === 'erro' && styles.barraNuvemErro,
                pressed && styles.barraPressionada,
              ]}
            >
              {sincronizando ? (
                <ActivityIndicator size="small" color={cores.primaria} />
              ) : (
                <Ionicons name={iconeNuvem} size={18} color={corIconeNuvem} />
              )}
              <Text style={styles.textoNuvem} numberOfLines={2}>
                {mensagemNuvem}
              </Text>
              {statusNuvem !== 'local' ? (
                <Ionicons name="refresh-outline" size={18} color={cores.primaria} />
              ) : null}
            </Pressable>

            <ResumoOrcamento
              compras={compras}
              orcamentoMensal={orcamentoMensal}
              aoSalvarOrcamento={definirOrcamentoMensal}
              totalProdutosEmAlta={totalProdutosEmAlta}
            />
          </View>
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
  barraNuvem: {
    minHeight: TAMANHO_MINIMO_TOQUE,
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
    backgroundColor: cores.superficie,
    borderRadius: bordas.media,
    borderWidth: 1,
    borderColor: cores.borda,
    paddingHorizontal: espacamentos.md,
    paddingVertical: espacamentos.sm,
    marginBottom: espacamentos.md,
  },
  barraNuvemConectado: {
    backgroundColor: cores.sucessoClaro,
    borderColor: cores.sucesso,
  },
  barraNuvemErro: {
    backgroundColor: cores.erroClaro,
    borderColor: cores.erro,
  },
  barraPressionada: {
    opacity: 0.85,
  },
  textoNuvem: {
    flex: 1,
    fontSize: tipografia.micro,
    fontWeight: '600',
    color: cores.texto,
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
