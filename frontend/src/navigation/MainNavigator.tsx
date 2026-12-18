import React from 'react';
import {createDrawerNavigator} from '@react-navigation/drawer';
import {DrawerParamList} from '@app-types/navigation';
import {DashboardScreen} from '@screens/Dashboard/DashboardScreen';
import {StatisticsScreen} from '@screens/Statistics/StatisticsScreen';
import {ProductsNavigator} from './ProductsNavigator';
import {StockMovementsScreen} from '@screens/Stock/StockMovementsScreen';
import {StockReturnsScreen} from '@screens/Stock/StockReturnsScreen';
import {AlertsScreen} from '@screens/Stock/AlertsScreen';
import {InventoriesScreen} from '@screens/Stock/InventoriesScreen';
import {InternalOrdersNavigator} from './InternalOrdersNavigator';
import {ExternalOrdersNavigator} from './ExternalOrdersNavigator';
import {CustomersNavigator} from './CustomersNavigator';
import {SuppliersNavigator} from './SuppliersNavigator';
import {DiscountsNavigator} from './DiscountsNavigator';
import {DeliveryNotesNavigator} from './DeliveryNotesNavigator';
import {HistoricalScreen} from '@screens/Historical/HistoricalScreen';
import {WatchedScreen} from '@screens/Watched/WatchedScreen';
import {SellersNavigator} from './SellersNavigator';
import {ProfileNavigator} from './ProfileNavigator';
import {SettingsScreen} from '@screens/Settings/SettingsScreen';
import {AssistantScreen} from '@screens/Assistant/AssistantScreen';
import {CustomDrawerContent} from './CustomDrawerContent';
import {usePermissions} from '@hooks/usePermissions';
import {Icon, useTheme} from 'react-native-paper';
import {useResponsive} from '../styles/responsive.styles';
import {GlobalSearchScreen} from '@screens/Search/GlobalSearchScreen';
import {StorefrontManagementScreen} from '@screens/Storefront/StorefrontManagementScreen';
import {withScreenEntrance} from '@components/ScreenEntrance';

const Drawer = createDrawerNavigator<DrawerParamList>();
const AnimatedDashboardScreen = withScreenEntrance(DashboardScreen);
const AnimatedStatisticsScreen = withScreenEntrance(StatisticsScreen);
const AnimatedProductsNavigator = withScreenEntrance(ProductsNavigator);
const AnimatedStockMovementsScreen = withScreenEntrance(StockMovementsScreen);
const AnimatedStockReturnsScreen = withScreenEntrance(StockReturnsScreen);
const AnimatedAlertsScreen = withScreenEntrance(AlertsScreen);
const AnimatedInventoriesScreen = withScreenEntrance(InventoriesScreen);
const AnimatedInternalOrdersNavigator = withScreenEntrance(InternalOrdersNavigator);
const AnimatedExternalOrdersNavigator = withScreenEntrance(ExternalOrdersNavigator);
const AnimatedCustomersNavigator = withScreenEntrance(CustomersNavigator);
const AnimatedSuppliersNavigator = withScreenEntrance(SuppliersNavigator);
const AnimatedDiscountsNavigator = withScreenEntrance(DiscountsNavigator);
const AnimatedDeliveryNotesNavigator = withScreenEntrance(DeliveryNotesNavigator);
const AnimatedHistoricalScreen = withScreenEntrance(HistoricalScreen);
const AnimatedWatchedScreen = withScreenEntrance(WatchedScreen);
const AnimatedSellersNavigator = withScreenEntrance(SellersNavigator);
const AnimatedProfileNavigator = withScreenEntrance(ProfileNavigator);
const AnimatedSettingsScreen = withScreenEntrance(SettingsScreen);
const AnimatedAssistantScreen = withScreenEntrance(AssistantScreen);
const AnimatedStorefrontManagementScreen = withScreenEntrance(StorefrontManagementScreen);
const AnimatedGlobalSearchScreen = withScreenEntrance(GlobalSearchScreen);

/**
 * Menu principal professionnel.
 */
