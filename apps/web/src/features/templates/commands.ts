import { BookmarkPlus, LayoutTemplate } from 'lucide-react';
import { DEFAULT_BOARD_TITLE } from '@freero/shared';
import { defineCommands } from '@engine';
import { DOCK_ID, addTemplate } from './lib/insert';
import { loadTemplates } from './lib/catalog/load';
import { SAVE_DIALOG_ID } from './lib/saved';

import { t as tr } from './messages';
/** Boards a ?template= link is filling right now. */
const fillingFromLink = new Set<string>();

export default defineCommands([
  {
    id: 'templates.open',
    icon: LayoutTemplate,
    label: tr('templates'),
    menus: ['board'],
    run(editor) {
      editor.openDock(editor.getDock() === DOCK_ID ? null : DOCK_ID);
    },
  },
  {
    // For other features (a retro's setup): args { id } of a built-in template. No menus.
    id: 'templates.insert',
    label: tr('insertATemplate'),
    run(editor, args) {
      loadTemplates()
        .then((all) => {
          const def = all.find((t) => t.id === args?.id);
          return def ? addTemplate(editor, def) : null;
        })
        .catch(() => editor.host.notify(tr('couldNotLoadTheTemplate'), 'error'));
    },
  },
  {
    // Deep link /board/<id>?template=<template id>: how a new board starts from a template link
    // (the dashboard's /app?template=…, which the marketing site's "Use this template" opens after
    // sign-up). An empty board gets the template; a board that already has content (the same link
    // reloaded after it was added) only opens the panel, so following it twice never adds a copy.
    // A board still untitled takes the template's name; one the person named keeps theirs.
    id: 'templates.fromLink',
    label: tr('startFromATemplate'),
    urlParam: 'template',
    run(editor, args) {
      // Once per board at a time: a second run while the first still loads the template (React
      // runs effects twice in development; a double navigation) would pass the same empty-board
      // check and add the template twice.
      const board = editor.host.board.id;
      if (fillingFromLink.has(board)) return;
      fillingFromLink.add(board);
      loadTemplates()
        .then(async (all) => {
          const def = all.find((t) => t.id === args?.template);
          if (!def || editor.getElements().length) return editor.openDock(DOCK_ID);
          const added = await addTemplate(editor, def);
          const title = editor.host.board.title.trim();
          if (added.length && (!title || title === DEFAULT_BOARD_TITLE)) await editor.host.renameBoard(def.name).catch(() => undefined);
        })
        .catch(() => editor.host.notify(tr('couldNotLoadTheTemplate'), 'error'))
        .finally(() => fillingFromLink.delete(board));
    },
  },
  // Saving copies content into the user's own template library (never writes the board), so
  // anyone who can see the board can do it — like copying — unless the board's workspace doesn't
  // let this user copy its content (Host.board.canExport; the server enforces it too).
  {
    id: 'templates.saveBoard',
    icon: BookmarkPlus,
    label: tr('saveBoardAsTemplate'),
    menus: ['board'],
    minRole: 'viewer',
    when: (editor) => editor.host.board.canExport !== false && editor.getElements().length > 0,
    run(editor) {
      editor.openPanel(SAVE_DIALOG_ID, { scope: 'board' });
    },
  },
  {
    id: 'templates.saveSelection',
    icon: BookmarkPlus,
    label: tr('saveAsTemplate'),
    menus: ['context'],
    minRole: 'viewer',
    when: (editor) => editor.host.board.canExport !== false && editor.getSelection().length > 0,
    run(editor) {
      editor.openPanel(SAVE_DIALOG_ID, { scope: 'selection' });
    },
  },
]);
