import Toast from 'react-native-toast-message';

type NotificationKind = 'success' | 'error' | 'info';

/** Use the single toast host configured in App for every transient app message. */
export function notify(kind: NotificationKind, title: string, description?: string) {
  Toast.show({
    type: kind,
    text1: title,
    text2: description,
    autoHide: false,
    swipeable: false,
  });
}

export const notifySuccess = (title: string, description?: string) => notify('success', title, description);
export const notifyError = (title: string, description?: string) => notify('error', title, description);
export const notifyInfo = (title: string, description?: string) => notify('info', title, description);
