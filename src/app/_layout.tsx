import { DatabaseProvider } from "@/database/provider";
import { ThemeProvider } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useColorScheme } from 'react-native';
import { PaperProvider } from 'react-native-paper';

import { Preferences,usePreferences } from '@/localization/preferences';
import { useFonts } from 'expo-font';
import { configureFonts } from 'react-native-paper';
import { themes } from '@/theme';

export const unstable_settings = { initialRouteName: '(tabs)' };

export default function RootLayout() {
  return <DatabaseProvider><Preferences><Navigation/></Preferences></DatabaseProvider>;
}
function Navigation(){
  const {settings,labels}=usePreferences();
  const system=useColorScheme();
  const theme=themes[settings.theme==='system'?(system==='dark'?'dark':'light'):settings.theme];
  const [loaded,error]=useFonts({Bengali:require('@expo-google-fonts/noto-sans-bengali/400Regular/NotoSansBengali_400Regular.ttf')});
  if(!loaded && !error)return null;
  const paper=settings.locale==='bn' && loaded?{...theme.paper,fonts:configureFonts({config:{fontFamily:'Bengali'}})}:theme.paper;
  return (
    <PaperProvider theme={paper}>
      <ThemeProvider value={theme.navigation}>
        <Stack>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="category/[id]" options={{ title: labels.category }} />
          <Stack.Screen name="calculator/[id]" options={{ title: labels.calculator }} />
          <Stack.Screen name="formula/[id]" options={{ title: labels.formula }} />
          <Stack.Screen name="history-details/[id]" options={{ title: labels.historyDetails }} />
          <Stack.Screen name="search" options={{ title: labels.search }} />
          <Stack.Screen name="language" options={{ title: labels.language }} />
          <Stack.Screen name="backup" options={{ title: labels.backup }} />
          <Stack.Screen name="about" options={{ title: labels.about }} />
        </Stack>
      </ThemeProvider>
    </PaperProvider>
  );
}