export function MainNavigator() {
  const {isAdmin, can, canManageSellers, canViewFactures, canViewHistorical} = usePermissions();
  const theme = useTheme();
  const {width} = useResponsive();

  return (
    <Drawer.Navigator id={undefined}
      drawerContent={props => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: false,
        sceneStyle: {flex: 1, backgroundColor: theme.colors.background},
        // Le menu reste fermé au démarrage sur téléphone comme sur tablette.
        // Sa largeur suit l'écran sans occuper en permanence une partie du contenu.
        drawerType: 'front',
        drawerStyle: {width: Math.min(width * 0.82, 360)},
        swipeEnabled: false,
        drawerActiveTintColor: theme.colors.primary,
        drawerInactiveTintColor: theme.colors.onSurfaceVariant,
        drawerActiveBackgroundColor: `${theme.colors.primary}18`,
        drawerItemStyle: {minHeight: 48, borderRadius: 12, justifyContent: 'center'},
        drawerLabelStyle: {fontWeight: '600'},
      }}>
      <Drawer.Screen
        name="Dashboard"
        component={AnimatedDashboardScreen}
        options={{
          title: 'Tableau de bord',
          drawerItemStyle: {display: 'none'},
          drawerIcon: ({color, size}) => <Icon source="view-dashboard-outline" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="Statistics"
        component={AnimatedStatisticsScreen}
        options={{
          title: 'Statistiques',
          drawerIcon: ({color, size}) => <Icon source="chart-line" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="Products"
        component={AnimatedProductsNavigator}
        options={{
          title: 'Produits & Catalogue',
          drawerItemStyle: {display: 'none'},
          drawerIcon: ({color, size}) => <Icon source="package-variant-closed" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="StockMovements"
        component={AnimatedStockMovementsScreen}
        options={{
          title: 'Mouvements de stock',
          drawerItemStyle: {display: 'none'},
          drawerIcon: ({color, size}) => <Icon source="swap-horizontal" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="StockReturns"
        component={AnimatedStockReturnsScreen}
        options={{
          title: 'Retours & Quarantaine',
          drawerIcon: ({color, size}) => <Icon source="keyboard-return" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="Alerts"
        component={AnimatedAlertsScreen}
        options={{
          title: "Centre d'alertes",
          drawerIcon: ({color, size}) => <Icon source="bell-alert-outline" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="Inventories"
        component={AnimatedInventoriesScreen}
        options={{
          title: 'Inventaires physiques',
          drawerItemStyle: {display: 'none'},
          drawerIcon: ({color, size}) => <Icon source="clipboard-check-outline" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="InternalOrders"
        component={AnimatedInternalOrdersNavigator}
        options={{
          title: 'Commandes clients',
          drawerIcon: ({color, size}) => <Icon source="cart-outline" color={color} size={size} />,
        }}
      />

      {(isAdmin || can('add_order')) && (
        <Drawer.Screen
          name="ExternalOrders"
          component={AnimatedExternalOrdersNavigator}
          options={{
            title: 'Commandes fournisseurs',
            drawerIcon: ({color, size}) => <Icon source="truck-delivery-outline" color={color} size={size} />,
          }}
        />
      )}
      <Drawer.Screen
        name="Customers"
        component={AnimatedCustomersNavigator}
        options={{
          title: 'Clients',
          drawerIcon: ({color, size}) => <Icon source="account-group-outline" color={color} size={size} />,
        }}
      />
      {(isAdmin || can('add_supplier')) && (
        <Drawer.Screen
          name="Suppliers"
          component={AnimatedSuppliersNavigator}
          options={{
            title: 'Fournisseurs',
            drawerIcon: ({color, size}) => <Icon source="handshake-outline" color={color} size={size} />,
          }}
        />
      )}
      <Drawer.Screen
        name="Discounts"
        component={AnimatedDiscountsNavigator}
        options={{
          title: 'Promotions',
          drawerIcon: ({color, size}) => <Icon source="tag-outline" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="DeliveryNotes"
        component={AnimatedDeliveryNotesNavigator}
        options={{
          title: 'Bons de livraison',
          drawerIcon: ({color, size}) => <Icon source="file-document-outline" color={color} size={size} />,
        }}
      />
      {canViewHistorical && (
        <Drawer.Screen
          name="Historical"
          component={AnimatedHistoricalScreen}
          options={{
            title: 'Historique',
            drawerIcon: ({color, size}) => <Icon source="history" color={color} size={size} />,
          }}
        />
      )}
      <Drawer.Screen
        name="Watched"
        component={AnimatedWatchedScreen}
        options={{
          title: 'Éléments suivis',
          drawerIcon: ({color, size}) => <Icon source="star-outline" color={color} size={size} />,
        }}
      />
      {canManageSellers && (
        <Drawer.Screen
          name="Sellers"
          component={AnimatedSellersNavigator}
          options={{
            title: 'Équipe & permissions',
            drawerIcon: ({color, size}) => <Icon source="badge-account-outline" color={color} size={size} />,
          }}
        />
      )}
      <Drawer.Screen
        name="Profile"
        component={AnimatedProfileNavigator}
        options={{
          title: 'Mon profil',
          drawerIcon: ({color, size}) => <Icon source="account-circle-outline" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="Settings"
        component={AnimatedSettingsScreen}
        options={{
          title: 'Paramètres',
          drawerIcon: ({color, size}) => <Icon source="cog-outline" color={color} size={size} />,
        }}
      />
      <Drawer.Screen
        name="Assistant"
        component={AnimatedAssistantScreen}
        options={{title: 'Assistant IA', drawerItemStyle: {display: 'none'}}}
      />
      <Drawer.Screen
        name="Storefront"
        component={AnimatedStorefrontManagementScreen}
        options={{title: 'Ma boutique', drawerItemStyle: {display: 'none'}}}
      />
      <Drawer.Screen name="GlobalSearch" component={AnimatedGlobalSearchScreen} options={{title: 'Recherche', drawerItemStyle: {display: 'none'}}} />
    </Drawer.Navigator>
  );
}
