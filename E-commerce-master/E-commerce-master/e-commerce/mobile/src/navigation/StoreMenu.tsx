import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { catalogApi } from '../api';
import type { Category, SearchSuggestion } from '../api/types';
import { Icon, type IconName } from '../components/icons';
import { AppText, Avatar, Button, ProductImage, SearchInput } from '../components/ui';
import { openUrl } from './url';
import { buildMenuTree, type MenuNode } from './menuTree';
import { useRouter } from './Router';
import { useAuth } from '../state/AuthContext';
import { useCart } from '../state/CartContext';
import { useSettings } from '../state/SettingsContext';
import { useWishlist } from '../state/WishlistContext';
import { colors, radius, shadow, spacing } from '../theme';

interface Row {
  key: string;
  label: string;
  icon: IconName;
  route?: string;
  params?: Record<string, string>;
  badge?: number;
  url?: string;
  active?: boolean;
}

export function StoreMenu({
  open,
  onClose,
  autoFocusSearch = false,
}: {
  open: boolean;
  onClose: () => void;
  autoFocusSearch?: boolean;
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { settings, fmt } = useSettings();
  const { user, isStaff } = useAuth();
  const cart = useCart();
  const wishlist = useWishlist();

  const [mounted, setMounted] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [term, setTerm] = useState('');
  const [suggestions, setSuggestions] = useState<SearchSuggestion | null>(null);
  const [suggesting, setSuggesting] = useState(false);
  const [categories, setCategories] = useState<Category[] | null>(null);
  const suggestSeq = useRef(0);
  const catSeq = useRef(0);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const progress = useRef(new Animated.Value(0)).current;

  const panelWidth = Math.min(400, width - (width > 600 ? 96 : 24));
  const routeName = router.route.name;

  useEffect(() => {
    if (open) setMounted(true);
  }, [open]);

  useEffect(() => {
    if (!mounted) return;
    if (open) {
      Animated.timing(progress, {
        toValue: 1,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      }).start();
    } else {
      Animated.timing(progress, {
        toValue: 0,
        duration: 220,
        easing: Easing.in(Easing.cubic),
        useNativeDriver: false,
      }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [open, mounted, progress]);

  useEffect(() => {
    if (!mounted || !open || !autoFocusSearch) return;
    const timer = setTimeout(() => inputRef.current?.focus(), 340);
    return () => clearTimeout(timer);
  }, [mounted, open, autoFocusSearch]);

  useEffect(() => {
    if (!open) return;
    const seq = ++catSeq.current;
    catalogApi
      .categories()
      .then(list => {
        if (catSeq.current === seq) setCategories(list.filter(c => c.isActive));
      })
      .catch(() => {
        if (catSeq.current === seq) setCategories([]);
      });
  }, [open]);

  useEffect(() => {
    const q = term.trim();
    const seq = ++suggestSeq.current;
    if (q.length < 2) {
      setSuggestions(null);
      setSuggesting(false);
      return;
    }
    setSuggesting(true);
    setSuggestions(null);
    const timer = setTimeout(() => {
      catalogApi
        .suggest(q)
        .then(result => {
          if (suggestSeq.current === seq) setSuggestions(result);
        })
        .catch(() => {
          if (suggestSeq.current === seq) setSuggestions(null);
        })
        .finally(() => {
          if (suggestSeq.current === seq) setSuggesting(false);
        });
    }, 200);
    return () => clearTimeout(timer);
  }, [term]);

  const requestClose = useCallback(() => {
    setTerm('');
    setSuggestions(null);
    setExpanded({});
    onClose();
  }, [onClose]);

  const go = useCallback(
    (route: string, params?: Record<string, string>) => {
      setTerm('');
      setSuggestions(null);
      onClose();
      router.navigate(route, params);
    },
    [onClose, router],
  );

  const submit = (value?: string) => {
    const q = (value ?? term).trim();
    setTerm('');
    setSuggestions(null);
    onClose();
    router.navigate('shop', q ? { q } : {});
  };

  const follow = (url: string) => {
    setTerm('');
    setSuggestions(null);
    onClose();
    openUrl(router, url);
  };

  const menuTree = useMemo(() => buildMenuTree(settings.menuItems), [settings.menuItems]);

  const homeRow: Row = { key: 'home', label: 'Home', icon: 'home', route: 'home', active: routeName === 'home' };
  const cartRow: Row = { key: 'cart', label: 'Your bag', icon: 'bag', route: 'cart', badge: cart.count, active: routeName === 'cart' };
  const wishlistRow: Row = {
    key: 'wishlist',
    label: 'Wishlist',
    icon: wishlist.items.length ? 'heart-filled' : 'heart',
    route: 'wishlist',
    badge: wishlist.items.length,
    active: routeName === 'wishlist',
  };

  const browseRows: Row[] = [
    homeRow,
    {
      key: 'shop',
      label: 'Shop all products',
      icon: 'grid',
      route: 'shop',
      active: ['shop', 'category', 'product'].includes(routeName),
    },
    cartRow,
    wishlistRow,
  ];

  const visibleMenuRows = useMemo(() => {
    const rows: { node: MenuNode; depth: number; hasChildren: boolean }[] = [];
    const walk = (nodes: MenuNode[], depth: number) => {
      nodes.forEach(node => {
        rows.push({ node, depth, hasChildren: node.children.length > 0 });
        if (node.children.length > 0 && expanded[node.id]) walk(node.children, depth + 1);
      });
    };
    walk(menuTree, 0);
    return rows;
  }, [menuTree, expanded]);

  const toggleExpanded = (id: string) =>
    setExpanded(prev => ({ ...prev, [id]: !prev[id] }));

  const accountRows: Row[] = [
    { key: 'orders', label: 'My orders', icon: 'box', route: 'orders', active: ['orders', 'order'].includes(routeName) },
    { key: 'rewards', label: 'Rewards', icon: 'star', route: 'rewards', active: routeName === 'rewards' },
    { key: 'returns', label: 'Returns', icon: 'return', route: 'returns', active: routeName === 'returns' },
    { key: 'addresses', label: 'Saved addresses', icon: 'pin', route: 'addresses', active: routeName === 'addresses' },
    { key: 'my-reviews', label: 'My reviews', icon: 'chat', route: 'my-reviews', active: routeName === 'my-reviews' },
  ];

  const supportRows: Row[] = [
    { key: 'track-order', label: 'Track an order', icon: 'pin', route: 'track-order', active: routeName === 'track-order' },
    { key: 'contact', label: 'Contact us', icon: 'chat', route: 'contact', active: routeName === 'contact' },
    { key: 'about', label: 'About Safwan', icon: 'info', route: 'about', active: routeName === 'about' },
  ];

  const runRow = (row: Row) => {
    if (row.url) {
      follow(row.url);
      return;
    }
    if (row.route) go(row.route, row.params);
  };

  const visibleCategories = (categories ?? []).slice(0, 8);

  return (
    <Modal
      visible={mounted}
      transparent
      animationType="none"
      onRequestClose={requestClose}
      statusBarTranslucent
      presentationStyle="overFullScreen"
    >
      <View style={styles.modalRoot}>
        <Animated.View style={[StyleSheet.absoluteFill, styles.backdrop, { opacity: progress }]}>
          <Pressable style={{ flex: 1 }} onPress={requestClose} accessibilityRole="button" accessibilityLabel="Close menu" />
        </Animated.View>

        <Animated.View
          accessibilityViewIsModal
          style={[
            styles.panel,
            shadow as any,
            {
              width: panelWidth,
              paddingTop: insets.top + spacing.sm,
              paddingBottom: Math.max(insets.bottom, spacing.sm),
              transform: [
                {
                  translateX: progress.interpolate({ inputRange: [0, 1], outputRange: [panelWidth, 0] }),
                },
              ],
            },
          ]}
        >
          <View style={styles.brandRow}>
            <View style={styles.monogram}>
              <AppText variant="h3" color={colors.primaryDark}>S</AppText>
            </View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="h3" numberOfLines={1}>{settings.storeName}</AppText>
              {settings.tagline ? (
                <AppText variant="tiny" color={colors.muted} style={styles.brandSub} numberOfLines={1}>
                  {settings.tagline}
                </AppText>
              ) : null}
            </View>
            <Pressable
              onPress={requestClose}
              accessibilityRole="button"
              accessibilityLabel="Close menu"
              style={({ pressed }) => [styles.closeButton, pressed && { opacity: 0.6 }]}
            >
              <Icon name="close" size={18} color={colors.ink} />
            </Pressable>
          </View>

          <View style={styles.searchBlock}>
            <SearchInput
              value={term}
              onChangeText={setTerm}
              onSubmit={() => submit()}
              placeholder="Search products, brands…"
              inputRef={inputRef}
            />
            {term.trim().length >= 2 ? (
              <View style={styles.suggestCard}>
                {suggesting ? (
                  <View style={styles.suggestLoading}>
                    <ActivityIndicator size="small" color={colors.primary} />
                    <AppText variant="tiny" color={colors.muted}>Searching the shop…</AppText>
                  </View>
                ) : null}

                {!suggesting && suggestions?.categories?.length ? (
                  <View style={styles.chipWrap}>
                    {suggestions.categories.slice(0, 4).map(category => (
                      <Pressable
                        key={category.id}
                        onPress={() => go('category', { slug: category.slug })}
                        accessibilityRole="button"
                        accessibilityLabel={`Category ${category.name}`}
                        style={({ pressed }) => [styles.chip, pressed && { opacity: 0.75 }]}
                      >
                        <Icon name="grid" size={12} color={colors.primaryDark} />
                        <AppText variant="tiny" weight="600" color={colors.primaryDark} numberOfLines={1}>
                          {category.name}
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {!suggesting && suggestions?.brands?.length ? (
                  <View style={styles.chipWrap}>
                    {suggestions.brands.slice(0, 4).map(brand => (
                      <Pressable
                        key={brand.id}
                        onPress={() => go('shop', { brandId: brand.id })}
                        accessibilityRole="button"
                        accessibilityLabel={`Brand ${brand.name}`}
                        style={({ pressed }) => [styles.chip, styles.chipMuted, pressed && { opacity: 0.75 }]}
                      >
                        <AppText variant="tiny" weight="600" color={colors.inkSoft} numberOfLines={1}>
                          {brand.name}
                        </AppText>
                      </Pressable>
                    ))}
                  </View>
                ) : null}

                {!suggesting && suggestions?.products?.length
                  ? suggestions.products.slice(0, 4).map(product => (
                      <Pressable
                        key={product.id}
                        onPress={() => go('product', { slug: product.slug })}
                        accessibilityRole="button"
                        accessibilityLabel={product.name}
                        style={({ pressed }) => [styles.suggestRow, pressed && { backgroundColor: colors.surfaceAlt }]}
                      >
                        <ProductImage url={product.thumbnailUrl} name={product.name} height={40} radiusValue={10} style={{ width: 40 }} />
                        <View style={{ flex: 1, minWidth: 0 }}>
                          <AppText variant="small" weight="600" numberOfLines={1}>{product.name}</AppText>
                          <AppText variant="tiny" color={colors.muted} numberOfLines={1}>
                            {product.brandName ?? product.categoryName ?? 'Safwan'}
                          </AppText>
                        </View>
                        <AppText variant="small" weight="700" color={colors.ink}>{fmt(product.effectivePrice ?? product.price)}</AppText>
                      </Pressable>
                    ))
                  : null}

                {!suggesting && !suggestions?.products?.length && !suggestions?.categories?.length && !suggestions?.brands?.length && term.trim().length >= 2 ? (
                  <AppText variant="small" color={colors.muted} style={{ paddingVertical: spacing.sm }}>
                    No matches for “{term.trim()}”. Try a different term.
                  </AppText>
                ) : null}

                <Pressable
                  onPress={() => submit()}
                  accessibilityRole="button"
                  style={({ pressed }) => [styles.viewAll, pressed && { opacity: 0.75 }]}
                >
                  <Icon name="search" size={14} color={colors.primary} />
                  <AppText variant="small" weight="600" color={colors.primary} style={{ flex: 1 }} numberOfLines={1}>
                    View all results for “{term.trim()}”
                  </AppText>
                  <Icon name="chevron" size={14} color={colors.primary} />
                </Pressable>
              </View>
            ) : null}
          </View>

          <ScrollView
            style={{ flex: 1 }}
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <MenuSection title="Browse">
              {menuTree.length === 0 ? (
                browseRows.map((row, index) => (
                  <MenuRow key={row.key} row={row} divider={index < browseRows.length - 1} onPress={() => runRow(row)} />
                ))
              ) : (
                <>
                  <MenuRow row={homeRow} divider onPress={() => runRow(homeRow)} />
                  {visibleMenuRows.map((entry, index) => (
                    <MenuTreeRow
                      key={entry.node.id}
                      node={entry.node}
                      depth={entry.depth}
                      expanded={!!expanded[entry.node.id]}
                      divider={index < visibleMenuRows.length - 1}
                      onPress={() => {
                        if (entry.hasChildren) toggleExpanded(entry.node.id);
                        else if (entry.node.url) follow(entry.node.url);
                      }}
                    />
                  ))}
                  <MenuRow row={cartRow} divider onPress={() => runRow(cartRow)} />
                  <MenuRow row={wishlistRow} divider={false} onPress={() => runRow(wishlistRow)} />
                </>
              )}
            </MenuSection>

            {categories === null ? null : visibleCategories.length ? (
              <MenuSection
                title="Shop by category"
                actionLabel="See all"
                onAction={() => go('shop')}
              >
                {visibleCategories.map((category, index) => (
                  <Pressable
                    key={category.id}
                    onPress={() => go('category', { slug: category.slug })}
                    accessibilityRole="button"
                    accessibilityLabel={`Category ${category.name}`}
                    style={({ pressed }) => [
                      styles.row,
                      index < visibleCategories.length - 1 && styles.rowDivider,
                      pressed && { backgroundColor: colors.surfaceAlt },
                    ]}
                  >
                    <View style={[styles.tile, styles.tileCategory]}>
                      <AppText variant="small" weight="700" color={colors.primaryDark}>
                        {category.name.slice(0, 1).toUpperCase()}
                      </AppText>
                    </View>
                    <AppText variant="title" style={{ flex: 1 }} numberOfLines={1}>{category.name}</AppText>
                    <AppText variant="tiny" color={colors.faint}>
                      {category.productCount} {category.productCount === 1 ? 'item' : 'items'}
                    </AppText>
                    <Icon name="chevron" size={16} color={colors.faint} />
                  </Pressable>
                ))}
              </MenuSection>
            ) : null}

            <MenuSection title="Your account">
              {user ? (
                <Pressable
                  onPress={() => go('account')}
                  accessibilityRole="button"
                  accessibilityLabel="Your account"
                  style={({ pressed }) => [styles.profileRow, pressed && { backgroundColor: colors.surfaceAlt }]}
                >
                  <Avatar name={user.fullName} url={user.avatarUrl} size={42} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <AppText variant="title" numberOfLines={1}>{user.fullName}</AppText>
                    <AppText variant="tiny" color={colors.muted} numberOfLines={1}>{user.email}</AppText>
                  </View>
                  <Icon name="chevron" size={16} color={colors.faint} />
                </Pressable>
              ) : (
                <View style={styles.signInCard}>
                  <AppText variant="title">Welcome to {settings.storeName}</AppText>
                  <AppText variant="tiny" color={colors.muted}>
                    Sign in to track orders, save favourites and earn reward points.
                  </AppText>
                  <View style={styles.signInActions}>
                    <Button label="Sign in" size="sm" onPress={() => go('login')} style={{ flex: 1 }} />
                    <Button label="Create account" size="sm" variant="outline" onPress={() => go('register')} style={{ flex: 1 }} />
                  </View>
                </View>
              )}
              {user
                ? accountRows.map((row, index) => (
                    <MenuRow key={row.key} row={row} divider={index < accountRows.length - 1} onPress={() => runRow(row)} />
                  ))
                : null}
            </MenuSection>

            <MenuSection title="Support">
              {supportRows.map((row, index) => (
                <MenuRow key={row.key} row={row} divider={index < supportRows.length - 1} onPress={() => runRow(row)} />
              ))}
            </MenuSection>

            {isStaff ? (
              <MenuSection title="Staff">
                <MenuRow
                  row={{ key: 'admin', label: 'Admin console', icon: 'sliders', route: 'admin' }}
                  divider={false}
                  onPress={() => go('admin')}
                />
              </MenuSection>
            ) : null}

            <View style={styles.footer}>
              <View style={styles.footerPill}>
                <Icon name="bag" size={13} color={colors.primaryDark} />
                <AppText variant="tiny" weight="600" color={colors.primaryDark}>
                  {settings.freeShippingThreshold > 0
                    ? `Free delivery over ${settings.currencySymbol}${settings.freeShippingThreshold.toLocaleString()}`
                    : 'Delivered across Bangladesh'}
                </AppText>
              </View>
              <AppText variant="tiny" color={colors.faint} align="center">
                Secure payments · bKash · Nagad · Cash on delivery
              </AppText>
            </View>
          </ScrollView>
        </Animated.View>
      </View>
    </Modal>
  );
}

function MenuSection({
  title,
  actionLabel,
  onAction,
  children,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.section}>
      <View style={styles.sectionHeader}>
        <AppText variant="label" color={colors.faint} style={styles.sectionLabel}>{title}</AppText>
        {actionLabel && onAction ? (
          <Pressable onPress={onAction} accessibilityRole="button">
            <AppText variant="tiny" weight="600" color={colors.primary}>{actionLabel}</AppText>
          </Pressable>
        ) : null}
      </View>
      <View style={styles.card}>{children}</View>
    </View>
  );
}

function MenuTreeRow({
  node,
  depth,
  expanded,
  divider,
  onPress,
}: {
  node: MenuNode;
  depth: number;
  expanded: boolean;
  divider: boolean;
  onPress: () => void;
}) {
  const hasChildren = node.children.length > 0;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${hasChildren ? 'Submenu' : 'Menu item'} ${node.label}`}
      accessibilityState={hasChildren ? { expanded } : undefined}
      android_ripple={{ color: colors.surfaceAlt }}
      style={({ pressed }) => [
        styles.row,
        styles.treeRow,
        divider && styles.rowDivider,
        { paddingLeft: spacing.md + depth * 16 },
        pressed && Platform.OS === 'web' && { backgroundColor: colors.surfaceAlt },
      ]}
    >
      <View style={[styles.treeMarker, hasChildren && expanded && styles.treeMarkerOpen]}>
        {hasChildren ? (
          <Icon name="chevron" size={13} color={colors.inkSoft} />
        ) : (
          <View style={styles.treeDot} />
        )}
      </View>
      <AppText
        variant={depth === 0 ? 'title' : 'small'}
        weight={depth === 0 ? '600' : '500'}
        style={{ flex: 1 }}
        numberOfLines={1}
      >
        {node.label}
      </AppText>
      {hasChildren ? (
        <AppText variant="tiny" color={colors.faint}>
          {node.children.length}
        </AppText>
      ) : null}
    </Pressable>
  );
}

function MenuRow({ row, divider, onPress }: { row: Row; divider: boolean; onPress: () => void }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={row.label}
      android_ripple={{ color: colors.surfaceAlt }}
      style={({ pressed }) => [
        styles.row,
        divider && styles.rowDivider,
        row.active && { backgroundColor: colors.primarySoft },
        pressed && Platform.OS === 'web' && { backgroundColor: colors.surfaceAlt },
      ]}
    >
      <View style={[styles.tile, row.active && { backgroundColor: colors.white }]}>
        <Icon name={row.icon} size={16} color={row.active ? colors.primaryDark : colors.inkSoft} />
      </View>
      <AppText variant="title" style={{ flex: 1 }} color={row.active ? colors.primaryDark : colors.ink} numberOfLines={1}>
        {row.label}
      </AppText>
      {typeof row.badge === 'number' && row.badge > 0 ? (
        <View style={styles.badge}>
          <AppText variant="tiny" color={colors.white} style={{ fontSize: 9.5 }}>
            {row.badge > 99 ? '99+' : row.badge}
          </AppText>
        </View>
      ) : null}
      <Icon name="chevron" size={14} color={colors.faint} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  modalRoot: { flex: 1 },
  backdrop: { backgroundColor: colors.overlay },
  panel: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: colors.bg,
    borderTopLeftRadius: radius.xl,
    borderBottomLeftRadius: radius.xl,
    overflow: 'hidden',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  monogram: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandSub: { letterSpacing: 1.2, textTransform: 'uppercase', marginTop: 1 },
  closeButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchBlock: { paddingHorizontal: spacing.lg, gap: spacing.sm },
  suggestCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: spacing.sm,
    gap: 6,
  },
  suggestLoading: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: 6, paddingHorizontal: 4 },
  chipWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    maxWidth: '100%',
  },
  chipMuted: { backgroundColor: colors.surfaceAlt },
  suggestRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    padding: 6,
    borderRadius: radius.md,
  },
  viewAll: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingHorizontal: 6,
    paddingVertical: 8,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    marginTop: 2,
  },
  scrollContent: { padding: spacing.lg, paddingTop: spacing.md, gap: spacing.xl, paddingBottom: spacing.xxl },
  section: { gap: spacing.sm },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 4 },
  sectionLabel: { textTransform: 'uppercase', letterSpacing: 1.3 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    minHeight: 52,
  },
  rowDivider: { borderBottomWidth: 1, borderBottomColor: colors.border },
  treeRow: { minHeight: 46, paddingVertical: 8, gap: 10 },
  treeMarker: { width: 16, height: 16, alignItems: 'center', justifyContent: 'center' },
  treeMarkerOpen: { transform: [{ rotate: '90deg' }] },
  treeDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: colors.faint },
  tile: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tileCategory: { backgroundColor: colors.primarySoft },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    paddingHorizontal: 5,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    padding: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  signInCard: {
    padding: spacing.md,
    gap: 6,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  signInActions: { flexDirection: 'row', gap: spacing.sm, marginTop: 4 },
  footer: { alignItems: 'center', gap: spacing.sm, paddingTop: spacing.xs },
  footerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: 7,
    borderRadius: radius.pill,
  },
});
