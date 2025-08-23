import { 
  Search,
  BookOpen,
  User,
  Clock,
  Users,
  Star,
  ChevronDown,
  Filter,
  Grid3X3,
  List,
  Heart,
  Share2,
  Play,
  CheckCircle,
  Award,
  Calendar,
  MapPin,
  Mail,
  Phone,
  Globe,
  Facebook,
  Twitter,
  Instagram,
  Linkedin,
  Youtube,
  Menu,
  X,
  ChevronLeft,
  ChevronRight,
  Home,
  Settings,
  LogOut,
  Bell,
  Eye,
  EyeOff,
  Download,
  Upload,
  Edit,
  Trash2,
  Plus,
  Minus,
  Check,
  AlertCircle,
  Info,
  HelpCircle,
  ExternalLink,
  Quote,
  RefreshCw,
  Shield,
  Smartphone,
  Building,
  Cpu,
  Code,
  University,
  GraduationCap,
  DollarSign,
  // Additional icons for examination system
  XCircle,
  AlertTriangle,
  FileText,
  UserCheck,
  Camera,
  ArrowRight,
  ClipboardList,
  Pause,
  Volume2,
  VolumeX,
  Minimize,
  Maximize,
  Loader2,
  Flame,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const iconMap = {
  search: Search,
  'book-open': BookOpen,
  user: User,
  clock: Clock,
  users: Users,
  star: Star,
  'star-filled': Star,
  'star-outline': Star,
  'chevron-down': ChevronDown,
  filter: Filter,
  grid: Grid3X3,
  list: List,
  heart: Heart,
  share: Share2,
  play: Play,
  'check-circle': CheckCircle,
  award: Award,
  calendar: Calendar,
  'map-pin': MapPin,
  mail: Mail,
  phone: Phone,
  globe: Globe,
  facebook: Facebook,
  twitter: Twitter,
  instagram: Instagram,
  linkedin: Linkedin,
  youtube: Youtube,
  menu: Menu,
  x: X,
  'chevron-left': ChevronLeft,
  'chevron-right': ChevronRight,
  home: Home,
  settings: Settings,
  logout: LogOut,
  bell: Bell,
  eye: Eye,
  'eye-off': EyeOff,
  download: Download,
  upload: Upload,
  edit: Edit,
  trash: Trash2,
  plus: Plus,
  minus: Minus,
  check: Check,
  'alert-circle': AlertCircle,
  info: Info,
  'help-circle': HelpCircle,
  'external-link': ExternalLink,
  quote: Quote,
  refresh: RefreshCw,
  shield: Shield,
  smartphone: Smartphone,
  building: Building,
  cpu: Cpu,
  code: Code,
  university: GraduationCap,
  'graduation-cap': GraduationCap,
  'dollar-sign': DollarSign,
  // Additional icons for examination system
  'x-circle': XCircle,
  'alert-triangle': AlertTriangle,
  'file-text': FileText,
  'user-check': UserCheck,
  camera: Camera,
  'arrow-right': ArrowRight,
  'clipboard-list': ClipboardList,
  pause: Pause,
  'volume-2': Volume2,
  'volume-x': VolumeX,
  minimize: Minimize,
  maximize: Maximize,
  'trash-2': Trash2,
  loader: Loader2,
  'loader-2': Loader2,
  flame: Flame,
};

interface IconProps {
  name: keyof typeof iconMap;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeMap = {
  sm: 'w-4 h-4',
  md: 'w-5 h-5',
  lg: 'w-6 h-6',
  xl: 'w-8 h-8',
};

export function Icon({ name, size = 'md', className }: IconProps) {
  const IconComponent = iconMap[name];
  
  if (!IconComponent) {
    console.warn(`Icon "${name}" not found`);
    return null;
  }

  // Special handling for star icons to show filled/outline state
  let iconClassName = cn(sizeMap[size], className);
  if (name === 'star-filled') {
    iconClassName = cn(iconClassName, 'fill-current');
  }

  return (
    <IconComponent className={iconClassName} />
  );
}

export default Icon;