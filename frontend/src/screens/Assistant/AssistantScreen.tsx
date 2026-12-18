import React, {useEffect, useRef, useState} from 'react';
import {Animated, Easing, FlatList, Pressable, View} from 'react-native';
import {Icon, Surface, Text, TextInput, useTheme} from 'react-native-paper';
import {DrawerNavigationProp} from '@react-navigation/drawer';
import {useNavigation} from '@react-navigation/native';
import {DrawerParamList} from '@app-types/navigation';
import {assistantService, AssistantMessage} from '@api/services/assistantService';
import {extractErrorMessage} from '@api/client';
import {useAuthStore} from '@store/authStore';
import {radii, spacing} from '@theme/theme';
import {s} from './AssistantScreen.styles';

type Nav = DrawerNavigationProp<DrawerParamList, 'Assistant'>;
const SUGGESTIONS = [
  'Quel est le niveau de mon stock ?',
  'Comment améliorer mes ventes ?',
  'Quels risques traiter en priorité ?',
];

export function AssistantScreen() {
  const navigation = useNavigation<Nav>();
  const theme = useTheme();
  const user = useAuthStore(state => state.user);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const listRef = useRef<FlatList>(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 260,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [fadeAnim, messages.length]);

  const send = async (text = question) => {
    const clean = text.trim();
    if (!clean || sending) return;

    const history = messages.slice(-8).map(message => ({
      role: message.role,
      content: message.content,
    }));
    const userMessage: AssistantMessage = {role: 'USER', content: clean};
    setMessages(items => [...items, userMessage]);
    setQuestion('');
    setError(null);
    setSending(true);

    try {
      const response = await assistantService.chat({
        question: clean,
        history,
      });
      setMessages(items => [...items, {role: 'ASSISTANT', content: response.answer}]);
    } catch (err) {
      setError(extractErrorMessage(err, 'Assistant indisponible pour le moment.'));
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    setMessages([]);
    setError(null);
  };

  return (
    <Animated.View style={[styles.root, {backgroundColor: theme.colors.background, opacity: fadeAnim}]}>
      <View style={[styles.header, {backgroundColor: theme.colors.background, borderBottomColor: theme.colors.outline}]}>
        <View style={styles.titleRow}>
          <Pressable
            onPress={() => navigation.navigate('Dashboard')}
            accessibilityRole="button"
            accessibilityLabel="Retour"
            style={({pressed}) => [styles.backButton, {backgroundColor: theme.colors.surfaceVariant}, pressed && {opacity: 0.7}]}>
            <Icon source="arrow-left" size={20} color={theme.colors.onSurface} />
          </Pressable>
          <View style={styles.botIcon}>
            <Icon source="robot-outline" size={24} color="#6fc6e0" />
          </View>
          <View style={{flex: 1}}>
            <Text variant="titleLarge" style={[styles.title, {color: theme.colors.onSurface}]}>Assistant IA</Text>
            <Text style={[styles.subtitle, {color: theme.colors.onSurfaceVariant}]}>Votre copilote de gestion</Text>
          </View>
          <Pressable onPress={reset} style={styles.newButton}>
            <Icon source="plus" size={18} color="#6fc6e0" />
            <Text style={styles.newText}>Nouveau</Text>
          </Pressable>
        </View>

        <View style={styles.scopeBadge}>
          <Icon source="shield-check-outline" size={15} color="#6fc6e0" />
          <Text style={styles.scopeText}>Vos données restent dans votre entreprise</Text>
        </View>
      </View>

      {messages.length === 0 ? (
        <View style={styles.empty}>
          <Surface style={[styles.welcome, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
            <View style={styles.welcomeHeader}>
              <View style={styles.welcomeIcon}>
                <Icon source="chart-timeline-variant-shimmer" size={30} color="#00D2FF" />
              </View>
              <Text variant="titleLarge" style={styles.welcomeTitle}>Bonjour, {user?.first_name || user?.username}.</Text>
            </View>

            <Text style={[styles.welcomeText, {color: theme.colors.onSurfaceVariant}]}>Je peux analyser votre stock, vos ventes et vos encaissements pour vous proposer des pistes concrètes. Je ne modifie jamais vos données.</Text>

            <View style={styles.suggestions}>
              {SUGGESTIONS.map(item => (
                <Pressable key={item} onPress={() => send(item)} style={styles.suggestion}>
                  <Text style={styles.suggestionText}>{item}</Text>
                  <Icon source="arrow-top-right" size={15} color="#6fc6e0" />
                </Pressable>
              ))}
            </View>
          </Surface>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(_, index) => String(index)}
          contentContainerStyle={styles.messages}
          onContentSizeChange={() => listRef.current?.scrollToEnd({animated: true})}
          renderItem={({item, index}) => (
            <MessageBubble item={item} index={index} animateText={item.role === 'ASSISTANT' && index === messages.length - 1} />
          )}
          ListFooterComponent={sending ? <TypingIndicator /> : null}
        />
      )}

      {error ? <Text style={styles.error}>{error}</Text> : null}

      <View style={[styles.composer, {backgroundColor: theme.colors.surface, borderTopColor: theme.colors.outline}]}>
        <TextInput
          mode="outlined"
          value={question}
          onChangeText={setQuestion}
          placeholder="Posez une question sur votre entreprise..."
          multiline
          disabled={sending}
          style={styles.input}
          contentStyle={styles.inputContent}
          outlineStyle={styles.inputOutline}
          right={
            <TextInput.Icon
              icon="send"
              disabled={!question.trim() || sending}
              color={!question.trim() || sending ? theme.colors.onSurfaceVariant : '#6fc6e0'}
              onPress={() => send()}
            />
          }
        />
        <Text style={[styles.hint, {color: theme.colors.onSurfaceVariant}]}>Contexte : Votre entreprise · aucune action n’est exécutée</Text>
      </View>
    </Animated.View>
  );
}

function TypingIndicator() {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];

  useEffect(() => {
    const animations = dots.map((dot, index) =>
      Animated.loop(
        Animated.sequence([
          Animated.timing(dot, {toValue: 1, duration: 420, delay: index * 110, easing: Easing.out(Easing.quad), useNativeDriver: true}),
          Animated.timing(dot, {toValue: 0.45, duration: 420, easing: Easing.in(Easing.quad), useNativeDriver: true}),
        ])
      )
    );

    animations.forEach(animation => animation.start());
    return () => animations.forEach(animation => animation.stop());
  }, [dots]);

  return (
    <View style={styles.typingWrap}>
      <View style={styles.typingBubble}>
        {dots.map((dot, index) => (
          <Animated.View
            key={index}
            style={{
              width: 7,
              height: 7,
              borderRadius: 999,
              backgroundColor: '#6fc6e0',
              opacity: dot,
              transform: [{scale: dot}],
              marginHorizontal: 3,
            }}
          />
        ))}
      </View>
    </View>
  );
}

function MessageBubble({item, index, animateText}: {item: AssistantMessage; index: number; animateText: boolean}) {
  const theme = useTheme();
  const isUser = item.role === 'USER';
  const opacity = useRef(new Animated.Value(0)).current;
  const translateX = useRef(new Animated.Value(isUser ? 18 : -18)).current;
  const scale = useRef(new Animated.Value(0.96)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 260,
        delay: Math.min(index * 35, 180),
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.spring(translateX, {
        toValue: 0,
        friction: 8,
        tension: 65,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 8,
        tension: 70,
        useNativeDriver: true,
      }),
    ]).start();
  }, [index, opacity, scale, translateX]);

  return (
    <Animated.View style={[styles.bubbleRow, isUser && styles.mine, {opacity, transform: [{translateX}, {scale}]}]}>
      <Animated.View
        style={[
          styles.bubble,
          {
            backgroundColor: isUser ? '#0A3D32' : theme.colors.surface,
            borderColor: isUser ? '#0F6A59' : theme.colors.outline,
          },
        ]}
      >
        {isUser ? (
          <Text selectable style={[styles.messageText, {color: '#EAFBF5'}]}>{item.content}</Text>
        ) : (
          <AnimatedMarkdownMessage
            content={item.content}
            animate={animateText}
            color={theme.colors.onSurface}
            mutedColor={theme.colors.onSurfaceVariant}
          />
        )}
      </Animated.View>
    </Animated.View>
  );
}

