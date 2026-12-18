/**
 * AssistantScreen.styles.ts
 * Design de l'écran assistant IA (chat).
 */
import {StyleSheet} from 'react-native';
import {spacing, radii} from '@theme/theme';

export const s = StyleSheet.create<any>({
  root: {flex: 1},

  // ── Header ────────────────────────────────────────────────
  header: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  titleRow: {flexDirection: 'row', alignItems: 'center', gap: spacing.sm},
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  botIcon: {
    width: 46,
    height: 46,
    borderRadius: 16,
    backgroundColor: 'rgba(0,229,153,.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,229,153,.25)',
  },
  title: {fontWeight: '900', letterSpacing: -0.3},
  subtitle: {fontSize: 12, marginTop: 3},
  newButton: {
    flexDirection: 'row',
    gap: 3,
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 999,
    backgroundColor: 'rgba(0,229,153,.08)',
  },
  newText: {color: '#6fc6e0', fontWeight: '800', fontSize: 12},

  // ── Scope badge ───────────────────────────────────────────
  scopeBadge: {
    flexDirection: 'row',
    gap: 6,
    alignSelf: 'flex-start',
    marginTop: spacing.sm,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: 'rgba(0,229,153,.08)',
  },
  scopeText: {color: '#6fc6e0', fontWeight: '700', fontSize: 11},
  scopeButton: {marginTop: 12, alignSelf: 'flex-start'},

  // ── Empty / Welcome ───────────────────────────────────────
  empty: {flex: 1, justifyContent: 'center', paddingHorizontal: spacing.md, paddingVertical: spacing.lg},
  welcome: {
    borderRadius: radii.xl,
    borderWidth: 1,
    padding: spacing.lg,
    backgroundColor: 'rgba(255,255,255,0.035)',
  },
  welcomeHeader: {flexDirection: 'row', alignItems: 'center', gap: spacing.md},
  welcomeIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,210,255,.12)',
  },
  welcomeTitle: {fontWeight: '900', flexShrink: 1},
  welcomeText: {lineHeight: 21, marginTop: 16},
  suggestions: {gap: spacing.sm, marginTop: spacing.lg},
  suggestion: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: radii.md,
    backgroundColor: 'rgba(0,229,153,.07)',
    borderWidth: 1,
    borderColor: 'rgba(0,229,153,.12)',
  },
  suggestionText: {color: '#6fc6e0', fontWeight: '700', fontSize: 12, flex: 1, marginRight: 8},

  // ── Messages ──────────────────────────────────────────────
  messages: {padding: spacing.md, gap: 10, paddingBottom: 18},
  bubbleRow: {flexDirection: 'row'},
  mine: {justifyContent: 'flex-end'},
  bubble: {
    maxWidth: '88%',
    borderWidth: 1,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  messageText: {lineHeight: 22, fontSize: 14},

  // ── Markdown rendering ────────────────────────────────────
  markdownRoot: {gap: 10},
  markdownText: {fontSize: 14, lineHeight: 22},
  markdownHeading: {fontSize: 16, lineHeight: 23, fontWeight: '900', marginTop: 2},
  markdownListRow: {flexDirection: 'row', alignItems: 'flex-start'},
  markdownBullet: {fontSize: 17, lineHeight: 21, width: 18, fontWeight: '900'},
  markdownListText: {flex: 1},
  inlineCode: {
    fontFamily: 'monospace',
    fontSize: 13,
    color: '#00D2FF',
    backgroundColor: 'rgba(0,210,255,.10)',
  },
  codeBlock: {
    backgroundColor: 'rgba(2, 6, 23, .88)',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(0,210,255,.24)',
    padding: 12,
    marginVertical: 3,
  },
  codeText: {fontFamily: 'monospace', fontSize: 12, lineHeight: 19, color: '#B9F6FF'},

  // ── Typing indicator ──────────────────────────────────────
  typingWrap: {alignItems: 'flex-start', paddingVertical: 4},
  typingBubble: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: 'rgba(0,229,153,.18)',
    backgroundColor: 'rgba(0,229,153,.06)',
  },

  // ── Composer (zone de saisie) ─────────────────────────────
  composer: {
    paddingHorizontal: spacing.md,
    paddingTop: 10,
    paddingBottom: spacing.md,
    borderTopWidth: 1,
  },
  input: {maxHeight: 120, borderRadius: 18},
  inputContent: {fontSize: 15, lineHeight: 22},
  inputOutline: {borderRadius: 18},
  hint: {fontSize: 10, marginTop: 8, textAlign: 'center'},
  error: {
    color: '#FF4757',
    paddingHorizontal: spacing.md,
    paddingBottom: 4,
    fontSize: 12,
    textAlign: 'center',
  },
});
