import React, {useCallback, useState} from 'react';
import {Platform, ScrollView, StyleSheet, View} from 'react-native';
import {Button, Icon, Surface, Text, useTheme} from 'react-native-paper';
import {RouteProp, useFocusEffect, useNavigation, useRoute} from '@react-navigation/native';
import {InvoicesStackParamList} from '@app-types/navigation';
import {factureClientService, factureFournisseurService} from '@api/services/factureService';
import {FactureClient, FactureFournisseur} from '@app-types/models';
import {ModernHeader} from '@components/ModernHeader';
import {LoadingScreen} from '@components/LoadingScreen';
import {ErrorState} from '@components/ErrorState';
import {formatDate} from '@utils/formatters';
import {radii, spacing} from '@theme/theme';
import {useBrandingStore} from '@store/brandingStore';
import {formatMoney} from '@utils/currency';
import {appConfig} from '@config/appConfig';
import {notifyInfo} from '@utils/notifications';

type InvoiceRoute = RouteProp<InvoicesStackParamList, 'InvoiceDetail'>;

export function InvoiceDetailScreen() {
  const navigation = useNavigation();
  const route = useRoute<InvoiceRoute>();
  const theme = useTheme();
  const branding = useBrandingStore(s => s.branding);
  const [invoice, setInvoice] = useState<FactureClient | FactureFournisseur | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(false);
    try {
      const data = route.params.invoiceType === 'client'
        ? await factureClientService.get(route.params.invoiceId)
        : await factureFournisseurService.get(route.params.invoiceId);
      setInvoice(data);
    } catch {
      setError(true);
    } finally {
      setLoading(false);
    }
  }, [route.params.invoiceId, route.params.invoiceType]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (loading) return <LoadingScreen label="Chargement de la facture..." />;
  if (error || !invoice) return <ErrorState onRetry={load} />;

  const partnerName = 'client_name' in invoice ? invoice.client_name : invoice.supplier_name;
  const partnerLabel = 'client_name' in invoice ? 'Client' : 'Fournisseur';
  const statusColor = invoice.is_paid ? '#00B879' : '#E5484D';

  const printInvoice = () => {
    const money = formatMoney(invoice.amount);
    const escape = (value: string) => value.replace(/[&<>"']/g, char => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#039;'}[char] || char));
    const documentHtml = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Reçu ${escape(invoice.ref || invoice.order_num)}</title><style>body{font-family:Arial,sans-serif;color:#172033;margin:48px;max-width:760px}header{display:flex;justify-content:space-between;border-bottom:3px solid #00a878;padding-bottom:22px}.brand{font-size:25px;font-weight:800}.label{color:#64748b;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase}.amount{background:#073b32;color:#fff;border-radius:14px;padding:24px;margin:28px 0;font-size:30px;font-weight:800}.grid{display:grid;grid-template-columns:1fr 1fr;gap:16px}.card{padding:16px;border:1px solid #d9e2ec;border-radius:10px}.row{display:flex;justify-content:space-between;border-bottom:1px solid #e9eef3;padding:12px 0}.footer{margin-top:42px;padding-top:16px;border-top:1px solid #d9e2ec;color:#64748b;font-size:12px}@media print{body{margin:22px}}</style></head><body><header><div><div class="brand">${escape(branding.companyName || appConfig.defaultAppName)}</div><div class="label">Reçu de facturation</div></div><div style="text-align:right"><div class="label">Référence</div><strong>${escape(invoice.ref || invoice.order_num)}</strong><br><span>${escape(formatDate(invoice.date))}</span></div></header><div class="amount"><div class="label" style="color:#b7e8d8">Montant total</div>${money}</div><div class="grid"><section class="card"><div class="label">${partnerLabel}</div><strong>${escape(partnerName || 'Non renseigné')}</strong></section><section class="card"><div class="label">Statut de règlement</div><strong>${invoice.is_paid ? 'Payée' : 'À régler'}</strong></section></div><section class="card" style="margin-top:16px"><div class="row"><span>Commande associée</span><strong>${escape(invoice.order_num)}</strong></div><div class="row"><span>Date d'émission</span><strong>${escape(formatDate(invoice.date))}</strong></div><div class="row"><span>Mode</span><strong>${'client_name' in invoice ? 'Vente client' : 'Achat fournisseur'}</strong></div></section>${invoice.description ? `<section class="card" style="margin-top:16px"><div class="label">Note</div><p>${escape(invoice.description)}</p></section>` : ''}<div class="footer">Document généré le ${escape(formatDate(new Date().toISOString()))} · ${escape(branding.companyName || appConfig.defaultAppName)}</div><script>window.onload=()=>window.print()</script></body></html>`;
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      const receiptWindow = window.open('', '_blank', 'noopener,noreferrer');
      if (receiptWindow) { receiptWindow.document.write(documentHtml); receiptWindow.document.close(); return; }
    }
    notifyInfo('Reçu prêt à imprimer', 'Sur mobile, utilisez l’action d’impression du système pour enregistrer ce reçu au format PDF.');
  };

  return (
    <View style={[styles.root, {backgroundColor: theme.colors.background}]}>
      <ModernHeader showBack onBack={() => route.params.returnToSearch ? navigation.getParent()?.navigate('GlobalSearch' as never) : navigation.goBack()} title="Détail de la facture" />
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.titleRow}>
          <View style={styles.titleBlock}>
            <Text variant="labelLarge" style={{color: theme.colors.primary}}>FACTURE</Text>
            <Text variant="headlineSmall" style={styles.title}>{invoice.ref || invoice.order_num}</Text>
            <Text variant="bodySmall" style={{color: theme.colors.onSurfaceVariant}}>Émise le {formatDate(invoice.date)}</Text>
          </View>
          <View style={[styles.statusBadge, {backgroundColor: `${statusColor}18`, borderColor: `${statusColor}55`}]}>
            <Icon source={invoice.is_paid ? 'check-circle-outline' : 'clock-outline'} size={16} color={statusColor} />
            <Text style={{color: statusColor, fontWeight: '800'}}>{invoice.is_paid ? 'PAYÉE' : 'À RÉGLER'}</Text>
          </View>
        </View>

        <Surface style={[styles.amountCard, {backgroundColor: theme.colors.primary}]} elevation={0}>
          <Text style={[styles.amountLabel, {color: theme.colors.onPrimary}]}>MONTANT TOTAL</Text>
          <Text style={[styles.amount, {color: theme.colors.onPrimary}]}>{formatMoney(invoice.amount, branding.currency)}</Text>
          <Text style={[styles.amountMeta, {color: theme.colors.onPrimary}]}>Commande {invoice.order_num}</Text>
        </Surface>

        <Surface style={[styles.section, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
          <Text variant="titleMedium" style={styles.sectionTitle}>Informations commerciales</Text>
          <InfoRow label={partnerLabel} value={partnerName || 'Non renseigné'} />
          <InfoRow label="Référence" value={invoice.ref || 'Non renseignée'} />
          <InfoRow label="Commande associée" value={invoice.order_num} />
          <InfoRow label="Date d'émission" value={formatDate(invoice.date)} />
        </Surface>

        {invoice.description ? (
          <Surface style={[styles.section, {backgroundColor: theme.colors.surface, borderColor: theme.colors.outline}]} elevation={0}>
            <Text variant="titleMedium" style={styles.sectionTitle}>Notes</Text>
            <Text style={{color: theme.colors.onSurfaceVariant, lineHeight: 21}}>{invoice.description}</Text>
          </Surface>
        ) : null}

        <Button mode="contained" icon="file-pdf-box" onPress={printInvoice} style={styles.primaryAction} contentStyle={styles.actionContent}>Générer le reçu PDF</Button>
        <Button mode="outlined" icon="arrow-left" onPress={() => navigation.goBack()} contentStyle={styles.actionContent}>Retour aux factures</Button>
      </ScrollView>
    </View>
  );
}

function InfoRow({label, value}: {label: string; value: string}) {
  const theme = useTheme();
  return <View style={styles.infoRow}><Text style={{color: theme.colors.onSurfaceVariant}}>{label}</Text><Text style={styles.infoValue}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  root: {flex: 1}, content: {padding: spacing.md, paddingBottom: spacing.xl},
  titleRow: {flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.lg},
  titleBlock: {flex: 1}, title: {fontWeight: '900', marginTop: 2},
  statusBadge: {flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 9, paddingVertical: 6, borderRadius: radii.md, borderWidth: 1},
  amountCard: {borderRadius: radii.lg, padding: spacing.lg, marginBottom: spacing.md},
  amountLabel: {color: 'rgba(255,255,255,0.72)', fontSize: 11, fontWeight: '800', letterSpacing: 1},
  amount: {color: '#FFFFFF', fontSize: 30, fontWeight: '900', marginTop: 5}, amountMeta: {color: 'rgba(255,255,255,0.72)', marginTop: spacing.sm},
  section: {borderRadius: radii.lg, borderWidth: 1, padding: spacing.md, marginBottom: spacing.md}, sectionTitle: {fontWeight: '800', marginBottom: spacing.sm},
  infoRow: {flexDirection: 'row', justifyContent: 'space-between', gap: spacing.md, paddingVertical: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: '#CBD5E1'}, infoValue: {fontWeight: '700', textAlign: 'right', flex: 1},
  primaryAction: {marginTop: spacing.sm, marginBottom: spacing.sm}, actionContent: {minHeight: 48},
});
