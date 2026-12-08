import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Columns3, ListChecks, Maximize2, SlidersHorizontal, Table2 } from 'lucide-react';
import { defineCommands, type CommandDefinition, type Editor } from '@engine';
import { addColumn, canMove, moveSelection, moveToColumn, type MoveDir } from './lib/actions';
import { FIELDS_PANEL, FOCUS_PANEL, VIEW_PANEL } from './lib/constants';
import { addTab, addTableTab, deleteTab, renameTab, setMyView, switchTab } from './lib/tabs';
import { setFocus } from './lib/focusSettings';
import { fieldsTarget } from './lib/schema';
import { LAYOUT_NAMES, PROJECTION_LAYOUTS, cleanFilter, isProjectionLayout, type ProjectionLayout } from '@freero/shared';
import { saveViewForEveryone, setDensity, setMyCardDisplay, setMyFilter, setSort, setViewLocked } from './lib/view';
import { setGroupBy, setSwimlanes } from './lib/group';
import { createFromRows } from './lib/fromRows';
import { addLinkedView, renameLinkedView, resetMyLinkedView, saveLinkedViewForEveryone, selectedLinkedView, setLinkedLayout, setLinkedLocked, setMyLinkedView, sourceOf } from './lib/linked';
import { LAYOUT_ICONS } from './lib/TabStrip';

import { t } from './messages';
const selectedKanban = (editor: Editor) => {
  const sel = editor.getSelection();
  const el = sel.length === 1 ? editor.getElement(sel[0]) : undefined;
  return el?.type === 'kanban' && !el.locked ? el : null;
};

/** The one selected kanban (locked or not: a linked view changes nothing on it). */
const oneKanban = (editor: Editor) => {
  const sel = editor.getSelection();
  const el = sel.length === 1 ? editor.getElement(sel[0]) : undefined;
  return el?.type === 'kanban' ? el : null;
};

/** "Add linked view ▸ Table / List / Calendar / Timeline" on a selected kanban: a view of its cards beside it, for everyone (editors). */
const addLinked = (layout: ProjectionLayout): CommandDefinition => ({
  id: `kanban.addLinkedView.${layout}`,
  label: LAYOUT_NAMES[layout],
  icon: LAYOUT_ICONS[layout],
  group: t('addLinkedView'),
  menus: ['context'],
  menuSection: 'item',
  when: (editor) => !!oneKanban(editor) && editor.mayAdd('kanbanview'),
  run(editor) {
    const k = oneKanban(editor);
    if (k) addLinkedView(editor, k.id, layout);
  },
});

/**
 * Arrow keys on items stacked in a kanban move them between and within columns (the layout
 * would put a nudged item straight back). Only while the move is possible: at the edge the key
 * falls through to the engine's nudge, which the layout undoes, so nothing happens.
 */
const move = (dir: MoveDir, label: string, icon: CommandDefinition['icon'], shortcut: string): CommandDefinition => ({
  id: `kanban.move${dir[0].toUpperCase()}${dir.slice(1)}`,
  label,
  icon,
  shortcut,
  menus: ['context'],
  menuSection: 'item',
  when: (editor) => canMove(editor, dir),
  run: (editor) => void moveSelection(editor, dir),
});

