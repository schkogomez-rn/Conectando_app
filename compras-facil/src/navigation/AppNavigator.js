/**
 * Arquivo: src/navigation/AppNavigator.js
 * Papel na arquitetura: Combina Bottom Tabs (navegação principal entre abas) com
 * Native Stack Navigator (telas empilhadas como DetalheProduto e LeitorCodigo).
 * Conceitos demonstrados: Navegação combinada (Tabs dentro de Stack), ícones dinâmicos
 * com Ionicons (cheio quando ativo, contorno quando inativo) e header customizado.
 */

import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Ionicons } from '@expo/vector-icons';
import { CompararScreen } from '../screens/CompararScreen';
import { DetalheProdutoScreen } from '../screens/DetalheProdutoScreen';
import { HistoricoScreen } from '../screens/HistoricoScreen';
import { LeitorCodigoScreen } from '../screens/LeitorCodigoScreen';
import { MercadosScreen } from '../screens/MercadosScreen';
import { RegistrarScreen } from '../screens/RegistrarScreen';
import { cores } from '../theme';

const Tab = createBottomTabNavigator();
const Stack = createNativeStackNavigator();

// Mude para false se quiser demonstrar em sala apenas as 3 abas do MVP.
const ATIVAR_ABA_MERCADOS_SPRINT_2 = true;

// Mapa de ícones do Ionicons: versão cheia quando a aba está ativa e contorno quando inativa.
const ICONES_ABAS = {
  Comparar: { ativo: 'pricetag', inativo: 'pricetag-outline' },
  Registrar: { ativo: 'add-circle', inativo: 'add-circle-outline' },
  Historico: { ativo: 'receipt', inativo: 'receipt-outline' },
  Mercados: { ativo: 'storefront', inativo: 'storefront-outline' },
};

function AbasPrincipais() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerStyle: { backgroundColor: cores.primaria },
        headerTintColor: cores.textoClaro,
        headerTitleStyle: { fontWeight: '700' },
        tabBarActiveTintColor: cores.primaria,
        tabBarInactiveTintColor: cores.inativo,
        tabBarStyle: { backgroundColor: cores.superficie },
        // CONCEITO: Ícones dinâmicos na barra de abas — muda entre preenchido e contorno via focused.
        tabBarIcon: ({ focused, color, size }) => {
          const parIcones = ICONES_ABAS[route.name] || ICONES_ABAS.Comparar;
          const nomeIcone = focused ? parIcones.ativo : parIcones.inativo;
          return <Ionicons name={nomeIcone} size={size} color={color} />;
        },
      })}
    >
      <Tab.Screen
        name="Comparar"
        component={CompararScreen}
        options={{ title: 'Compras Fácil', tabBarLabel: 'Comparar' }}
      />
      <Tab.Screen
        name="Registrar"
        component={RegistrarScreen}
        options={{ title: 'Registrar compra', tabBarLabel: 'Registrar' }}
      />
      <Tab.Screen
        name="Historico"
        component={HistoricoScreen}
        options={{ title: 'Histórico', tabBarLabel: 'Histórico' }}
      />
      {ATIVAR_ABA_MERCADOS_SPRINT_2 ? (
        <Tab.Screen
          name="Mercados"
          component={MercadosScreen}
          options={{ title: 'Mercados (Natal/RN)', tabBarLabel: 'Mercados' }}
        />
      ) : null}
    </Tab.Navigator>
  );
}

// CONCEITO: Navegação combinada — o Stack envolve o Tab Navigator para que DetalheProduto
// e LeitorCodigo abram por cima das abas com botão de voltar nativo no Android e no iOS.
export function AppNavigator() {
  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: cores.primaria },
          headerTintColor: cores.textoClaro,
          headerTitleStyle: { fontWeight: '700' },
        }}
      >
        <Stack.Screen
          name="AbasPrincipais"
          component={AbasPrincipais}
          options={{ headerShown: false }}
        />
        <Stack.Screen
          name="DetalheProduto"
          component={DetalheProdutoScreen}
          options={{ title: 'Detalhe do produto' }}
        />
        <Stack.Screen
          name="LeitorCodigo"
          component={LeitorCodigoScreen}
          options={{ title: 'Ler código de barras' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
