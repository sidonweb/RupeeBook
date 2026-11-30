import { getStrings } from '../i18n/language';

export function getShopName() {
  return import.meta.env.VITE_SHOP_NAME || getStrings().app.defaultShopName;
}
