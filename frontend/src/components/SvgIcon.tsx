import type { LucideIcon } from 'lucide-react-native';
import type { SvgProps } from 'react-native-svg';
import { AlertCircle, AlertOctagon, AlertTriangle, AlignLeft, Archive, Moon, Sun } from 'lucide-react-native';
import { AreaChart, ArrowDown, ArrowDownCircle, ArrowDownLeft, ArrowLeft } from 'lucide-react-native';
import { ArrowLeftRight, ArrowRight, ArrowUp, ArrowUpCircle, ArrowUpDown } from 'lucide-react-native';
import { ArrowUpLeft, ArrowUpRight, AtSign, BadgeCheck, Banknote } from 'lucide-react-native';
import { BarChart2, BarChartHorizontal, Barcode, Bell, BellRing } from 'lucide-react-native';
import { BookCheck, Bot, Box, Building2, Camera } from 'lucide-react-native';
import { CameraOff, ChartLine, ChartNoAxesCombined, ChartPie, Check } from 'lucide-react-native';
import { CheckCircle, ChevronDown, ChevronLeft, ChevronRight, CircleDollarSign } from 'lucide-react-native';
import { CircleGauge, CircleHelp, CirclePlay, CirclePlus, CircleUserRound } from 'lucide-react-native';
import { CircleX, Clipboard, ClipboardCheck, ClipboardClock, ClipboardEdit } from 'lucide-react-native';
import { ClipboardList, CloudUpload, Cog, Coins, Contact2 } from 'lucide-react-native';
import { CornerDownLeft, Cpu, CreditCard, CupSoda, Delete } from 'lucide-react-native';
import { DollarSign, Earth, Ellipsis, ExternalLink, Eye } from 'lucide-react-native';
import { FileSpreadsheet, FileText, Fingerprint, Footprints, Globe } from 'lucide-react-native';
import { Grid2X2, HandCoins, Handshake, HardDrive, History } from 'lucide-react-native';
import { Image, Images, Info, Layers2, LayoutDashboard } from 'lucide-react-native';
import { Link2, LinkOff, List, ListFilter, Loader2 } from 'lucide-react-native';
import { Lock, LockKeyhole, LogOut, LucideMail, LucideMailCheck } from 'lucide-react-native';
import { LucideMapPin, LucideMenu, LucideMessageSquareText, LucideMinus, LucideNotebookText } from 'lucide-react-native';
import { LucidePackage, LucidePackageMinus, LucidePalette, LucidePencil, LucidePercent } from 'lucide-react-native';
import { LucidePlus, LucideReceipt, LucideReceiptText, LucideRefreshCw, LucideRocket } from 'lucide-react-native';
import { LucideSave, LucideScan, LucideScanBarcode, LucideSearch, LucideSend } from 'lucide-react-native';
import { LucideShapes, LucideShield, LucideShieldCheck, LucideShieldKeyhole, LucideShieldLock } from 'lucide-react-native';
import { LucideShieldUser, LucideShirt, LucideShoppingCart, LucideSliders, LucideSlidersHorizontal } from 'lucide-react-native';
import { LucideSmartphone, LucideStar, LucideStore, LucideTag, LucideTags } from 'lucide-react-native';
import { LucideTrash, LucideTrendingUp, LucideTrophy, LucideTruck, LucideUser2 } from 'lucide-react-native';
import { LucideUserCog2, LucideUserPlus2, LucideUserRoundPen, LucideUsers2, LucideWallet } from 'lucide-react-native';
import { LucideWarehouse, LucideWeight, LucideWifi, LucideWifiOff, LucideX } from 'lucide-react-native';

