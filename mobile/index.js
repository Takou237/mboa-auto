/**
 * @format
 */

import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

try {
  const messaging = require('@react-native-firebase/messaging').default;
  messaging().setBackgroundMessageHandler(async () => {
    // Background FCM handled natively by system tray + Notifee
  });
} catch {
  // Firebase not initialized yet
}

AppRegistry.registerComponent(appName, () => App);