function AnimatedMarkdownMessage({
  content,
  animate,
  color,
  mutedColor,
}: {
  content: string;
  animate: boolean;
  color: string;
  mutedColor: string;
}) {
  const [visibleLength, setVisibleLength] = useState(animate ? 0 : content.length);

  useEffect(() => {
    if (!animate) {
      setVisibleLength(content.length);
      return;
    }

    setVisibleLength(0);
    const interval = setInterval(() => {
      setVisibleLength(current => {
        const next = Math.min(current + 2, content.length);
        if (next >= content.length) clearInterval(interval);
        return next;
      });
    }, 14);

    return () => clearInterval(interval);
  }, [animate, content]);

  return (
    <MarkdownMessage
      content={content.slice(0, visibleLength)}
      color={color}
      mutedColor={mutedColor}
    />
  );
}

function MarkdownMessage({content, color, mutedColor}: {content: string; color: string; mutedColor: string}) {
  const lines = content.replace(/\r\n/g, '\n').split('\n');
  const blocks: React.ReactNode[] = [];
  let paragraph: string[] = [];
  let codeLines: string[] = [];
  let inCode = false;

  const flushParagraph = () => {
    if (paragraph.length === 0) return;
    blocks.push(
      <Text key={`paragraph-${blocks.length}`} selectable style={[styles.markdownText, {color}]}>
        {renderInlineMarkdown(paragraph.join(' '), color)}
      </Text>,
    );
    paragraph = [];
  };

  const flushCode = () => {
    if (codeLines.length === 0) return;
    blocks.push(
      <View key={`code-${blocks.length}`} style={styles.codeBlock}>
        <Text selectable style={styles.codeText}>{codeLines.join('\n')}</Text>
      </View>,
    );
    codeLines = [];
  };

  lines.forEach(line => {
    if (line.trim().startsWith('```')) {
      if (inCode) flushCode();
      else flushParagraph();
      inCode = !inCode;
      return;
    }

    if (inCode) {
      codeLines.push(line);
      return;
    }

    if (!line.trim()) {
      flushParagraph();
      return;
    }

    const heading = line.match(/^(#{1,3})\s+(.+)$/);
    if (heading) {
      flushParagraph();
      blocks.push(
        <Text key={`heading-${blocks.length}`} selectable style={[styles.markdownHeading, {color}]}>
          {renderInlineMarkdown(heading[2], color)}
        </Text>,
      );
      return;
    }

    const bullet = line.match(/^\s*[-*]\s+(.+)$/);
    const numbered = line.match(/^\s*\d+[.)]\s+(.+)$/);
    if (bullet || numbered) {
      flushParagraph();
      blocks.push(
        <View key={`list-${blocks.length}`} style={styles.markdownListRow}>
          <Text style={[styles.markdownBullet, {color: '#6fc6e0'}]}>{numbered ? '•' : '•'}</Text>
          <Text selectable style={[styles.markdownText, styles.markdownListText, {color}]}>
            {renderInlineMarkdown((bullet || numbered)?.[1] || '', color)}
          </Text>
        </View>,
      );
      return;
    }

    paragraph.push(line.trim());
  });

  if (inCode) flushCode();
  flushParagraph();

  return <View style={styles.markdownRoot}>{blocks.length ? blocks : <Text style={{color: mutedColor}}>{content}</Text>}</View>;
}

function renderInlineMarkdown(value: string, color: string): React.ReactNode {
  const parts = value.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^*]+\*|_[^_]+_|`[^`]+`)/g);
  return parts.map((part, index) => {
    if (!part) return null;
    if ((part.startsWith('**') && part.endsWith('**')) || (part.startsWith('__') && part.endsWith('__'))) {
      return <Text key={index} style={{fontWeight: '800', color}}>{part.slice(2, -2)}</Text>;
    }
    if ((part.startsWith('*') && part.endsWith('*')) || (part.startsWith('_') && part.endsWith('_'))) {
      return <Text key={index} style={{fontStyle: 'italic', color}}>{part.slice(1, -1)}</Text>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <Text key={index} style={styles.inlineCode}>{part.slice(1, -1)}</Text>;
    }
    return <Text key={index} style={{color}}>{part}</Text>;
  });
}

const styles = s;
