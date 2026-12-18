import { Alert, Platform } from 'react-native';

/** Two-button confirmation that also works on web (Alert is a no-op there). */
export function confirm(title: string, message: string, okLabel: string, onOk: () => void, cancelLabel = 'Cancel', destructive = true) {
  if (Platform.OS === 'web') {
    // eslint-disable-next-line no-alert
    if (typeof window !== 'undefined' && window.confirm(`${title}\n\n${message}`)) onOk();
    return;
  }
  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    { text: okLabel, style: destructive ? 'destructive' : 'default', onPress: onOk },
  ]);
}
