import React, {useRef, useState} from 'react';
import {
  View,
  StyleSheet,
  Animated,
  PanResponder,
  Pressable,
} from 'react-native';
import {Icon, Text} from 'react-native-paper';
import {radii, spacing} from '@theme/theme';
import {haptics} from '@utils/haptics';
import {ConfirmDeleteDialog} from '@components/ConfirmDeleteDialog';

interface SwipeableRowProps {
  children: React.ReactNode;
  onEdit?: () => void;
  onDelete?: () => void;
  deleteTitle?: string;
  deleteMessage?: string;
  editLabel?: string;
  deleteLabel?: string;
  disabled?: boolean;
  isFirst?: boolean;
  isLast?: boolean;
  confirmBeforeDelete?: boolean;
}

export function SwipeableRow({
  children,
  onEdit,
  onDelete,
  deleteTitle = 'Confirmer la suppression',
  deleteMessage = 'Êtes-vous sûr de vouloir supprimer cet élément ?',
  editLabel = 'Modifier',
  deleteLabel = 'Supprimer',
  disabled = false,
  isFirst = false,
  isLast = false,
  confirmBeforeDelete = true,
}: SwipeableRowProps) {
  const panX = useRef(new Animated.Value(0)).current;
  const [confirmVisible, setConfirmVisible] = useState(false);
  const ACTION_WIDTH = 80;

  const resetPosition = () => {
    Animated.spring(panX, {
      toValue: 0,
      useNativeDriver: true,
      bounciness: 6,
    }).start();
  };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, gestureState) => {
        if (disabled) return false;
        // Détecter un glissement horizontal intentionnel
        return Math.abs(gestureState.dx) > 15 && Math.abs(gestureState.dy) < 15;
      },
      onPanResponderMove: (_, gestureState) => {
        let dx = gestureState.dx;
        // Limiter le déplacement
        if (dx > 0 && !onEdit) dx = 0;
        if (dx < 0 && !onDelete) dx = 0;
        const clampedDx = Math.max(-ACTION_WIDTH - 20, Math.min(ACTION_WIDTH + 20, dx));
        panX.setValue(clampedDx);
      },
      onPanResponderRelease: (_, gestureState) => {
        if (gestureState.dx > ACTION_WIDTH / 2 && onEdit) {
          haptics.impactLight();
          Animated.spring(panX, {
            toValue: ACTION_WIDTH,
            useNativeDriver: true,
          }).start();
        } else if (gestureState.dx < -ACTION_WIDTH / 2 && onDelete) {
          haptics.notificationWarning();
          Animated.spring(panX, {
            toValue: -ACTION_WIDTH,
            useNativeDriver: true,
          }).start();
        } else {
          resetPosition();
        }
      },
    })
  ).current;

  const handleDeletePress = () => {
    haptics.notificationWarning();
    resetPosition();
    if (confirmBeforeDelete) setConfirmVisible(true);
    else onDelete?.();
  };

  const handleEditPress = () => {
    haptics.impactLight();
    resetPosition();
    onEdit?.();
  };

  return (
    <View style={[
      styles.container,
      {
        borderTopLeftRadius: isFirst ? radii.lg : 0,
        borderTopRightRadius: isFirst ? radii.lg : 0,
        borderBottomLeftRadius: isLast ? radii.lg : 0,
        borderBottomRightRadius: isLast ? radii.lg : 0,
      },
    ]}>
      {/* Action Gauche (Modifier / Glisser vers la droite) */}
      {onEdit && (
        <View style={[styles.actionWrapper, styles.leftAction]}>
          <Pressable onPress={handleEditPress} style={styles.actionBtn}>
            <Icon source="pencil-outline" size={20} color="#FFFFFF" />
            <Text style={styles.actionText}>{editLabel}</Text>
          </Pressable>
        </View>
      )}

      {/* Action Droite (Supprimer / Glisser vers la gauche) */}
      {onDelete && (
        <View style={[styles.actionWrapper, styles.rightAction]}>
          <Pressable onPress={handleDeletePress} style={styles.actionBtn}>
            <Icon source="trash-can-outline" size={20} color="#FFFFFF" />
            <Text style={styles.actionText}>{deleteLabel}</Text>
          </Pressable>
        </View>
      )}

      {/* Ligne de contenu glissable */}
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          styles.content,
          {
            borderTopLeftRadius: isFirst ? radii.lg : 0,
            borderTopRightRadius: isFirst ? radii.lg : 0,
            borderBottomLeftRadius: isLast ? radii.lg : 0,
            borderBottomRightRadius: isLast ? radii.lg : 0,
            overflow: 'hidden',
            transform: [{translateX: panX}],
          },
        ]}>
        {children}
      </Animated.View>
      <ConfirmDeleteDialog
        visible={confirmVisible}
        title={deleteTitle}
        description={deleteMessage}
        onCancel={() => setConfirmVisible(false)}
        onConfirm={() => {
          setConfirmVisible(false);
          onDelete?.();
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'relative',
    borderRadius: radii.lg,
    overflow: 'hidden',
  },
  actionWrapper: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 80,
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1,
  },
  leftAction: {
    left: 0,
    backgroundColor: '#00D2FF',
  },
  rightAction: {
    right: 0,
    backgroundColor: '#FF4757',
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    height: '100%',
    padding: spacing.xs,
  },
  actionText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
    marginTop: 2,
  },
  content: {
    zIndex: 2,
    elevation: 2,
    position: 'relative',
    backgroundColor: 'transparent',
  },
});
