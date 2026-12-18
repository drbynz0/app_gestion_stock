import React from 'react';
import {StyleSheet} from 'react-native';
import {Button, Dialog, Portal, Text, useTheme} from 'react-native-paper';
import {radii, spacing} from '@theme/theme';

type Props = {visible: boolean; title: string; description: string; loading?: boolean; error?: string | null; onCancel: () => void; onConfirm: () => void};

/** Confirmation cross-platform: native Alert buttons are unreliable in react-native-web. */
export function ConfirmDeleteDialog({visible, title, description, loading, error, onCancel, onConfirm}: Props) {
  const theme = useTheme();
  return <Portal><Dialog visible={visible} dismissable={!loading} onDismiss={onCancel} style={[styles.dialog, {backgroundColor: theme.colors.surface}]}>
    <Dialog.Icon icon="alert-circle-outline" color="#FF4757" />
    <Dialog.Title style={[styles.title, {color:theme.colors.onSurface}]}>{title}</Dialog.Title>
    <Dialog.Content><Text style={{color:theme.colors.onSurfaceVariant, lineHeight:21}}>{description}</Text>{error ? <Text style={styles.error}>{error}</Text> : null}</Dialog.Content>
    <Dialog.Actions><Button disabled={loading} onPress={onCancel}>Annuler</Button><Button loading={loading} disabled={loading} textColor="#FF4757" onPress={onConfirm}>Supprimer</Button></Dialog.Actions>
  </Dialog></Portal>;
}
const styles=StyleSheet.create({dialog:{borderRadius:radii.xl},title:{fontWeight:'900',textAlign:'center'},error:{color:'#FF4757',marginTop:spacing.sm,fontSize:12}});
