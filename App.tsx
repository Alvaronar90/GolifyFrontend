import { QueryClientProvider } from '@tanstack/react-query';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { queryClient } from './src/shared/api/queryClient';
import { RootNavigator } from './src/shared/navigation/RootNavigator';
import { darkTheme, lightTheme } from './src/shared/theme/theme';

export default function App() {
  const esquemaOscuro = useColorScheme() === 'dark';
  const tema = esquemaOscuro ? darkTheme : lightTheme;

  return (
    <SafeAreaProvider>
      <PaperProvider theme={tema}>
        <QueryClientProvider client={queryClient}>
          <RootNavigator />
          <StatusBar style={esquemaOscuro ? 'light' : 'dark'} />
        </QueryClientProvider>
      </PaperProvider>
    </SafeAreaProvider>
  );
}
