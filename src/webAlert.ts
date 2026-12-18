export interface AlertButton {
  text?: string;
  style?: 'default' | 'cancel' | 'destructive';
  onPress?: (value?: string) => void;
}

/**
 * Browser version of Alert.alert. React Native for Web ignores Alert.alert, so
 * confirmations (reserve, complete, close offer) would do nothing without this.
 */
export function webAlert(title: string, message?: string, buttons?: AlertButton[]): void {
  const text = [title, message].filter(Boolean).join('\n\n');
  const cancel = buttons?.find((b) => b.style === 'cancel');
  const action = buttons?.find((b) => b.style !== 'cancel');
  if (cancel && action) {
    if (globalThis.confirm(text)) action.onPress?.();
    else cancel.onPress?.();
    return;
  }
  globalThis.alert(text);
  (action ?? cancel)?.onPress?.();
}
