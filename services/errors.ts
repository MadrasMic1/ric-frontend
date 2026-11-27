import { Alert, Platform } from 'react-native';
export function showApiError(title: string, message: string, retry?: () => void) {
  if (Platform.OS === 'web' && typeof window !== 'undefined') {
    if (retry) { if (window.confirm(`${title}\n\n${message}\n\nRetry?`)) retry(); }
    else window.alert(`${title}\n\n${message}`);
    return;
  }
  Alert.alert(title, message, retry ? [{ text: 'Close' }, { text: 'Retry', onPress: retry }] : [{ text: 'OK' }]);
}
