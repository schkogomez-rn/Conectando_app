/**
 * Arquivo: src/screens/RegistrarScreen.js
 * Papel na arquitetura: Formulário de cadastro de compras com validação, seletor de unidades
 * em chips, leitura de código de barras (Sprint 2) e consulta à API Open Food Facts.
 * Conceitos demonstrados: Estado controlado (useState), efeito com requisição HTTP (useEffect + fetch),
 * tratamento de erro, ActivityIndicator, KeyboardAvoidingView multiplataforma e validação de formulário.
 */

import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import { CampoTexto } from '../components/CampoTexto';
import { useCompras } from '../context/ComprasContext';
import { buscarProdutoPorCodigoBarras } from '../services/openFoodFacts';
import { bordas, cores, espacamentos, TAMANHO_MINIMO_TOQUE, tipografia } from '../theme';
import { avaliarVariacaoNovaCompra } from '../utils/alertasOrcamento';
import {
  calcularPrecoBase,
  converterNumeroDecimal,
  formatarReais,
  hojeISO,
  UNIDADES_DISPONIVEIS,
} from '../utils/preco';

export function RegistrarScreen({ navigation, route }) {
  const { compras, adicionarCompra } = useCompras();

  // CONCEITO: Estado controlado — cada campo do formulário guarda seu texto em um useState.
  const [nome, setNome] = useState('');
  const [marca, setMarca] = useState('');
  const [mercado, setMercado] = useState('');
  const [precoTexto, setPrecoTexto] = useState('');
  const [conteudoTexto, setConteudoTexto] = useState('');
  const [unidade, setUnidade] = useState('g');
  const [codigoBarras, setCodigoBarras] = useState('');
  const [erros, setErros] = useState({});
  const [salvando, setSalvando] = useState(false);

  // Estados da integração Sprint 2 com a API pública Open Food Facts.
  const [buscandoApi, setBuscandoApi] = useState(false);
  const [statusApi, setStatusApi] = useState(null);
  const [codigoParaConsultar, setCodigoParaConsultar] = useState('');

  // Recebe parâmetros enviados por LeitorCodigo (código lido) ou MercadosScreen (mercado selecionado).
  const codigoBarrasLido = route?.params?.codigoBarrasLido;
  const lidoEm = route?.params?.lidoEm;
  const mercadoInicial = route?.params?.mercadoInicial;

  useEffect(() => {
    if (codigoBarrasLido) {
      setCodigoBarras(codigoBarrasLido);
      setCodigoParaConsultar(codigoBarrasLido);
      setStatusApi(null);
    }
  }, [codigoBarrasLido, lidoEm]);

  useEffect(() => {
    if (mercadoInicial) {
      setMercado(mercadoInicial);
      setErros((anteriores) => ({ ...anteriores, mercado: undefined }));
    }
  }, [mercadoInicial]);

  // CONCEITO: Efeito (useEffect) + fetch com estados de loading, sucesso e erro tratados.
  useEffect(() => {
    if (!codigoParaConsultar) {
      return;
    }

    let cancelado = false;

    async function consultarOpenFoodFacts() {
      setBuscandoApi(true);
      setStatusApi(null);

      try {
        const resultado = await buscarProdutoPorCodigoBarras(codigoParaConsultar);
        if (cancelado) {
          return;
        }

        if (resultado.encontrado) {
          if (resultado.nome) {
            setNome(resultado.nome);
          }
          if (resultado.marca) {
            setMarca(resultado.marca);
          }
          setStatusApi({
            tipo: 'sucesso',
            mensagem: resultado.quantidadeSugerida
              ? `Produto preenchido via Open Food Facts (embalagem informada: ${resultado.quantidadeSugerida}).`
              : 'Nome e marca preenchidos via Open Food Facts.',
          });
        } else {
          setStatusApi({
            tipo: 'aviso',
            mensagem: resultado.mensagem,
          });
        }
      } catch (erro) {
        if (!cancelado) {
          setStatusApi({
            tipo: 'erro',
            mensagem: erro.message || 'Não foi possível consultar o código agora.',
          });
        }
      } finally {
        if (!cancelado) {
          setBuscandoApi(false);
          setCodigoParaConsultar('');
        }
      }
    }

    consultarOpenFoodFacts();

    return () => {
      cancelado = true;
    };
  }, [codigoParaConsultar]);

  // Prévia em tempo real do preço por unidade base enquanto o aluno/usuário digita.
  const previaPrecoBase = useMemo(() => {
    const preco = converterNumeroDecimal(precoTexto);
    const conteudo = converterNumeroDecimal(conteudoTexto);
    if (!Number.isFinite(preco) || preco <= 0 || !Number.isFinite(conteudo) || conteudo <= 0) {
      return null;
    }
    return calcularPrecoBase(preco, conteudo, unidade);
  }, [precoTexto, conteudoTexto, unidade]);

  function validarFormulario() {
    const novosErros = {};
    const preco = converterNumeroDecimal(precoTexto);
    const conteudo = converterNumeroDecimal(conteudoTexto);

    if (!nome.trim()) {
      novosErros.nome = 'Informe o nome do produto (ex.: Café em pó).';
    }
    if (!mercado.trim()) {
      novosErros.mercado = 'Informe o nome do mercado.';
    }
    if (!Number.isFinite(preco) || preco <= 0) {
      novosErros.preco = 'Digite um preço maior que zero (ex.: 14,90).';
    }
    if (!Number.isFinite(conteudo) || conteudo <= 0) {
      novosErros.conteudo = 'Digite o conteúdo da embalagem maior que zero (ex.: 500).';
    }

    setErros(novosErros);
    return {
      valido: Object.keys(novosErros).length === 0,
      preco,
      conteudo,
    };
  }

  function limparFormulario() {
    setNome('');
    setMarca('');
    setMercado('');
    setPrecoTexto('');
    setConteudoTexto('');
    setUnidade('g');
    setCodigoBarras('');
    setErros({});
    setStatusApi(null);
  }

  async function aoSalvarCompra() {
    const { valido, preco, conteudo } = validarFormulario();
    if (!valido) {
      return;
    }

    setSalvando(true);
    try {
      const novaCompra = {
        nome,
        marca,
        mercado,
        preco,
        conteudo,
        unidade,
        codigoBarras,
        data: hojeISO(),
      };

      const alertaVariacao = avaliarVariacaoNovaCompra(novaCompra, compras);
      await adicionarCompra(novaCompra);

      limparFormulario();

      const mensagemSucesso = alertaVariacao
        ? `Compra registrada com sucesso!\n\n${alertaVariacao}`
        : 'Compra registrada com sucesso! Agora você já pode comparar na aba Comparar.';

      Alert.alert('Compra salva', mensagemSucesso, [
        {
          text: 'Ver comparação',
          onPress: () => navigation.navigate('Comparar'),
        },
      ]);
    } catch (erro) {
      Alert.alert(
        'Erro ao salvar',
        erro.message || 'Ocorreu um problema ao gravar a compra no dispositivo.'
      );
    } finally {
      setSalvando(false);
    }
  }

  function consultarCodigoDigitado() {
    const codigoLimpo = codigoBarras.replace(/\D/g, '');
    if (codigoLimpo.length < 8) {
      Alert.alert(
        'Código incompleto',
        'Digite ao menos 8 números do código de barras ou use a câmera.'
      );
      return;
    }
    setCodigoParaConsultar(codigoLimpo);
  }

  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      {/* Por que behavior="padding" só no iOS? No Android, o sistema já redimensiona a janela
          para o teclado; aplicar padding nos dois pode gerar um espaço vazio duplicado no Android. */}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scrollConteudo}
          keyboardShouldPersistTaps="handled"
        >
          <View style={styles.blocoScanner}>
            <View style={styles.cabecalhoScanner}>
              <Text style={styles.tituloSecao}>Código de barras (opcional)</Text>
              <Pressable
                onPress={() => navigation.navigate('LeitorCodigo')}
                accessibilityRole="button"
                accessibilityLabel="Abrir leitor de código de barras pela câmera"
                style={({ pressed }) => [
                  styles.botaoCamera,
                  pressed && styles.botaoPressionado,
                ]}
              >
                <Ionicons name="barcode-outline" size={18} color={cores.textoClaro} />
                <Text style={styles.textoBotaoCamera}>Ler com câmera</Text>
              </Pressable>
            </View>

            <View style={styles.linhaCodigo}>
              <View style={styles.campoCodigoFlex}>
                <CampoTexto
                  valor={codigoBarras}
                  aoMudarTexto={setCodigoBarras}
                  placeholder="Ex.: 7891000100103"
                  keyboardType="number-pad"
                  accessibilityLabel="Código de barras do produto"
                />
              </View>

              <Pressable
                onPress={consultarCodigoDigitado}
                disabled={buscandoApi}
                accessibilityRole="button"
                accessibilityLabel="Buscar produto pelo código de barras no Open Food Facts"
                style={({ pressed }) => [
                  styles.botaoBuscarApi,
                  pressed && styles.botaoPressionado,
                  buscandoApi && styles.botaoDesabilitado,
                ]}
              >
                {buscandoApi ? (
                  <ActivityIndicator size="small" color={cores.primaria} />
                ) : (
                  <Ionicons name="search" size={20} color={cores.primaria} />
                )}
              </Pressable>
            </View>

            {buscandoApi ? (
              <View style={styles.estadoApi}>
                <ActivityIndicator size="small" color={cores.primaria} />
                <Text style={styles.textoEstadoApi}>
                  Consultando Open Food Facts...
                </Text>
              </View>
            ) : null}

            {statusApi ? (
              <View
                style={[
                  styles.caixaStatusApi,
                  statusApi.tipo === 'sucesso' && styles.statusSucesso,
                  statusApi.tipo === 'aviso' && styles.statusAviso,
                  statusApi.tipo === 'erro' && styles.statusErro,
                ]}
              >
                <Text style={styles.textoStatusApi}>{statusApi.mensagem}</Text>
              </View>
            ) : null}
          </View>

          <CampoTexto
            rotulo="Produto *"
            valor={nome}
            aoMudarTexto={(texto) => {
              setNome(texto);
              if (erros.nome) setErros((ant) => ({ ...ant, nome: undefined }));
            }}
            placeholder="Ex.: Arroz branco, Café torrado, Leite integral"
            erro={erros.nome}
          />

          <CampoTexto
            rotulo="Marca (opcional)"
            valor={marca}
            aoMudarTexto={setMarca}
            placeholder="Ex.: Pilão, Camil, Itambé"
          />

          <CampoTexto
            rotulo="Supermercado *"
            valor={mercado}
            aoMudarTexto={(texto) => {
              setMercado(texto);
              if (erros.mercado) setErros((ant) => ({ ...ant, mercado: undefined }));
            }}
            placeholder="Ex.: Nordestão Tirol, Atacadão, Favorito"
            erro={erros.mercado}
          />

          <View style={styles.linhaDupla}>
            <View style={styles.colunaMetade}>
              <CampoTexto
                rotulo="Preço pago (R$) *"
                valor={precoTexto}
                aoMudarTexto={(texto) => {
                  setPrecoTexto(texto);
                  if (erros.preco) setErros((ant) => ({ ...ant, preco: undefined }));
                }}
                placeholder="Ex.: 7,50"
                keyboardType="decimal-pad"
                erro={erros.preco}
              />
            </View>

            <View style={styles.colunaMetade}>
              <CampoTexto
                rotulo="Conteúdo *"
                valor={conteudoTexto}
                aoMudarTexto={(texto) => {
                  setConteudoTexto(texto);
                  if (erros.conteudo) setErros((ant) => ({ ...ant, conteudo: undefined }));
                }}
                placeholder="Ex.: 500"
                keyboardType="decimal-pad"
                erro={erros.conteudo}
              />
            </View>
          </View>

          <Text style={styles.rotuloUnidade}>Unidade da embalagem *</Text>
          <View style={styles.gradeChips}>
            {UNIDADES_DISPONIVEIS.map((item) => {
              const selecionada = unidade === item.codigo;
              return (
                <Pressable
                  key={item.codigo}
                  onPress={() => setUnidade(item.codigo)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: selecionada }}
                  accessibilityLabel={`Selecionar unidade ${item.rotulo}`}
                  style={[styles.chip, selecionada && styles.chipSelecionado]}
                >
                  <Text style={[styles.textoChip, selecionada && styles.textoChipSelecionado]}>
                    {item.rotulo}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {previaPrecoBase ? (
            <View style={styles.caixaPrevia}>
              <Ionicons name="calculator-outline" size={20} color={cores.primaria} />
              <Text style={styles.textoPrevia}>
                Preço base calculado:{' '}
                <Text style={styles.valorPrevia}>
                  {formatarReais(previaPrecoBase.precoBase)} / {previaPrecoBase.unidadeBase}
                </Text>
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={aoSalvarCompra}
            disabled={salvando}
            accessibilityRole="button"
            accessibilityLabel="Salvar registro de compra"
            style={({ pressed }) => [
              styles.botaoSalvar,
              pressed && styles.botaoPressionado,
              salvando && styles.botaoDesabilitado,
            ]}
          >
            {salvando ? (
              <ActivityIndicator size="small" color={cores.textoClaro} />
            ) : (
              <Ionicons name="checkmark-circle-outline" size={22} color={cores.textoClaro} />
            )}
            <Text style={styles.textoBotaoSalvar}>
              {salvando ? 'Salvando compra...' : 'Salvar compra'}
            </Text>
          </Pressable>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: cores.fundo,
  },
  flex: {
    flex: 1,
  },
  scrollConteudo: {
    padding: espacamentos.lg,
    paddingBottom: 40,
  },
  blocoScanner: {
    backgroundColor: cores.superficie,
    borderRadius: bordas.grande,
    padding: espacamentos.md,
    borderWidth: 1,
    borderColor: cores.borda,
    marginBottom: espacamentos.lg,
  },
  cabecalhoScanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: espacamentos.sm,
    gap: espacamentos.sm,
  },
  tituloSecao: {
    fontSize: tipografia.pequeno,
    fontWeight: '700',
    color: cores.texto,
    flex: 1,
  },
  botaoCamera: {
    minHeight: TAMANHO_MINIMO_TOQUE,
    paddingHorizontal: espacamentos.md,
    borderRadius: bordas.media,
    backgroundColor: cores.primaria,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  textoBotaoCamera: {
    color: cores.textoClaro,
    fontWeight: '700',
    fontSize: tipografia.pequeno,
  },
  linhaCodigo: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: espacamentos.sm,
  },
  campoCodigoFlex: {
    flex: 1,
  },
  botaoBuscarApi: {
    minWidth: TAMANHO_MINIMO_TOQUE,
    minHeight: TAMANHO_MINIMO_TOQUE,
    borderRadius: bordas.media,
    borderWidth: 1,
    borderColor: cores.primaria,
    backgroundColor: cores.primariaClara,
    alignItems: 'center',
    justifyContent: 'center',
  },
  estadoApi: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
    marginTop: espacamentos.xs,
  },
  textoEstadoApi: {
    fontSize: tipografia.pequeno,
    color: cores.textoSecundario,
  },
  caixaStatusApi: {
    padding: espacamentos.sm,
    borderRadius: bordas.pequena,
    marginTop: espacamentos.xs,
  },
  statusSucesso: {
    backgroundColor: cores.sucessoClaro,
  },
  statusAviso: {
    backgroundColor: cores.destaqueClaro,
  },
  statusErro: {
    backgroundColor: cores.erroClaro,
  },
  textoStatusApi: {
    fontSize: tipografia.micro,
    color: cores.texto,
  },
  linhaDupla: {
    flexDirection: 'row',
    gap: espacamentos.md,
  },
  colunaMetade: {
    flex: 1,
  },
  rotuloUnidade: {
    fontSize: tipografia.pequeno,
    fontWeight: '600',
    color: cores.texto,
    marginBottom: espacamentos.sm,
  },
  gradeChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espacamentos.sm,
    marginBottom: espacamentos.lg,
  },
  chip: {
    minWidth: 56,
    minHeight: TAMANHO_MINIMO_TOQUE,
    paddingHorizontal: espacamentos.md,
    borderRadius: bordas.pilula,
    backgroundColor: cores.superficie,
    borderWidth: 1,
    borderColor: cores.borda,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipSelecionado: {
    backgroundColor: cores.primaria,
    borderColor: cores.primaria,
  },
  textoChip: {
    fontSize: tipografia.corpo,
    fontWeight: '600',
    color: cores.texto,
  },
  textoChipSelecionado: {
    color: cores.textoClaro,
  },
  caixaPrevia: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: espacamentos.sm,
    backgroundColor: cores.primariaClara,
    padding: espacamentos.md,
    borderRadius: bordas.media,
    marginBottom: espacamentos.lg,
  },
  textoPrevia: {
    flex: 1,
    fontSize: tipografia.pequeno,
    color: cores.texto,
  },
  valorPrevia: {
    fontWeight: '800',
    color: cores.primariaEscura,
  },
  botaoSalvar: {
    minHeight: 50,
    borderRadius: bordas.media,
    backgroundColor: cores.primaria,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: espacamentos.sm,
  },
  textoBotaoSalvar: {
    color: cores.textoClaro,
    fontSize: tipografia.subtitulo,
    fontWeight: '700',
  },
  botaoPressionado: {
    opacity: 0.85,
  },
  botaoDesabilitado: {
    opacity: 0.55,
  },
});