export default defineCommands([
  {
    id: 'kanban.addColumn',
    label: t('addColumn'),
    icon: Columns3,
    menus: ['context'],
    menuSection: 'item',
    when: (editor) => !!selectedKanban(editor),
    run(editor) {
      const k = selectedKanban(editor);
      if (k) addColumn(editor, k.id);
    },
  },
  {
    // The card feature sets a card's column field ("Stage") through this: on the board the column
    // a card stands in IS that value, and only the kanban knows where its columns are. Args
    // { id, column } (a column id of the kanban the item is in).
    id: 'kanban.moveToColumn',
    label: t('moveToColumn'),
    run(editor, args) {
      if (typeof args?.id === 'string' && typeof args.column === 'string') moveToColumn(editor, args.id, args.column);
    },
  },
  {
    // A new kanban from rows another feature hands over (the table's "Convert to kanban", step 3e):
    // args { rows: KanbanRowsInput (@freero/shared), at?: top-left, id?: the id it should get,
    // frameId? }. The kanban and its cards are made here, in the caller's transaction.
    id: 'kanban.createFromRows',
    label: t('makeAKanbanFromRows'),
    run(editor, args) {
      if (args?.rows) createFromRows(editor, args);
    },
  },
  {
    id: 'kanban.editFields',
    label: t('editFields'),
    icon: ListChecks,
    menus: ['context'],
    menuSection: 'item',
    minRole: 'viewer',
    when: (editor) => !!fieldsTarget(editor),
    run: (editor) => editor.openDock(FIELDS_PANEL),
  },
  {
    // What a kanban's cards show (lib/view.ts). Args { id (the kanban), show?: field ids,
    // color?: 'own' | 'group' | field id } change this person's own view (any role); density?:
    // 'compact' | 'comfortable' changes card sizes, so it is saved for everyone (editors).
    id: 'kanban.setCardDisplay',
    label: t('changeWhatCardsShow'),
    minRole: 'viewer',
    run(editor, args) {
      const id = typeof args?.id === 'string' ? args.id : null;
      if (!id) return;
      const show = Array.isArray(args?.show) && args.show.every((x) => typeof x === 'string') ? (args.show as string[]) : undefined;
      const color = typeof args?.color === 'string' ? args.color : undefined;
      if (show || color) setMyCardDisplay(editor, id, { ...(show ? { show } : {}), ...(color ? { color } : {}) });
      if ((args?.density === 'compact' || args?.density === 'comfortable') && editor.can('editor')) setDensity(editor, id, args.density);
    },
  },
  {
    // Columns by another field (lib/group.ts): args { id (the kanban), field (a single select,
    // person or checkbox field id; 'stage' is the column field) }. Moves the cards; one undo step.
    id: 'kanban.groupBy',
    label: t('groupCardsBy'),
    run(editor, args) {
      if (typeof args?.id === 'string' && typeof args.field === 'string') setGroupBy(editor, args.id, args.field);
    },
  },
  {
    // Swimlanes: args { id, field } (null: none). One undo step with the re-stack.
    id: 'kanban.setSwimlanes',
    label: t('swimlanesBy'),
    run(editor, args) {
      if (typeof args?.id === 'string' && (typeof args.field === 'string' || args.field === null)) setSwimlanes(editor, args.id, args.field);
    },
  },
  {
    // This person's own filter on kanban { id, filter } (a ViewFilter, null: none): it fades the
    // cards it leaves out, for them only, until an editor saves it for everyone. Any role.
    id: 'kanban.setMyFilter',
    label: t('filterCardsForMe'),
    minRole: 'viewer',
    run(editor, args) {
      if (typeof args?.id === 'string') setMyFilter(editor, args.id, cleanFilter(args.filter, { personal: true }));
    },
  },
  {
    // Sorts every column of kanban { id } by { sort: [{ field, dir }] } ([]: manual order again).
    // Moves the real cards, so it is saved for everyone (editors). One undo step.
    id: 'kanban.setSort',
    label: t('sortCardsBy'),
    run(editor, args) {
      if (typeof args?.id === 'string' && Array.isArray(args.sort)) setSort(editor, args.id, args.sort as never);
    },
  },
  {
    // Locks or unlocks the saved view of kanban { id, locked }: only whoever locked it and the
    // board's owners change it then (everyone keeps their own view settings). Editors.
    id: 'kanban.lockView',
    label: t('lockView'),
    run(editor, args) {
      if (typeof args?.id === 'string' && typeof args.locked === 'boolean') setViewLocked(editor, args.id, args.locked);
    },
  },
  {
    // "Save for everyone": this person's own view of kanban { id } becomes its saved view.
    id: 'kanban.saveViewForEveryone',
    label: t('saveViewForEveryone'),
    run(editor, args) {
      if (typeof args?.id === 'string') saveViewForEveryone(editor, args.id);
    },
  },
  {
    id: 'kanban.viewSettings',
    label: t('viewSettings'),
    icon: SlidersHorizontal,
    menus: ['context'],
    menuSection: 'item',
    minRole: 'viewer',
    when: (editor) => !!fieldsTarget(editor),
    run: (editor) => editor.openDock(VIEW_PANEL),
  },
  {
    // Focus mode (lib/Focus.tsx): the kanban the selection points at as a page of its own,
    // arranged my way. Args { id } name another kanban. Any role.
    id: 'kanban.openFocus',
    label: t('openInFocusMode'),
    icon: Maximize2,
    menus: ['context'],
    menuSection: 'item',
    minRole: 'viewer',
    when: (editor) => !!fieldsTarget(editor),
    run(editor, args) {
      const id = typeof args?.id === 'string' ? args.id : fieldsTarget(editor)?.id;
      if (id) editor.openPanel(FOCUS_PANEL, { id });
    },
  },
  {
    // View tabs (lib/tabs.ts). Adds a { layout: 'table' | 'list' | 'calendar' | 'timeline' } tab to
    // kanban { id } for everyone ({ name? }) and shows it to me. Editors; one undo step.
    id: 'kanban.addTab',
    label: t('addAViewTab'),
    run(editor, args) {
      if (typeof args?.id === 'string' && isProjectionLayout(args.layout)) addTab(editor, args.id, args.layout, typeof args.name === 'string' ? args.name : undefined);
    },
  },
  {
    // A table tab (3a's command).
    id: 'kanban.addTableTab',
    label: t('addATableTab'),
    icon: Table2,
    run(editor, args) {
      if (typeof args?.id === 'string') addTableTab(editor, args.id, typeof args.name === 'string' ? args.name : undefined);
    },
  },
  {
    // Looks at tab { tab } of kanban { id }, for me only (any role); "Save for everyone" makes it everyone's.
    id: 'kanban.showTab',
    label: t('showTab'),
    minRole: 'viewer',
    run(editor, args) {
      if (typeof args?.id === 'string' && typeof args.tab === 'string') switchTab(editor, args.id, args.tab);
    },
  },
  {
    // Renames tab { tab } of kanban { id } to { name } for everyone. Editors.
    id: 'kanban.renameTab',
    label: t('renameTab'),
    run(editor, args) {
      if (typeof args?.id === 'string' && typeof args.tab === 'string' && typeof args.name === 'string') renameTab(editor, args.id, args.tab, args.name);
    },
  },
  {
    // Deletes table tab { tab } of kanban { id } for everyone (never the board tab). Editors.
    id: 'kanban.deleteTab',
    label: t('deleteTab'),
    run(editor, args) {
      if (typeof args?.id === 'string' && typeof args.tab === 'string') deleteTab(editor, args.id, args.tab);
    },
  },
  {
    // My own settings of tab { tab } of kanban { id } (any role), until I save them for everyone:
    // any tab's filter / sort; a table's or a list's columns; a list's groupBy (null: no groups);
    // a calendar's date (a date field id); a timeline's start, end, scale and lanesBy (null: none).
    id: 'kanban.setMyView',
    label: t('arrangeATabForMe'),
    minRole: 'viewer',
    run(editor, args) {
      if (typeof args?.id !== 'string' || typeof args.tab !== 'string') return;
      const { id, tab, ...patch } = args;
      setMyView(editor, id, tab, patch);
    },
  },
  {
    // 3a's name for the same, on a table tab.
    id: 'kanban.setMyTable',
    label: t('arrangeATableForMe'),
    minRole: 'viewer',
    run(editor, args) {
      if (typeof args?.id !== 'string' || typeof args.tab !== 'string') return;
      const { id, tab, ...patch } = args;
      setMyView(editor, id, tab, patch);
    },
  },
  {
    // My focus-mode arrangement of kanban { id }: { groupBy? (a field id, null: none), density?,
    // filter?, sort?, columns? }. Any role; nothing changes for anyone else.
    id: 'kanban.setFocus',
    label: t('arrangeFocusMode'),
    minRole: 'viewer',
    run(editor, args) {
      if (typeof args?.id !== 'string') return;
      const { id, ...patch } = args;
      setFocus(editor, id, patch as never);
    },
  },
  ...PROJECTION_LAYOUTS.map(addLinked),
  {
    // A linked view of kanban { id } beside it (step 3c): { layout } (table, list, calendar,
    // timeline), { name? }, or { from: a projection tab of the kanban } to place that tab as I see
    // it. Editors; one undo step; the new view is selected.
    id: 'kanban.addLinkedView',
    label: t('addALinkedView'),
    run(editor, args) {
      if (typeof args?.id !== 'string') return;
      const layout = isProjectionLayout(args.layout) ? args.layout : 'table';
      addLinkedView(editor, args.id, layout, { name: typeof args.name === 'string' ? args.name : undefined, from: typeof args.from === 'string' ? args.from : undefined });
    },
  },
  {
    // My own settings of linked view { id } (any role) until I save them for everyone: the same
    // settings a tab of its layout takes (kanban.setMyView).
    id: 'kanban.setMyLinkedView',
    label: t('arrangeALinkedViewFor'),
    minRole: 'viewer',
    run(editor, args) {
      if (typeof args?.id !== 'string') return;
      const { id, ...patch } = args;
      setMyLinkedView(editor, id, patch);
    },
  },
  {
    // Linked view { id }: my settings become its saved view ({ reset: true }: drop mine instead).
    id: 'kanban.saveLinkedView',
    label: t('saveALinkedViewFor'),
    minRole: 'viewer',
    run(editor, args) {
      if (typeof args?.id !== 'string') return;
      if (args.reset === true) resetMyLinkedView(editor, args.id);
      else saveLinkedViewForEveryone(editor, args.id);
    },
  },
  {
    // Linked view { id } for everyone: { name }, { layout }, { locked }. Editors.
    id: 'kanban.configureLinkedView',
    label: t('changeALinkedView'),
    run(editor, args) {
      if (typeof args?.id !== 'string') return;
      if (typeof args.name === 'string') renameLinkedView(editor, args.id, args.name);
      if (isProjectionLayout(args.layout)) setLinkedLayout(editor, args.id, args.layout);
      if (typeof args.locked === 'boolean') setLinkedLocked(editor, args.id, args.locked);
    },
  },
  {
    // From a selected linked view: its kanban, selected and in view.
    id: 'kanban.showLinkedSource',
    label: t('showItsKanban'),
    icon: Columns3,
    menus: ['context'],
    menuSection: 'item',
    minRole: 'viewer',
    when: (editor) => {
      const lv = selectedLinkedView(editor);
      return !!lv && !!sourceOf(editor, lv);
    },
    run(editor) {
      const lv = selectedLinkedView(editor);
      const k = lv && sourceOf(editor, lv);
      if (!k) return;
      editor.select([k.id]);
      editor.zoomToFit([k.id], { animate: true, padding: 48 });
    },
  },
  move('left', t('moveToPreviousColumn'), ArrowLeft, 'arrowleft'),
  move('right', t('moveToNextColumn'), ArrowRight, 'arrowright'),
  move('up', t('moveUpInColumn'), ArrowUp, 'arrowup'),
  move('down', t('moveDownInColumn'), ArrowDown, 'arrowdown'),
]);

