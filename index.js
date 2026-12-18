/**
 * @format
 */

import notifee from '@notifee/react-native';
import { AppRegistry } from 'react-native';
import App from './App';
import { name as appName } from './app.json';

// Required by Notifee to handle notification interactions while backgrounded or closed.
notifee.onBackgroundEvent(async () => {});

AppRegistry.registerComponent(appName, () => App);
