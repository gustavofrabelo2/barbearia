import { Tabs } from 'expo-router';
import { Calendar, CircleUser, House } from 'lucide-react-native';

import { t } from '@/strings/pt-BR';
import { useTheme } from '@/theme';

/** Área do cliente: início (serviços), agendamentos e perfil. "Agendar" é uma tela
 * empurrada a partir do início, por isso fica fora da barra (href: null). */
export default function LayoutCliente() {
  const { colors, fonts, fontSize } = useTheme();

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarLabelStyle: { fontFamily: fonts.bodyMedium, fontSize: fontSize.xs },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: t.cliente.abaInicio, tabBarIcon: ({ color, size }) => <House color={color} size={size} /> }}
      />
      <Tabs.Screen name="agendar" options={{ href: null }} />
      <Tabs.Screen
        name="agendamentos"
        options={{
          title: t.cliente.abaAgendamentos,
          tabBarIcon: ({ color, size }) => <Calendar color={color} size={size} />,
        }}
      />
      <Tabs.Screen
        name="perfil"
        options={{
          title: t.cliente.abaPerfil,
          tabBarIcon: ({ color, size }) => <CircleUser color={color} size={size} />,
        }}
      />
    </Tabs>
  );
}
