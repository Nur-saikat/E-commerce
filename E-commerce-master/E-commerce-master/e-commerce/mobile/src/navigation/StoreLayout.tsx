import React, { useEffect, useMemo, useState } from 'react';
import { Image, Platform, Pressable, StyleSheet, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Button, SearchInput } from '../components/ui';
import { Icon } from '../components/icons';
import { assetUrl } from '../format';
import { useSettings } from '../state/SettingsContext';
import { useAuth } from '../state/AuthContext';
import { useCart } from '../state/CartContext';
import { useWishlist } from '../state/WishlistContext';
import { colors, maxContentWidth, radius, shadow, spacing } from '../theme';
import { useRouter } from './Router';
import { StoreFooterContext } from './StoreFooterContext';
import { StoreMenu } from './StoreMenu';
import { buildMenuTree, type MenuNode } from './menuTree';
import { openUrl } from './url';

const navLinks: { label: string; route: string }[] = [
  { label: 'Home', route: 'home' },
  { label: 'Shop', route: 'shop' },
  { label: 'About', route: 'about' },
  { label: 'Contact', route: 'contact' },
  { label: 'Track order', route: 'track-order' },
];

export function StoreLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const { settings } = useSettings();
  const { user, isStaff } = useAuth();
  const cart = useCart();
  const wishlist = useWishlist();
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchFocus, setSearchFocus] = useState(false);
  const [search, setSearch] = useState('');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
  const wide = width >= 960;
  const compact = width < 480;
  const menuTree = useMemo(() => buildMenuTree(settings.menuItems), [settings.menuItems]);
  const routeName = router.route.name;

  useEffect(() => {
    if (wide && menuOpen) {
      setMenuOpen(false);
      setSearchFocus(false);
    }
  }, [wide, menuOpen]);

  useEffect(() => {
    setOpenMenuId(null);
  }, [routeName, wide]);

  const followMenu = (url: string) => {
    setOpenMenuId(null);
    openUrl(router, url);
  };

  const openMenu = (focusSearch = false) => {
    setSearchFocus(focusSearch);
    setMenuOpen(true);
  };

  const closeMenu = () => {
    setMenuOpen(false);
    setSearchFocus(false);
  };

  const go = (route: string) => {
    closeMenu();
    router.navigate(route);
  };

  const submitSearch = () => {
    const term = search.trim();
    router.navigate('shop', term ? { q: term } : {});
  };

  return (
    <View style={styles.root}>
      <View style={[styles.announcement, { paddingTop: insets.top }]}>
        <View style={styles.announcementInner}>
          <AppText variant="tiny" color={colors.white}>
            {settings.freeShippingThreshold > 0
              ? `Free delivery on orders over ${settings.currencySymbol}${settings.freeShippingThreshold.toLocaleString()}`
              : 'Curated essentials, delivered across Bangladesh'}
          </AppText>
          {wide ? (
            <Pressable onPress={() => go('rewards')} accessibilityRole="link">
              <AppText variant="tiny" color={colors.primarySoft}>
                {user ? 'Reward points →' : 'Join & earn points →'}
              </AppText>
            </Pressable>
          ) : null}
        </View>
      </View>

      <View style={styles.header}>
        <View style={[styles.headerInner, compact ? styles.headerInnerCompact : null]}>
          <Pressable onPress={() => go('home')} style={styles.brand} accessibilityRole="link" accessibilityLabel="Safwan Shop home">
            <AppText variant="h2" style={compact ? styles.brandTitleCompact : undefined}>{settings.storeName}</AppText>
          </Pressable>

          {wide ? (
            menuTree.length ? (
              <View style={styles.nav}>
                {menuTree.map(node => (
                  <View key={node.id}>
                    <Button
                      label={node.label}
                      variant="ghost"
                      size="sm"
                      onPress={() =>
                        node.children.length
                          ? setOpenMenuId(current => (current === node.id ? null : node.id))
                          : followMenu(node.url)
                      }
                    />
                    {node.children.length && openMenuId === node.id ? (
                      <>
                        <Pressable
                          onPress={() => setOpenMenuId(null)}
                          style={styles.navDismiss}
                          accessibilityRole="button"
                          accessibilityLabel="Close menu"
                        />
                        <View style={[styles.dropdown, shadow as any]}>
                          <MenuDropdown nodes={node.children} onPick={followMenu} />
                        </View>
                      </>
                    ) : null}
                  </View>
                ))}
              </View>
            ) : (
              <View style={styles.nav}>
                {navLinks.map(link => (
                  <Button key={link.route} label={link.label} variant="ghost" size="sm" onPress={() => go(link.route)} />
                ))}
              </View>
            )
          ) : null}

          {wide ? (
            <View style={{ width: 280 }}>
              <SearchInput value={search} onChangeText={setSearch} onSubmit={submitSearch} placeholder="Search Safwan…" />
            </View>
          ) : null}

          <View style={[styles.actions, compact ? styles.actionsCompact : null]}>
            <IconButton
              label="Wishlist"
              small={compact}
              badge={user ? wishlist.items.length : 0}
              onPress={() => go('wishlist')}
              icon={
                <Icon
                  name={user && wishlist.items.length ? 'heart-filled' : 'heart'}
                  size={compact ? 19 : 21}
                  color={user && wishlist.items.length ? colors.accent : colors.ink}
                />
              }
            />
            <IconButton
              label="Cart"
              small={compact}
              badge={cart.count}
              onPress={() => go('cart')}
              icon={<Icon name="bag" size={compact ? 19 : 21} color={colors.ink} />}
            />
            {user?.avatarUrl ? (
              <Pressable
                onPress={() => go('account')}
                accessibilityRole="button"
                accessibilityLabel="Account"
                style={({ pressed }) => [
                  styles.avatarButton,
                  compact ? styles.avatarButtonSmall : null,
                  pressed && { opacity: 0.65 },
                ]}
              >
                <Image
                  source={{ uri: assetUrl(user.avatarUrl) ?? undefined }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              </Pressable>
            ) : (
              <IconButton
                label={user ? 'Account' : 'Sign in'}
                small={compact}
                onPress={() => go(user ? 'account' : 'login')}
                icon={<Icon name="user" size={compact ? 19 : 21} color={colors.ink} />}
              />
            )}
            {isStaff ? (
              <IconButton
                label="Admin"
                small={compact}
                onPress={() => go('admin')}
                icon={<Icon name="sliders" size={compact ? 18 : 20} color={colors.ink} />}
              />
            ) : null}
            {!wide ? (
              <IconButton
                label="Menu"
                small={compact}
                onPress={() => openMenu()}
                icon={<Icon name="menu" size={compact ? 20 : 22} color={colors.ink} />}
              />
            ) : null}
          </View>
        </View>

        {!wide ? (
          <View style={[styles.searchRow, compact ? styles.searchRowCompact : null]}>
            <Pressable
              onPress={() => openMenu(true)}
              accessibilityRole="search"
              accessibilityLabel="Search the shop"
              style={({ pressed }) => [styles.searchPill, pressed && { opacity: 0.8 }]}
            >
              <Icon name="search" size={18} color={colors.muted} />
              <AppText variant="small" color={colors.faint} numberOfLines={1} style={{ flex: 1 }}>
                Search products, brands and categories
              </AppText>
            </Pressable>
          </View>
        ) : null}
      </View>

      {!wide ? <StoreMenu open={menuOpen} onClose={closeMenu} autoFocusSearch={searchFocus} /> : null}

      <StoreFooterContext.Provider value={<StoreFooter />}>
        <View style={{ flex: 1, width: '100%' }}>{children}</View>
      </StoreFooterContext.Provider>
    </View>
  );
}

