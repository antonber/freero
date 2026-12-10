import { Lightbulb, MessageSquareWarning, Sparkles } from 'lucide-react';
import { defineCommands } from '@engine';

import { t } from './messages';
// The dialog itself is the app's (it works on every page, not only on boards): the board menu and
// the shortcut hand over to it through the Host. Not for abuse — that is features/report.
export default defineCommands([
  {
    id: 'problem-report.open',
    icon: MessageSquareWarning,
    label: t('reportAProblem'),
    // The same on every page (the app answers it outside boards).
    shortcut: 'mod+alt+p',
    menus: ['board'],
    minRole: 'viewer',
    when: (editor) => !!editor.host.reportProblem,
    run(editor) {
      editor.host.reportProblem?.({ role: editor.getRole() });
    },
  },
  // Ideas for improving Freero (/ideas): its own page, in a new tab so the board stays open.
  {
    id: 'problem-report.suggestIdea',
    icon: Lightbulb,
    label: t('suggestAnIdea'),
    menus: ['board'],
    minRole: 'viewer',
    when: (editor) => !!editor.host.reportProblem,
    run() {
      window.open('/ideas', '_blank', 'noopener');
    },
  },
  // What's new on freero.app (the site's /changelog), beside the ideas many of its entries came from.
  {
    id: 'problem-report.whatsNew',
    icon: Sparkles,
    label: t('whatsNew'),
    menus: ['board'],
    minRole: 'viewer',
    when: (editor) => !!editor.host.reportProblem,
    run() {
      window.open('/changelog', '_blank', 'noopener');
    },
  },
]);
