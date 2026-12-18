import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  ScrollView,
  StyleSheet,
  View,
  Pressable,
  Animated,
  Easing,
  LayoutAnimation,
  Platform,
  UIManager,
} from 'react-native';
import {Button, Text, useTheme, ActivityIndicator} from 'react-native-paper';
import {useNavigation} from '@react-navigation/native';
import {NativeStackNavigationProp} from '@react-navigation/native-stack';
import {useSafeAreaInsets} from 'react-native-safe-area-context';
import {AuthStackParamList} from '@app-types/navigation';
import {radii, spacing} from '@theme/theme';
import {useBrandingStore} from '@store/brandingStore';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

type Nav = NativeStackNavigationProp<AuthStackParamList, 'AppOverview'>;

interface SectionItem {
  label: string;
  text: string;
}

interface Section {
  id: string;
  number: string;
  title: string;
  paragraphs?: string[];
  items?: SectionItem[];
  highlight?: boolean;
}

const SECTIONS: Section[] = [
  {
    id: 'overview',
    number: '1',
    title: 'Présentation générale',
    paragraphs: [
      'Cette application rassemble les outils nécessaires au suivi des produits, des stocks et des opérations commerciales d’une entreprise. Elle a été conçue pour offrir un espace de travail organisé, dans lequel chaque activité dispose de sa propre structure et de ses propres règles de gestion.',
      'L’accès aux différents modules dépend des droits attribués au compte utilisateur ainsi que de la configuration définie par l’entreprise. Un administrateur peut ainsi ouvrir ou restreindre l’accès à certaines fonctionnalités selon les responsabilités de chacun.',
    ],
  },
  {
    id: 'modules',
    number: '2',
    title: 'Modules disponibles',
    paragraphs: [
      'Les fonctionnalités de l’application sont regroupées par domaine d’activité. Chaque module couvre un périmètre précis et peut être utilisé indépendamment des autres, selon les besoins de l’entreprise.',
    ],
    items: [
      {
        label: 'Produits et catalogue',
        text: 'Centralisation des produits, des catégories, des références et des informations de prix. Ce module permet de retrouver rapidement un article et de conserver une description fiable de chaque référence.',
      },
      {
        label: 'Stocks et entrepôts',
        text: 'Suivi des quantités par entrepôt et par emplacement. Les entrées, sorties, transferts et ajustements y sont enregistrés afin de conserver une trace complète des mouvements.',
      },
      {
        label: 'Inventaires et alertes',
        text: 'Préparation des comptages, comparaison entre le stock observé et le stock enregistré, et identification des articles nécessitant une vérification particulière.',
      },
      {
        label: 'Achats et ventes',
        text: 'Organisation des commandes clients et fournisseurs, suivi de leur avancement et conservation des informations utiles au traitement des opérations.',
      },
      {
        label: 'Factures et livraisons',
        text: 'Préparation des documents de vente et d’achat ainsi que des bons de livraison associés, afin de faciliter le suivi administratif.',
      },
      {
        label: 'Clients, fournisseurs et équipe',
        text: 'Regroupement des contacts dans un même espace et attribution, à chaque vendeur, d’un accès adapté à ses responsabilités.',
      },
      {
        label: 'Vitrine de l’entreprise',
        text: 'Présentation de l’activité et des coordonnées au public depuis une vitrine configurable, lorsque cette fonctionnalité est activée.',
      },
      {
        label: 'Tableau de bord et historique',
        text: 'Consultation des indicateurs disponibles et reconstitution des opérations passées pour mieux comprendre l’activité de l’espace.',
      },
    ],
  },
  {
    id: 'steps',
    number: '3',
    title: 'Premiers pas',
    paragraphs: [
      'La mise en route de l’espace suit une progression simple, pensée pour être réalisée dans l’ordre.',
    ],
    items: [
      {
        label: 'Étape 1',
        text: 'Créer le compte entreprise et renseigner les informations de base relatives à l’administrateur et à la société.',
      },
      {
        label: 'Étape 2',
        text: 'Ajouter les produits, les contacts et les premiers niveaux de stock afin de disposer d’une base de travail exploitable.',
      },
      {
        label: 'Étape 3',
        text: 'Enregistrer les mouvements courants et suivre les achats, les ventes et les inventaires au fil de l’activité.',
      },
    ],
  },
  {
    id: 'security',
    number: '4',
    title: 'Organisation des accès et sécurité',
    highlight: true,
    paragraphs: [
      'Les comptes et les autorisations permettent de faire travailler plusieurs personnes au sein d’un même espace, chacune avec un périmètre défini. La vérification en deux étapes peut renforcer la protection du compte lorsqu’elle est activée.',
      'Il est recommandé de vérifier régulièrement les droits attribués et de retirer les accès devenus inutiles, afin de conserver une maîtrise claire des utilisateurs autorisés.',
    ],
  },
];