function StoreFooter() {
  const router = useRouter();
  const { settings } = useSettings();

  const go = (route: string) => {
    router.navigate(route);
  };

  return (
    <View style={styles.footer}>
      <View style={styles.footerInner}>
        <View style={{ flex: 1.4, minWidth: 240, gap: spacing.sm }}>
          <AppText variant="h3">{settings.storeName}</AppText>
          <AppText variant="small" color={colors.faint}>
            {settings.footerAbout ??
              'Thoughtful essentials for the home and family, delivered across Bangladesh.'}
          </AppText>
          {settings.phone ? <AppText variant="tiny" color={colors.muted}>Call {settings.phone}</AppText> : null}
          {settings.email ? <AppText variant="tiny" color={colors.muted}>{settings.email}</AppText> : null}
        </View>

        <View style={{ flex: 1, minWidth: 160, gap: 2 }}>
          <AppText variant="label" color={colors.white}>Shop</AppText>
          {['shop', 'wishlist', 'cart', 'track-order'].map(route => (
            <Button
              key={route}
              label={{ shop: 'All products', wishlist: 'Wishlist', cart: 'Your bag', 'track-order': 'Track an order' }[route]!}
              variant="ghost"
              size="sm"
              onPress={() => go(route)}
              style={{ justifyContent: 'flex-start', paddingHorizontal: 0, height: 30 }}
              textStyle={{ color: colors.faint }}
            />
          ))}
        </View>

        <View style={{ flex: 1, minWidth: 160, gap: 2 }}>
          <AppText variant="label" color={colors.white}>Account</AppText>
          {[
            { label: 'My orders', route: 'orders' },
            { label: 'Returns', route: 'returns' },
            { label: 'Rewards', route: 'rewards' },
            { label: 'Contact', route: 'contact' },
            { label: 'About', route: 'about' },
          ].map(link => (
            <Button
              key={link.route}
              label={link.label}
              variant="ghost"
              size="sm"
              onPress={() => go(link.route)}
              style={{ justifyContent: 'flex-start', paddingHorizontal: 0, height: 30 }}
              textStyle={{ color: colors.faint }}
            />
          ))}
        </View>
      </View>
      <View style={styles.footerBottom}>
        <AppText variant="tiny" color={colors.muted}>
          {settings.copyrightText ?? `© ${new Date().getFullYear()} ${settings.storeName}. All rights reserved.`}
        </AppText>
        <AppText variant="tiny" color={colors.muted}>
          Secure payments · Mobile banking · Cash on delivery
        </AppText>
      </View>
    </View>
  );
}

