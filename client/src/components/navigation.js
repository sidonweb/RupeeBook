import { House, Mic, Package, ReceiptText, Settings, Users } from 'lucide-react';

// Order matters: the bottom bar puts the voice entry in the middle, within
// thumb reach for one-handed use. `key` looks up the label in strings.nav.
export const navItems = [
  { to: '/', key: 'home', icon: House, end: true },
  { to: '/inventory', key: 'stock', icon: Package },
  { to: '/voice', key: 'speak', icon: Mic, isVoice: true },
  { to: '/customers', key: 'customers', icon: Users },
  { to: '/transactions', key: 'transactions', icon: ReceiptText },
];

// Not in the bottom bar (five is the limit for thumbs); reached from the header.
export const settingsItem = { to: '/settings', key: 'settings', icon: Settings };
