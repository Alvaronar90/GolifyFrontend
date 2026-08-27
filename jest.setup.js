// Los tests no verifican glifos de íconos, y expo-font intenta resolver el registro de assets de
// Metro (ids numéricos) que no existe bajo Jest — se reemplaza por un stub liviano para evitar el
// crash "Module '1' is missing from the asset registry" en cualquier pantalla que use
// @expo/vector-icons (ver MainTabs).
jest.mock('@expo/vector-icons', () => {
  const { Text } = require('react-native');
  const React = require('react');
  function IconStub(props) {
    return React.createElement(Text, { testID: `icon-${props.name}` });
  }
  return {
    MaterialCommunityIcons: IconStub,
  };
});

// react-native-paper (Avatar.Icon, etc.) importa este ícono por subpath directo
// (`@expo/vector-icons/MaterialCommunityIcons`), no desde el barrel de arriba — necesita su
// propio mock o dispara el mismo crash de asset registry bajo Jest.
jest.mock('@expo/vector-icons/MaterialCommunityIcons', () => {
  const { Text } = require('react-native');
  const React = require('react');
  function IconStub(props) {
    return React.createElement(Text, { testID: `icon-${props.name}` });
  }
  return IconStub;
});

// expo-linking.createURL() necesita el manifest de expo-constants (app.json vía Metro/EAS) para
// resolver el scheme — no existe bajo Jest, así que RootNavigator (que lo llama a nivel de módulo
// para armar la prop `linking`) explota al importarse. Mismo criterio que los mocks de íconos de
// arriba: stub liviano, ningún test verifica el valor exacto del deep link resuelto.
jest.mock('expo-linking', () => ({
  createURL: (path) => `golify://${path}`,
}));