function MenuDropdown({
  nodes,
  depth = 0,
  onPick,
}: {
  nodes: MenuNode[];
  depth?: number;
  onPick: (url: string) => void;
}) {
  return (
    <View>
      {nodes.map(node => (
        <React.Fragment key={node.id}>
          <Pressable
            disabled={!node.url}
            onPress={() => node.url && onPick(node.url)}
            accessibilityRole={node.url ? 'link' : undefined}
            accessibilityLabel={node.label}
            style={({ pressed }) => [
              styles.dropdownItem,
              { paddingLeft: 12 + depth * 14 },
              pressed && node.url ? { backgroundColor: colors.surfaceAlt } : null,
            ]}
          >
            <AppText
              variant="small"
              weight={depth === 0 ? '600' : '500'}
              color={node.url ? colors.ink : colors.muted}
              style={{ flex: 1 }}
              numberOfLines={1}
            >
              {node.label}
            </AppText>
            {node.children.length ? (
              <AppText variant="tiny" color={colors.faint}>{node.children.length}</AppText>
            ) : null}
          </Pressable>
          {node.children.length ? <MenuDropdown nodes={node.children} depth={depth + 1} onPick={onPick} /> : null}
        </React.Fragment>
      ))}
    </View>
  );
}

function IconButton({
  label,
  icon,
  badge,
  onPress,
  small,
}: {
  label: string;
  icon: React.ReactNode;
  badge?: number;
  onPress: () => void;
  small?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, small ? styles.iconButtonSmall : null, pressed && { opacity: 0.65 }]}
    >
      {icon}
      {badge && badge > 0 ? (
        <View style={styles.badgeDot}>
          <AppText variant="tiny" color={colors.white} style={{ fontSize: 9 }}>{badge > 99 ? '99+' : badge}</AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

const sticky = Platform.OS === 'web' ? ({ position: 'sticky', top: 0, zIndex: 30 } as any) : null;

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  announcement: { backgroundColor: colors.ink },
  announcementInner: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: 7,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  header: {
    backgroundColor: colors.bg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    ...sticky,
  },
  headerInner: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.lg,
    flexWrap: 'wrap',
  },
  headerInnerCompact: {
    paddingHorizontal: spacing.md,
    gap: spacing.sm,
  },
  brand: { gap: 0, cursor: 'pointer' as any },
  brandTitleCompact: { fontSize: 20, lineHeight: 24 },
  nav: { flexDirection: 'row', alignItems: 'center', gap: 2, flex: 1 },
  navDismiss: {
    position: 'absolute',
    top: -160,
    left: -2000,
    width: 4000,
    height: 2000,
    zIndex: 40,
  },
  dropdown: {
    position: 'absolute',
    top: '100%',
    left: 0,
    minWidth: 220,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingVertical: 6,
    zIndex: 60,
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: 9,
    paddingRight: 12,
  },
  actions: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, marginLeft: 'auto' },
  actionsCompact: { gap: 2 },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    cursor: 'pointer' as any,
  },
  iconButtonSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.border,
    cursor: 'pointer' as any,
  },
  avatarButtonSmall: {
    width: 36,
    height: 36,
    borderRadius: 18,
  },
  avatarImage: { width: '100%', height: '100%' },
  badgeDot: {
    position: 'absolute',
    top: 2,
    right: 2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    paddingHorizontal: 3,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchRow: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  searchRowCompact: {
    paddingHorizontal: spacing.md,
    paddingBottom: spacing.sm,
  },
  searchPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    height: 44,
    cursor: 'pointer' as any,
  },
  footer: {
    backgroundColor: colors.ink,
    marginTop: spacing.xxl,
    paddingTop: spacing.xxl,
  },
  footerInner: {
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    gap: spacing.xl,
    flexWrap: 'wrap',
    paddingBottom: spacing.xl,
  },
  footerBottom: {
    borderTopWidth: 1,
    borderTopColor: '#2E2925',
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    flexDirection: 'row',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: spacing.sm,
    width: '100%',
    maxWidth: maxContentWidth,
    alignSelf: 'center',
  },
});
