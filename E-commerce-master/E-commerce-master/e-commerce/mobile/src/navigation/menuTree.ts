import type { MenuItem } from '../api/types';

export interface MenuNode {
  id: string;
  label: string;
  url: string;
  children: MenuNode[];
}

interface Draft {
  id: string;
  label: string;
  url: string;
  parentId: string | null;
  sortOrder: number;
  active: boolean;
  children: Draft[];
}

export function buildMenuTree(items?: MenuItem[] | null): MenuNode[] {
  const drafts = new Map<string, Draft>();

  (items ?? []).forEach((item, index) => {
    const label = item.label?.trim();
    if (!label) return;
    const id = item.id?.trim() || `menu-${index + 1}`;
    if (drafts.has(id)) return;
    drafts.set(id, {
      id,
      label,
      url: (item.url ?? '').trim(),
      parentId: item.parentId?.trim() || null,
      sortOrder: Number.isFinite(item.sortOrder) ? item.sortOrder : 0,
      active: item.isActive !== false,
      children: [],
    });
  });

  // Detach nodes whose parent chain is missing or cyclic.
  const resolveParentId = (node: Draft): string | null => {
    if (!node.parentId) return null;
    const seen = new Set<string>([node.id]);
    let parentId: string | null = node.parentId;
    while (parentId) {
      if (seen.has(parentId)) return null;
      const parent = drafts.get(parentId);
      if (!parent) return null;
      seen.add(parentId);
      parentId = parent.parentId;
    }
    return node.parentId;
  };
  drafts.forEach(node => {
    node.parentId = resolveParentId(node);
  });

  const visible = (node: Draft): boolean => {
    const seen = new Set<string>();
    let current: Draft | undefined = node;
    while (current) {
      if (!current.active || seen.has(current.id)) return false;
      seen.add(current.id);
      current = current.parentId ? drafts.get(current.parentId) : undefined;
    }
    return true;
  };

  const roots: Draft[] = [];
  drafts.forEach(node => {
    if (!visible(node)) return;
    const parent = node.parentId ? drafts.get(node.parentId) : undefined;
    if (parent && visible(parent) && parent.id !== node.id) parent.children.push(node);
    else roots.push(node);
  });

  const sortNodes = (list: Draft[]) => {
    list.sort((a, b) => a.sortOrder - b.sortOrder || a.label.localeCompare(b.label));
    list.forEach(node => sortNodes(node.children));
  };
  sortNodes(roots);

  const toNode = (draft: Draft): MenuNode | null => {
    const children = draft.children.map(toNode).filter((child): child is MenuNode => child !== null);
    if (!draft.url && children.length === 0) return null;
    return { id: draft.id, label: draft.label, url: draft.url, children };
  };

  return roots.map(toNode).filter((node): node is MenuNode => node !== null);
}

export function flattenMenu(nodes: MenuNode[], depth = 0): { node: MenuNode; depth: number }[] {
  return nodes.flatMap(node => [{ node, depth }, ...flattenMenu(node.children, depth + 1)]);
}
