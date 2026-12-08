// Right-click menu: engine items + feature commands with menus: ['context'], laid out by section
// (CommandDefinition.menuSection) so the most-used actions stay one click away and the rest fold
// into a few named submenus — a feature without a section lands in "More ▸".
import { useStore } from 'zustand';
import { Ellipsis, Layers, Lock, Shuffle } from 'lucide-react';
import { Menu, type MenuItem } from '@ui';
import { useCore } from '../context';
import type { CommandDefinition } from '../api';
import type { EngineCore } from '../runtime/core';
import { ROLE_RANK } from '../runtime/core';
import type { Registered } from '../runtime/registry';
import { formatShortcut } from '../runtime/shortcuts';

import { t } from '../messages';
const Z_ORDER = ['engine.bringToFront', 'engine.bringForward', 'engine.sendBackward', 'engine.sendToBack'];
const WITHOUT_SELECTION = [['engine.paste', 'engine.selectAll', 'engine.zoomToFit']];
type Section = NonNullable<CommandDefinition['menuSection']>;

/** A command as a menu item (label with its live detail, icon, shortcut). */
export function commandItem({ def, feature }: Registered<CommandDefinition>, onSelect: () => void, core?: EngineCore): MenuItem {
  const detail = core && def.detail?.(core.scoped(feature));
  return {
    id: def.id,
    label: detail ? `${def.label} (${detail})` : def.label,
    icon: def.icon,
    shortcut: def.shortcut ? formatShortcut(def.shortcut) : undefined,
    danger: def.id === 'engine.delete',
    onSelect,
  };
}

/**
 * Menu items for commands, folding commands that share a `group` into one "<group> ▸" submenu
 * placed where the group's first command would be.
 */
export function groupCommands(
  regs: Array<Registered<CommandDefinition>>,
  toItem: (reg: Registered<CommandDefinition>) => MenuItem,
): MenuItem[] {
  const out: MenuItem[] = [];
  const subs = new Map<string, MenuItem[]>();
  for (const reg of regs) {
    const group = reg.def.group;
    if (!group) {
      out.push(toItem(reg));
      continue;
    }
    let list = subs.get(group);
    if (!list) {
      subs.set(group, (list = []));
      out.push({ id: `group:${group}`, label: group, icon: reg.def.icon, submenu: list, onSelect: () => undefined });
    }
    list.push(toItem(reg));
  }
  return out;
}

/** Builds menu items from engine + feature context commands available right now. */
export function contextCommandItems(core: EngineCore, opts: { withZOrder?: boolean } = {}): MenuItem[] {
  const editor = core.editor;
  const role = editor.getRole();
  const hasSel = editor.getSelection().length > 0;
  const available = (id: string) => {
    const reg = core.registry.commands.get(id);
    if (!reg) return null;
    const { def, feature } = reg;
    if (ROLE_RANK[role] < ROLE_RANK[def.minRole ?? 'editor']) return null;
    if (def.when && !def.when(core.scoped(feature))) return null;
    return reg;
  };
  const item = (id: string): MenuItem | null => {
    const reg = available(id);
    if (!reg) return null;
    return commandItem(reg, () => editor.runCommand(id), core);
  };
  const featureRegs = [...core.registry.commands.values()].filter(
    ({ def, feature }) => feature !== 'engine' && def.menus?.includes('context') && !!available(def.id),
  );
  /** Feature commands of one section (no section = "More"), "<group> ▸" folded. */
  const features = (section: Section | null): MenuItem[] =>
    groupCommands(
      featureRegs.filter((r) => (r.def.menuSection ?? null) === section),
      (reg) => item(reg.def.id)!,
    );
  const present = (items: Array<MenuItem | null>) => items.filter((i): i is MenuItem => !!i);
  /** "<label> ▸" around `items` — or the item itself when it is the only one, nothing when none. */
  const submenu = (id: string, label: string, icon: CommandDefinition['icon'], items: MenuItem[]): MenuItem[] =>
    items.length > 1 ? [{ id, label, icon, submenu: items, onSelect: () => undefined }] : items;

  const out: MenuItem[] = [];
  const push = (items: MenuItem[]) => {
    if (!items.length) return;
    if (out.length) out.push({ divider: true });
    out.push(...items);
  };
  if (!hasSel) {
    // A few items only: nothing to fold.
    for (const g of WITHOUT_SELECTION) push(present(g.map(item)));
    push(featureRegs.length ? groupCommands(featureRegs, (reg) => item(reg.def.id)!) : []);
    return out;
  }
  push(features('item'));
  push(present([item('engine.cut'), item('engine.copy'), ...features('edit'), item('engine.paste'), item('engine.duplicate')]));
  push([...features('collaborate'), ...present([item('engine.copyLink')])]);
  push([
    ...(opts.withZOrder === false ? [] : submenu('menu:arrange', t('arrange'), Layers, present(Z_ORDER.map(item)))),
    ...present([item('engine.group'), item('engine.ungroup')]),
    ...submenu('menu:lock', t('lock'), Lock, present([item('engine.lock'), item('engine.protectLock')])),
    ...features('arrange'),
  ]);
  push([
    ...submenu('menu:turnInto', t('turnInto'), Shuffle, features('transform')),
    ...features('ai'),
    ...submenu('menu:more', t('more'), Ellipsis, features(null)),
  ]);
  push(present([item('engine.delete')]));
  return out;
}

export function ContextMenu() {
  const core = useCore();
  const menu = useStore(core.ui, (s) => s.contextMenu);
  useStore(core.ui, (s) => s.selection);
  if (!menu) return null;
  const items = contextCommandItems(core);
  if (!items.length) return null;
  const anchor = new DOMRect(menu.x, menu.y, 0, 0);
  return (
    <Menu
      open
      // Deferred so a command run from the menu can still read where it was opened (paste).
      onClose={() => setTimeout(() => core.ui.setState({ contextMenu: null }), 0)}
      anchor={anchor}
      side="bottom"
      align="start"
      minWidth={230}
      items={items}
      aria-label={t('contextMenu')}
    />
  );
}