const APP_VERSION = '1.0.0';

export function AppOverviewScreen() {
  const appName = useBrandingStore(state => state.branding.appName);
  const navigation = useNavigation<Nav>();
  const insets = useSafeAreaInsets();
  const theme = useTheme();

  const [loading, setLoading] = useState(true);
  const [expandedModules, setExpandedModules] = useState(false);
  const [activeSection, setActiveSection] = useState<string>('overview');

  const scrollRef = useRef<ScrollView>(null);
  const sectionPositions = useRef<Record<string, number>>({});
  const fadeIn = useRef(new Animated.Value(0)).current;
  const scrollProgress = useRef(new Animated.Value(0)).current;

  /* Chargement initial (skeleton → contenu) */
  useEffect(() => {
    const t = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(t);
  }, []);

  /* Animation d'entrée */
  useEffect(() => {
    if (!loading) {
      Animated.timing(fadeIn, {
        toValue: 1,
        duration: 400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    }
  }, [loading, fadeIn]);

  /* Sommaire cliquable */
  const scrollToSection = useCallback((id: string) => {
    const y = sectionPositions.current[id];
    if (y !== undefined) {
      scrollRef.current?.scrollTo({y: Math.max(0, y - 24), animated: true});
    }
  }, []);

  /* Repère de progression + section active */
  const onScroll = useCallback(
    (e: any) => {
      const {contentOffset, contentSize, layoutMeasurement} = e.nativeEvent;
      const maxScroll = contentSize.height - layoutMeasurement.height;
      const ratio = maxScroll > 0 ? contentOffset.y / maxScroll : 0;
      scrollProgress.setValue(Math.min(1, Math.max(0, ratio)));

      const y = contentOffset.y + 100;
      let current = SECTIONS[0].id;
      for (const s of SECTIONS) {
        const pos = sectionPositions.current[s.id];
        if (pos !== undefined && pos <= y) current = s.id;
      }
      setActiveSection(current);
    },
    [scrollProgress],
  );

  /* Regroupement des modules : 2 groupes de 4 */
  const groupedModules = useMemo(() => {
    const modules = SECTIONS.find(s => s.id === 'modules')?.items ?? [];
    return [modules.slice(0, 4), modules.slice(4)];
  }, []);

  const toggleModules = () => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setExpandedModules(v => !v);
  };

  /* Barre de progression (0 → 100%) */
  const progressWidth = scrollProgress.interpolate({
    inputRange: [0, 1],
    outputRange: ['0%', '100%'],
  });

  /* -------- Skeleton -------- */
  if (loading) {
    return (
      <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
        <View style={[styles.page, {paddingTop: insets.top + spacing.md}]}>
          <View style={[styles.skeletonKicker, {backgroundColor: theme.colors.surfaceVariant}]} />
          <View style={[styles.skeletonTitle, {backgroundColor: theme.colors.surfaceVariant}]} />
          <View style={[styles.skeletonLine, {backgroundColor: theme.colors.surfaceVariant}]} />
          <View style={[styles.skeletonLine, {backgroundColor: theme.colors.surfaceVariant, width: '80%'}]} />
          <View style={{height: spacing.xl}} />
          {[1, 2, 3].map(i => (
            <View key={i} style={styles.skeletonSection}>
              <View style={[styles.skeletonLine, {backgroundColor: theme.colors.surfaceVariant, width: '30%'}]} />
              <View style={[styles.skeletonLine, {backgroundColor: theme.colors.surfaceVariant, width: '60%'}]} />
              <View style={[styles.skeletonLine, {backgroundColor: theme.colors.surfaceVariant}]} />
              <View style={[styles.skeletonLine, {backgroundColor: theme.colors.surfaceVariant, width: '70%'}]} />
            </View>
          ))}
        </View>
        <View style={[styles.loadingOverlay]}>
          <ActivityIndicator color={theme.colors.primary} />
        </View>
      </View>
    );
  }

  /* -------- Contenu -------- */
  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      {/* Barre de progression de scroll */}
      <View style={[styles.progressTrack, {paddingTop: insets.top}]}>
        <Animated.View
          style={[styles.progressFill, {width: progressWidth, backgroundColor: theme.colors.primary}]}
        />
      </View>

      <ScrollView
        ref={scrollRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentContainerStyle={[
          styles.content,
          {paddingTop: insets.top + spacing.md, paddingBottom: insets.bottom + 120},
        ]}
        showsVerticalScrollIndicator={false}
      >
        <Animated.View style={[styles.page, {opacity: fadeIn}]}>
          {/* ---------- En-tête de marque ---------- */}
          <View style={styles.brandHeader}>
            <View style={[styles.brandMark, {backgroundColor: theme.colors.primary}]}>
              <Text style={[styles.brandMarkText, {color: theme.colors.onPrimary}]}>
                {appName.charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{flex: 1}}>
              <Text style={[styles.brandName, {color: theme.colors.onSurface}]}>
                {appName}
              </Text>
              <Text style={[styles.brandMeta, {color: theme.colors.onSurfaceVariant}]}>
                Document de présentation · v{APP_VERSION}
              </Text>
            </View>
          </View>

          {/* ---------- Titre + lead ---------- */}
          <Text style={[styles.kicker, {color: theme.colors.primary}]}>
            DOCUMENT DE PRÉSENTATION
          </Text>
          <Text variant="headlineMedium" style={[styles.title, {color: theme.colors.onSurface}]}>
            Présentation de l’application de gestion de stock
          </Text>
          <Text style={[styles.lead, {color: theme.colors.onSurfaceVariant}]}>
            Ce document décrit les fonctions proposées par l’application, leur organisation
            générale ainsi que les modalités d’accès aux différents modules. Il s’adresse aux
            administrateurs et aux utilisateurs souhaitant disposer d’une vue d’ensemble avant
            la création de leur espace.
          </Text>

          {/* ---------- Sommaire ---------- */}
          <View
            style={[
              styles.toc,
              {backgroundColor: theme.colors.surfaceVariant, borderColor: theme.colors.outline},
            ]}
          >
            <Text style={[styles.tocTitle, {color: theme.colors.onSurface}]}>SOMMAIRE</Text>
            {SECTIONS.map(s => {
              const active = activeSection === s.id;
              return (
                <Pressable
                  key={s.id}
                  onPress={() => scrollToSection(s.id)}
                  style={({pressed}) => [styles.tocRow, pressed && {opacity: 0.6}]}
                >
                  <Text
                    style={[
                      styles.tocNumber,
                      {color: active ? theme.colors.primary : theme.colors.onSurfaceVariant},
                    ]}
                  >
                    {s.number}.
                  </Text>
                  <Text
                    style={[
                      styles.tocLabel,
                      {
                        color: active ? theme.colors.primary : theme.colors.onSurface,
                        fontWeight: active ? '800' : '600',
                      },
                    ]}
                  >
                    {s.title}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.rule, {backgroundColor: theme.colors.outline}]} />

          {/* ---------- Sections ---------- */}
          {SECTIONS.map(section => (
            <View
              key={section.id}
              onLayout={e => {
                sectionPositions.current[section.id] = e.nativeEvent.layout.y;
              }}
              style={[
                styles.section,
                section.highlight && [
                  styles.sectionHighlight,
                  {backgroundColor: theme.colors.surfaceVariant},
                ],
              ]}
            >
              <Text style={[styles.sectionNumber, {color: theme.colors.primary}]}>
                {section.number}
              </Text>
              <Text
                variant="titleLarge"
                style={[styles.sectionTitle, {color: theme.colors.onSurface}]}
              >
                {section.title}
              </Text>

              {section.paragraphs?.map((p, i) => (
                <Text
                  key={i}
                  style={[styles.paragraph, {color: theme.colors.onSurfaceVariant}]}
                >
                  {p}
                </Text>
              ))}

              {/* Modules : regroupés en 2 groupes + « Voir tout » */}
              {section.id === 'modules' && (
                <>
                  {groupedModules.map((group, gi) => {
                    if (gi === 1 && !expandedModules) return null;
                    return (
                      <View key={gi}>
                        {group.map((item, i) => (
                          <View
                            key={i}
                            style={[
                              styles.item,
                              {borderLeftColor: `${theme.colors.primary}40`},
                            ]}
                          >
                            <Text
                              style={[styles.itemLabel, {color: theme.colors.onSurface}]}
                            >
                              {item.label}
                            </Text>
                            <Text
                              style={[
                                styles.itemText,
                                {color: theme.colors.onSurfaceVariant},
                              ]}
                            >
                              {item.text}
                            </Text>
                          </View>
                        ))}
                      </View>
                    );
                  })}

                  <Pressable
                    onPress={toggleModules}
                    style={({pressed}) => [
                      styles.toggleRow,
                      {borderColor: theme.colors.primary},
                      pressed && {opacity: 0.6},
                    ]}
                  >
                    <Text style={[styles.toggleText, {color: theme.colors.primary}]}>
                      {expandedModules
                        ? 'Réduire les modules'
                        : `Voir les ${groupedModules[1].length} autres modules`}
                    </Text>
                  </Pressable>
                </>
              )}

              {/* Autres listes (étapes, etc.) */}
              {section.id !== 'modules' &&
                section.items?.map((item, i) => (
                  <View
                    key={i}
                    style={[
                      styles.item,
                      {borderLeftColor: `${theme.colors.primary}40`},
                    ]}
                  >
                    <Text style={[styles.itemLabel, {color: theme.colors.onSurface}]}>
                      {item.label}
                    </Text>
                    <Text
                      style={[styles.itemText, {color: theme.colors.onSurfaceVariant}]}
                    >
                      {item.text}
                    </Text>
                  </View>
                ))}

              {/* Encadré « À retenir » sous la section 2 */}
              {section.id === 'modules' && (
                <View
                  style={[
                    styles.callout,
                    {
                      backgroundColor: `${theme.colors.primary}0F`,
                      borderColor: `${theme.colors.primary}30`,
                    },
                  ]}
                >
                  <Text style={[styles.calloutTitle, {color: theme.colors.primary}]}>
                    À retenir
                  </Text>
                  <Text
                    style={[styles.calloutText, {color: theme.colors.onSurfaceVariant}]}
                  >
                    Chaque module peut être activé ou désactivé indépendamment. Les accès sont
                    attribués par l’administrateur selon les responsabilités de chaque membre
                    de l’équipe.
                  </Text>
                </View>
              )}
            </View>
          ))}

          {/* ---------- Filet + conclusion ---------- */}
          <View style={[styles.rule, {backgroundColor: theme.colors.outline}]} />

          <Text
            variant="titleMedium"
            style={[styles.conclusionTitle, {color: theme.colors.onSurface}]}
          >
            Remarque
          </Text>
          <Text style={[styles.paragraph, {color: theme.colors.onSurfaceVariant}]}>
            Les fonctionnalités décrites dans ce document sont susceptibles d’évoluer. Les
            modules accessibles restent déterminés par les droits du compte et par la
            configuration retenue par l’entreprise.
          </Text>

          {/* ---------- Footer de marque ---------- */}
          <View style={[styles.footerBlock, {borderTopColor: theme.colors.outline}]}>
            <Text style={[styles.footerMeta, {color: theme.colors.onSurfaceVariant}]}>
              {appName} · v{APP_VERSION}
            </Text>
            <Text style={[styles.footerMeta, {color: theme.colors.onSurfaceVariant}]}>
              Mentions légales · Politique de confidentialité
            </Text>
          </View>
        </Animated.View>
      </ScrollView>

      {/* ---------- CTA sticky + lien connexion ---------- */}
      <View
        style={[
          styles.stickyBar,
          {
            backgroundColor: theme.colors.background,
            borderTopColor: theme.colors.outline,
            paddingBottom: Math.max(insets.bottom, spacing.sm),
          },
        ]}
      >
        <Button
          mode="contained"
          onPress={() => navigation.navigate('CompanyOnboarding')}
          style={styles.action}
          contentStyle={styles.actionContent}
        >
          Créer un compte entreprise
        </Button>
        <Pressable
          onPress={() => navigation.navigate('Login')}
          style={({pressed}) => [styles.loginLink, pressed && {opacity: 0.6}]}
        >
          <Text style={[styles.loginText, {color: theme.colors.onSurfaceVariant}]}>
            Déjà un compte ?{' '}
            <Text style={{color: theme.colors.primary, fontWeight: '800'}}>
              Se connecter
            </Text>
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {flex: 1},

  /* Barre de progression de scroll */
  progressTrack: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    backgroundColor: 'transparent',
  },
  progressFill: {
    height: 3,
  },

  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.lg,
  },
  page: {
    width: '100%',
    maxWidth: 680,
    alignSelf: 'center',
  },

  /* En-tête de marque */
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  brandMark: {
    width: 44,
    height: 44,
    borderRadius: radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandMarkText: {
    fontSize: 20,
    fontWeight: '900',
  },
  brandName: {
    fontSize: 16,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  brandMeta: {
    fontSize: 12,
    marginTop: 2,
  },

  /* En-tête de document */
  kicker: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1.4,
    marginBottom: spacing.sm,
  },
  title: {
    fontWeight: '800',
    letterSpacing: -0.4,
    lineHeight: 34,
  },
  lead: {
    fontSize: 15,
    lineHeight: 24,
    marginTop: spacing.md,
  },

  /* Sommaire */
  toc: {
    marginTop: spacing.xl,
    padding: spacing.md,
    borderRadius: radii.lg,
    borderWidth: 1,
  },
  tocTitle: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 1.2,
    marginBottom: spacing.sm,
  },
  tocRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingVertical: 8,
  },
  tocNumber: {
    fontSize: 13,
    fontWeight: '800',
    minWidth: 20,
  },
  tocLabel: {
    fontSize: 14,
    flex: 1,
  },

  /* Filets */
  rule: {
    height: StyleSheet.hairlineWidth,
    marginVertical: spacing.xl,
    opacity: 0.6,
  },

  /* Sections */
  section: {
    marginBottom: spacing.xl,
  },
  sectionHighlight: {
    padding: spacing.md,
    borderRadius: radii.lg,
    marginHorizontal: -spacing.md,
  },
  sectionNumber: {
    fontSize: 13,
    fontWeight: '800',
    letterSpacing: 1,
    marginBottom: spacing.xs,
  },
  sectionTitle: {
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: spacing.md,
  },
  paragraph: {
    fontSize: 15,
    lineHeight: 24,
    marginBottom: spacing.md,
    textAlign: 'justify',
  },

  /* Items */
  item: {
    marginBottom: spacing.md,
    paddingLeft: spacing.md,
    borderLeftWidth: 2,
  },
  itemLabel: {
    fontSize: 14,
    fontWeight: '800',
    marginBottom: 2,
  },
  itemText: {
    fontSize: 14,
    lineHeight: 22,
    textAlign: 'justify',
  },

  /* Toggle modules */
  toggleRow: {
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderRadius: radii.pill,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginBottom: spacing.md,
  },
  toggleText: {
    fontSize: 13,
    fontWeight: '800',
  },

  /* Callout « À retenir » */
  callout: {
    borderWidth: 1,
    borderRadius: radii.md,
    padding: spacing.md,
    marginTop: spacing.sm,
  },
  calloutTitle: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    marginBottom: 4,
  },
  calloutText: {
    fontSize: 13,
    lineHeight: 20,
  },

  /* Conclusion */
  conclusionTitle: {
    fontWeight: '800',
    marginBottom: spacing.sm,
  },

  /* Footer de marque */
  footerBlock: {
    borderTopWidth: StyleSheet.hairlineWidth,
    marginTop: spacing.xl,
    paddingTop: spacing.md,
    gap: 4,
  },
  footerMeta: {
    fontSize: 12,
    textAlign: 'center',
  },

  /* Sticky bar */
  stickyBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  action: {
    borderRadius: radii.md,
  },
  actionContent: {
    minHeight: 48,
  },
  loginLink: {
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  loginText: {
    fontSize: 13,
  },

  /* Skeleton */
  skeletonKicker: {width: 140, height: 12, borderRadius: 4, marginBottom: 12},
  skeletonTitle: {width: '85%', height: 28, borderRadius: 6, marginBottom: 16},
  skeletonLine: {width: '100%', height: 14, borderRadius: 4, marginBottom: 8},
  skeletonSection: {marginBottom: spacing.xl, gap: 6},
  loadingOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
  },
});