import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  signal,
} from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { MenuItem } from '../../core/models/api.models';
import { Icon } from '../../shared/components/icon/icon';

export interface MenuNode {
  id: string;
  label: string;
  url: string;
  children: MenuNode[];
}

interface MenuRecord {
  id: string;
  parentId: string | null;
  label: string;
  url: string;
  sortOrder: number;
  isActive: boolean;
}

/**
 * Turns the flat settings menu list (linked by parentId) into an ordered tree of
 * active items. Inactive parents hide their whole subtree, and orphaned items are
 * promoted to the top level so they never silently disappear.
 */
export function buildMenuTree(items: MenuItem[] | null | undefined): MenuNode[] {
  const records = new Map<string, MenuRecord>();
  (items ?? []).forEach((item, index) => {
    const label = (item.label ?? '').trim();
    if (!label) return;
    const id = (item.id ?? '').trim() || `menu-${index + 1}`;
    if (records.has(id)) return;
    records.set(id, {
      id,
      parentId: (item.parentId ?? '')?.trim() || null,
      label,
      url: (item.url ?? '').trim(),
      sortOrder: Number(item.sortOrder) || 0,
      isActive: item.isActive !== false,
    });
  });

  const parentOf = new Map<string, string | null>();
  for (const record of records.values()) {
    let parentId = record.parentId;
    if (parentId && (!records.has(parentId) || parentId === record.id)) parentId = null;
    if (parentId) {
      const trail = new Set<string>([record.id]);
      let cursor: string | null = parentId;
      while (cursor) {
        if (trail.has(cursor)) {
          parentId = null;
          break;
        }
        trail.add(cursor);
        cursor = records.get(cursor)?.parentId ?? null;
      }
    }
    parentOf.set(record.id, parentId);
  }

  const isVisible = (id: string): boolean => {
    const seen = new Set<string>();
    let cursor: string | null = id;
    while (cursor) {
      if (seen.has(cursor)) return false;
      seen.add(cursor);
      const record = records.get(cursor);
      if (!record || !record.isActive) return false;
      cursor = parentOf.get(cursor) ?? null;
    }
    return true;
  };

  const nodes = new Map<string, MenuNode>();
  for (const record of records.values()) {
    if (!isVisible(record.id)) continue;
    nodes.set(record.id, { id: record.id, label: record.label, url: record.url, children: [] });
  }

  const roots: MenuNode[] = [];
  for (const record of records.values()) {
    const node = nodes.get(record.id);
    if (!node) continue;
    const parentId = parentOf.get(record.id) ?? null;
    const parent = parentId ? nodes.get(parentId) : undefined;
    if (parent) parent.children.push(node);
    else roots.push(node);
  }

  const byOrder = (a: MenuNode, b: MenuNode): number =>
    (records.get(a.id)?.sortOrder ?? 0) - (records.get(b.id)?.sortOrder ?? 0) ||
    a.label.localeCompare(b.label);

  const prune = (list: MenuNode[]): MenuNode[] =>
    list
      .map((node) => ({ ...node, children: prune(node.children) }))
      .filter((node) => node.url.length > 0 || node.children.length > 0);

  roots.sort(byOrder);
  for (const node of nodes.values()) node.children.sort(byOrder);

  return prune(roots);
}

