import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// Polices pour react-native-vector-icons sur Web
import iconFontRaw from 'react-native-vector-icons/Fonts/MaterialCommunityIcons.ttf';

const iconFont =
  typeof iconFontRaw === 'string'
    ? iconFontRaw
    : iconFontRaw && typeof iconFontRaw.default === 'string'
    ? iconFontRaw.default
    : String(iconFontRaw);

const iconFontStyles = `
@font-face {
  font-family: 'MaterialCommunityIcons';
  src: url('${iconFont}') format('truetype');
  font-display: swap;
}
@font-face {
  font-family: 'Material Design Icons';
  src: url('${iconFont}') format('truetype');
  font-display: swap;
}
`;

// Injection du style de police si dans le DOM
if (typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.type = 'text/css';
  if (style.styleSheet) {
    style.styleSheet.cssText = iconFontStyles;
  } else {
    style.appendChild(document.createTextNode(iconFontStyles));
  }
  document.head.appendChild(style);
}

AppRegistry.registerComponent(appName, () => App);
AppRegistry.runApplication(appName, {
  initialProps: {},
  rootTag: document.getElementById('root'),
});
