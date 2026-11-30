/**
 * Arquivo: App.js
 * Papel na arquitetura: Ponto de entrada enxuto da aplicação. Monta apenas os provedores
 * globais (SafeAreaProvider e ComprasProvider), a barra de status e a árvore de navegação.
 * Conceitos demonstrados: Separação de responsabilidades, SafeAreaProvider multiplataforma
 * e composição de Providers.
 */

import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ComprasProvider } from './src/context/ComprasContext';
import { AppNavigator } from './src/navigation/AppNavigator';

// Por que manter o App.js enxuto?
// Colocar toda a lógica aqui dificulta manutenção e testes. Assim o ponto de entrada
// deixa claro, em poucas linhas, quais provedores envolvem o aplicativo inteiro.
export default function App() {
  return (
    // CONCEITO: SafeAreaProvider — garante margens seguras contra notch, barra de status
    // e barra de gestos tanto no iOS quanto no Android.
    <SafeAreaProvider>
      <ComprasProvider>
        <StatusBar style="light" />
        <AppNavigator />
      </ComprasProvider>
    </SafeAreaProvider>
  );
}