@Component({
  selector: 'app-menu-nav',
  standalone: true,
  imports: [RouterLink, RouterLinkActive, NgTemplateOutlet, Icon],
  template: `
    <ng-template #node let-item let-depth="depth">
      @if (item.children.length) {
        <div class="relative" [class.w-full]="variant() === 'mobile'">
          <button
            type="button"
            [attr.aria-expanded]="isOpen(item, depth)"
            aria-haspopup="true"
            [class]="triggerClass(depth)"
            (click)="toggle(item, depth)"
          >
            <span>{{ item.label }}</span>
            <app-icon
              name="chevron-down"
              [size]="12"
              class="transition-transform duration-200"
              [class.rotate-180]="isOpen(item, depth)"
            />
          </button>
          @if (isOpen(item, depth)) {
            <div [class]="panelClass(depth)">
              @for (child of item.children; track child.id) {
                <ng-container *ngTemplateOutlet="node; context: { $implicit: child, depth: depth + 1 }" />
              }
            </div>
          }
        </div>
      } @else if (item.url) {
        @if (isExternal(item.url)) {
          <a [href]="item.url" target="_blank" rel="noopener" [class]="linkClass(depth)">{{ item.label }}</a>
        } @else {
          <a
            [routerLink]="item.url"
            routerLinkActive="text-ink-950"
            [class]="linkClass(depth)"
            (click)="reset()"
          >
            {{ item.label }}
          </a>
        }
      } @else {
        <span [class]="linkClass(depth)">{{ item.label }}</span>
      }
    </ng-template>

    @if (variant() === 'desktop') {
      <div class="flex items-center gap-7">
        @for (item of items(); track item.id) {
          <ng-container *ngTemplateOutlet="node; context: { $implicit: item, depth: 0 }" />
        }
      </div>
    } @else {
      <div class="space-y-1">
        @for (item of items(); track item.id) {
          <ng-container *ngTemplateOutlet="node; context: { $implicit: item, depth: 0 }" />
        }
      </div>
    }
  `,
})
export class MenuNav {
  readonly items = input<MenuNode[]>([]);
  readonly variant = input<'desktop' | 'mobile'>('desktop');

  private readonly openPath = signal<string[]>([]);

  constructor() {
    const document = inject(DOCUMENT);
    const host = inject(ElementRef<HTMLElement>);
    const router = inject(Router);
    const destroyRef = inject(DestroyRef);

    const onDocumentClick = (event: MouseEvent) => {
      if (!host.nativeElement.contains(event.target as Node)) this.reset();
    };
    document.addEventListener('click', onDocumentClick);
    const navigation = router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.reset());

    destroyRef.onDestroy(() => {
      document.removeEventListener('click', onDocumentClick);
      navigation.unsubscribe();
    });
  }

  isOpen(node: MenuNode, depth: number): boolean {
    return this.openPath()[depth] === node.id;
  }

  toggle(node: MenuNode, depth: number): void {
    const current = this.openPath();
    if (current[depth] === node.id) {
      this.openPath.set(current.slice(0, depth));
      return;
    }
    this.openPath.set([...current.slice(0, depth), node.id]);
  }

  reset(): void {
    if (this.openPath().length) this.openPath.set([]);
  }

  isExternal(url: string): boolean {
    return /^https?:\/\//i.test(url);
  }

  triggerClass(depth: number): string {
    if (this.variant() === 'mobile') {
      return depth === 0
        ? 'flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium text-ink-800 transition hover:bg-white'
        : 'flex w-full items-center justify-between rounded-xl px-3 py-2 text-sm text-ink-700 transition hover:bg-white';
    }
    return depth === 0
      ? 'relative flex items-center gap-1 py-1 text-sm font-medium text-ink-700 transition hover:text-ink-950'
      : 'flex w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm text-ink-700 transition hover:bg-ink-50';
  }

  linkClass(depth: number): string {
    if (this.variant() === 'mobile') {
      return depth === 0
        ? 'block rounded-xl px-3 py-2.5 text-sm font-medium text-ink-800 transition hover:bg-white'
        : 'block rounded-xl px-3 py-2 text-sm text-ink-700 transition hover:bg-white';
    }
    return depth === 0
      ? 'link-underline relative py-1 text-sm font-medium text-ink-700 after:bg-gold-500'
      : 'block rounded-lg px-3 py-2 text-sm text-ink-700 transition hover:bg-ink-50';
  }

  panelClass(depth: number): string {
    if (this.variant() === 'mobile') {
      return 'mt-1 space-y-1 border-l border-ink-200 pl-3';
    }
    return depth === 0
      ? 'absolute left-0 top-full z-50 mt-2 min-w-56 rounded-2xl border border-ink-100 bg-white p-2 shadow-[var(--shadow-luxe)]'
      : 'absolute left-full top-0 z-50 ml-1 min-w-52 rounded-2xl border border-ink-100 bg-white p-2 shadow-[var(--shadow-luxe)]';
  }
}
