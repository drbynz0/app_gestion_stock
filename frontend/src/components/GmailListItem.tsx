import React from 'react';
import {
  View,
  Text,
  Image,
  Pressable,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { Icon, useTheme } from 'react-native-paper';
import { haptics } from '@utils/haptics';

export interface GmailBadge {
  label: string;
  color?: string;
  backgroundColor?: string;
}

export interface GmailAvatar {
  text?: string;
  icon?: string;
  imageUri?: string;
  backgroundColor?: string;
  color?: string;
}

export interface GmailRightAction {
  icon?: string;
  color?: string;
  active?: boolean;
  activeIcon?: string;
  activeColor?: string;
  onPress?: () => void;
  accessibilityLabel?: string;
}

export interface GmailListItemProps {
  avatar: GmailAvatar;
  title: string;
  timeOrMeta?: string;
  hasDot?: boolean;
  dotColor?: string;
  subtitle: string;
  snippet?: string;
  badge?: GmailBadge;
  badge2?: GmailBadge;
  rightAction?: GmailRightAction;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export const GmailListItem: React.FC<GmailListItemProps> = ({
  avatar,
  title,
  timeOrMeta,
  hasDot = false,
  dotColor = '#6fc6e0',
  subtitle,
  snippet,
  badge,
  badge2,
  rightAction,
  onPress,
  style,
  testID,
}) => {
  const theme = useTheme();
  const isDark = theme.dark;

  const rowBg = theme.colors.surface;
  const dividerColor = isDark ? 'rgba(255, 255, 255, 0.06)' : 'rgba(0, 0, 0, 0.06)';
  const titleColor = isDark ? '#F8FAFC' : '#0F172A';
  const subtitleColor = isDark ? '#CBD5E1' : '#334155';
  const snippetColor = isDark ? '#94A3B8' : '#64748B';
  const metaColor = isDark ? '#94A3B8' : '#64748B';

  const avatarBg = avatar.backgroundColor || (isDark ? '#1E293B' : '#E2E8F0');
  const avatarTextColor = avatar.color || (isDark ? '#F1F5F9' : '#0F172A');

  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={() => {
        haptics.impactLight();
        onPress();
      }}
      style={({ pressed }) => [
        styles.container,
        {
          backgroundColor: pressed
            ? (isDark ? '#162032' : '#F1F5F9')
            : rowBg,
          borderBottomColor: dividerColor,
        },
        style,
      ]}>
      {/* 1. Avatar circulaire Gmail */}
      <View style={styles.avatarWrap}>
        {avatar.imageUri ? (
          <Image
            source={{ uri: avatar.imageUri }}
            style={styles.avatarImage}
            resizeMode="cover"
          />
        ) : avatar.icon ? (
          <View style={[styles.avatarCircle, { backgroundColor: avatarBg }]}>
            <Icon source={avatar.icon} size={20} color={avatarTextColor} />
          </View>
        ) : (
          <View style={[styles.avatarCircle, { backgroundColor: avatarBg }]}>
            <Text style={[styles.avatarLetter, { color: avatarTextColor }]}>
              {(avatar.text || title || '?').charAt(0).toUpperCase()}
            </Text>
          </View>
        )}
      </View>

      {/* 2. Contenu central (3 lignes Gmail) */}
      <View style={styles.contentCol}>
        {/* Ligne 1 : Titre / Expéditeur + Date/Heure/Prix + Point d'état */}
        <View style={styles.line1}>
          <Text
            numberOfLines={1}
            style={[styles.title, { color: titleColor }]}>
            {title}
          </Text>

          <View style={styles.metaRow}>
            {timeOrMeta ? (
              <Text style={[styles.metaText, { color: metaColor }]}>
                {timeOrMeta}
              </Text>
            ) : null}
            {hasDot ? (
              <View style={[styles.dot, { backgroundColor: dotColor }]} />
            ) : null}
          </View>
        </View>

        {/* Ligne 2 : Objet / Informations clés + Étoile optionnelle */}
        <View style={styles.line2}>
          <Text
            numberOfLines={1}
            style={[styles.subtitle, { color: subtitleColor }]}>
            {subtitle}
          </Text>

          {rightAction ? (
            <Pressable
              hitSlop={12}
              accessibilityRole="button"
              accessibilityLabel={rightAction.accessibilityLabel || 'Action'}
              onPress={e => {
                e.stopPropagation();
                haptics.impactLight();
                rightAction.onPress?.();
              }}
              style={styles.starBtn}>
              <Icon
                source={
                  rightAction.active
                    ? rightAction.activeIcon || 'star'
                    : rightAction.icon || 'star-outline'
                }
                size={19}
                color={
                  rightAction.active
                    ? rightAction.activeColor || '#F59E0B'
                    : rightAction.color || (isDark ? 'rgba(255,255,255,0.45)' : 'rgba(0,0,0,0.4)')
                }
              />
            </Pressable>
          ) : null}
        </View>

        {/* Ligne 3 : Snippet de description + Badges pilules */}
        <View style={styles.line3}>
          {snippet ? (
            <Text
              numberOfLines={1}
              style={[styles.snippet, { color: snippetColor }]}>
              {snippet}
            </Text>
          ) : null}

          {badge ? (
            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor:
                    badge.backgroundColor || 'rgba(0, 210, 255, 0.14)',
                },
              ]}>
              <Text
                numberOfLines={1}
                style={[
                  styles.badgeText,
                  { color: badge.color || '#00D2FF' },
                ]}>
                {badge.label}
              </Text>
            </View>
          ) : null}

          {badge2 ? (
            <View
              style={[
                styles.badgePill,
                {
                  backgroundColor:
                    badge2.backgroundColor || 'rgba(0, 229, 153, 0.14)',
                },
              ]}>
              <Text
                numberOfLines={1}
                style={[
                  styles.badgeText,
                  { color: badge2.color || '#6fc6e0' },
                ]}>
                {badge2.label}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </Pressable>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  avatarWrap: {
    marginRight: 13,
    marginTop: 2,
  },
  avatarCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImage: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(255, 255, 255, 0.05)',
  },
  avatarLetter: {
    fontSize: 18,
    fontWeight: '800',
  },
  contentCol: {
    flex: 1,
    justifyContent: 'center',
  },
  line1: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  title: {
    flex: 1,
    fontSize: 15,
    fontWeight: '700',
    letterSpacing: -0.2,
    marginRight: 8,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  metaText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
  line2: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 3,
  },
  subtitle: {
    flex: 1,
    fontSize: 13.5,
    fontWeight: '500',
    marginRight: 8,
  },
  starBtn: {
    padding: 2,
  },
  line3: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  snippet: {
    flexShrink: 1,
    fontSize: 12.5,
    fontWeight: '400',
  },
  badgePill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 4,
    alignSelf: 'center',
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