const iconComponents: Record<string, LucideIcon> = {
  'Icons.person_add': LucideUserPlus2,
  'account': LucideUser2,
  'account-cash-outline': HandCoins,
  'account-circle-outline': CircleUserRound,
  'account-details-outline': Contact2,
  'account-edit-outline': LucideUserRoundPen,
  'account-group-outline': LucideUsers2,
  'account-multiple-outline': LucideUsers2,
  'account-outline': LucideUser2,
  'account-plus': LucideUserPlus2,
  'account-tie-outline': LucideUserCog2,
  'alert-circle': AlertCircle,
  'alert-circle-outline': AlertCircle,
  'alert-octagon-outline': AlertOctagon,
  'alert-outline': AlertTriangle,
  'archive-outline': Archive,
  'arrow-bottom-left': ArrowDownLeft,
  'arrow-down-bold': ArrowDown,
  'arrow-down-circle-outline': ArrowDownCircle,
  'arrow-left': ArrowLeft,
  'arrow-right': ArrowRight,
  'arrow-top-left': ArrowUpLeft,
  'arrow-top-right': ArrowUpRight,
  'arrow-up-bold': ArrowUp,
  'arrow-up-circle-outline': ArrowUpCircle,
  'at': AtSign,
  'backspace-outline': Delete,
  'badge-account-outline': Contact2,
  'bank-transfer': ArrowLeftRight,
  'barcode': Barcode,
  'barcode-scan': LucideScanBarcode,
  'bell-alert-outline': BellRing,
  'bell-outline': Bell,
  'camera-off': CameraOff,
  'camera-plus-outline': Camera,
  'card-account-details-outline': Contact2,
  'cart-arrow-down': LucideShoppingCart,
  'cart-check': LucideShoppingCart,
  'cart-outline': LucideShoppingCart,
  'cart-plus': LucideShoppingCart,
  'cash': Banknote,
  'cash-multiple': Coins,
  'cash-plus': CircleDollarSign,
  'cash-register': Banknote,
  'cellphone-check': LucideSmartphone,
  'cellphone-message': LucideSmartphone,
  'chart-areaspline': AreaChart,
  'chart-bar': BarChartHorizontal,
  'chart-box-outline': BarChart2,
  'chart-donut': ChartPie,
  'chart-line': ChartLine,
  'chart-timeline-variant-shimmer': ChartNoAxesCombined,
  'check': Check,
  'check-circle': CheckCircle,
  'check-circle-outline': CheckCircle,
  'check-decagram': BadgeCheck,
  'check-decagram-outline': BadgeCheck,
  'checkbook': BookCheck,
  'chevron-down': ChevronDown,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  'clipboard-check-outline': ClipboardCheck,
  'clipboard-edit-outline': ClipboardEdit,
  'clipboard-list-outline': ClipboardList,
  'clipboard-text-clock-outline': ClipboardClock,
  'clipboard-text-outline': Clipboard,
  'close': LucideX,
  'close-circle': CircleX,
  'close-circle-outline': CircleX,
  'cloud-upload-outline': CloudUpload,
  'cog-outline': Cog,
  'comment-text-outline': LucideMessageSquareText,
  'content-save-check': LucideSave,
  'content-save-outline': LucideSave,
  'counter': CircleGauge,
  'credit-card': CreditCard,
  'credit-card-clock-outline': CreditCard,
  'cube-outline': Box,
  'cube-scan': LucideScan,
  'cup-water': CupSoda,
  'currency-usd': DollarSign,
  'delete-forever': LucideTrash,
  'domain': Building2,
  'domain-plus': Building2,
  'dots-horizontal': Ellipsis,
  'earth': Earth,
  'email-check-outline': LucideMailCheck,
  'email-outline': LucideMail,
  'email-send-outline': LucideSend,
  'eye-outline': Eye,
  'file-delimited-outline': FileSpreadsheet,
  'file-delivery-outline': FileText,
  'file-document-outline': FileText,
  'file-pdf-box': FileText,
  'filter-variant': ListFilter,
  'finance': ChartNoAxesCombined,
  'fingerprint': Fingerprint,
  'format-list-bulleted': List,
  'handshake-outline': Handshake,
  'harddisk': HardDrive,
  'help-circle-outline': CircleHelp,
  'history': History,
  'identifier': Fingerprint,
  'image-multiple-outline': Images,
  'image-outline': Image,
  'information-outline': Info,
  'keyboard-return': CornerDownLeft,
  'layers-triple-outline': Layers2,
  'link-off': LinkOff,
  'link-variant': Link2,
  'loading': Loader2,
  'lock': Lock,
  'lock-check-outline': LockKeyhole,
  'lock-outline': Lock,
  'lock-reset': LockKeyhole,
  'logout': LogOut,
  'logout-variant': LogOut,
  'magnify': LucideSearch,
  'map-marker-outline': LucideMapPin,
  'memory': Cpu,
  'menu': LucideMenu,
  'minus': LucideMinus,
  'note-text-outline': LucideNotebookText,
  'open-in-new': ExternalLink,
  'package-down': LucidePackageMinus,
  'package-variant': LucidePackage,
  'package-variant-closed': LucidePackage,
  'palette-outline': LucidePalette,
  'pencil-outline': LucidePencil,
  'percent-box': LucidePercent,
  'play-circle-outline': CirclePlay,
  'plus': LucidePlus,
  'plus-circle': CirclePlus,
  'plus-circle-outline': CirclePlus,
  'podium-gold': LucideTrophy,
  'receipt': LucideReceipt,
  'receipt-outline': LucideReceipt,
  'receipt-text-outline': LucideReceiptText,
  'refresh': LucideRefreshCw,
  'robot-outline': Bot,
  'rocket-launch-outline': LucideRocket,
  'sale': LucideTag,
  'send': LucideSend,
  'send-outline': LucideSend,
  'shape-outline': LucideShapes,
  'shield-account': LucideShieldUser,
  'shield-check': LucideShieldCheck,
  'shield-check-outline': LucideShieldCheck,
  'shield-crown-outline': LucideShield,
  'shield-key-outline': LucideShieldKeyhole,
  'shield-lock-outline': LucideShieldLock,
  'shoe-sneaker': Footprints,
  'star': LucideStar,
  'star-outline': LucideStar,
  'store': LucideStore,
  'store-lock-outline': LucideStore,
  'storefront-outline': LucideStore,
  'swap-horizontal': ArrowLeftRight,
  'swap-horizontal-bold': ArrowLeftRight,
  'swap-vertical': ArrowUpDown,
  'tag-multiple-outline': LucideTags,
  'tag-outline': LucideTag,
  'tag-text-outline': LucideTags,
  'text-box-outline': AlignLeft,
  'texture-box': Grid2X2,
  'trash-can-outline': LucideTrash,
  'trending-up': LucideTrendingUp,
  'truck-check-outline': LucideTruck,
  'truck-delivery-outline': LucideTruck,
  'truck-fast-outline': LucideTruck,
  'truck-outline': LucideTruck,
  'tshirt-crew-outline': LucideShirt,
  'tune-variant': LucideSlidersHorizontal,
  'tune-vertical': LucideSliders,
  'view-dashboard': LayoutDashboard,
  'view-dashboard-outline': LayoutDashboard,
  'view-list': List,
  'wallet-outline': LucideWallet,
  'warehouse': LucideWarehouse,
  'weather-night': Moon,
  'web': Globe,
  'weight-kilogram': LucideWeight,
  'white-balance-sunny': Sun,
  'wifi-alert': LucideWifi,
  'wifi-off': LucideWifiOff,
};

interface Props extends SvgProps {
  name: string;
  size?: number;
  direction?: 'rtl' | 'ltr' | null;
}

export function SvgIcon({ name, size = 24, direction, style, ...props }: Props) {
  const IconComponent = iconComponents[name];
  if (!IconComponent) {
    console.warn(`No SVG path registered for icon "${name}".`);
  }
  const Icon = IconComponent ?? iconComponents['help-circle-outline'];
  return (
    <Icon
      {...props}
      size={size}
      strokeWidth={2}
      accessible={false}
      style={[style, direction === 'rtl' && { transform: [{ scaleX: -1 }] }]}
    />
  );
}
