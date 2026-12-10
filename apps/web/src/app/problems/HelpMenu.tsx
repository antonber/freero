// The "?" in the top bar of the dashboard and the settings page: help, "Report a problem…", the ideas page and what's new.
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ChartNoAxesColumn, CircleHelp, LifeBuoy, Lightbulb, MessageSquareWarning, Sparkles } from 'lucide-react';
import { IconButton, Menu, useToast } from '@ui';
import { toggleAnalytics, useAnalyticsState } from '../analytics/bridge';
import { PROBLEM_SHORTCUT, useProblemReport } from './ProblemReport';

import { t } from '../messages';
export function HelpMenu({ size = 40, className }: { size?: 32 | 40; className?: string }) {
  const { open, available } = useProblemReport();
  const ref = useRef<HTMLButtonElement>(null);
  const [menu, setMenu] = useState(false);
  const analytics = useAnalyticsState();
  const notify = useToast();
  const navigate = useNavigate();
  return (
    <>
      <IconButton ref={ref} className={className} size={size} icon={CircleHelp} label={t('help')} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((o) => !o)} />
      <Menu
        open={menu}
        onClose={() => setMenu(false)}
        anchor={ref.current}
        align="end"
        minWidth={230}
        aria-label={t('help')}
        items={[
          ...(available ? [{ id: 'problem', label: t('reportAProblem2'), icon: MessageSquareWarning, shortcut: PROBLEM_SHORTCUT, onSelect: () => open() }] : []),
          { id: 'ideas', label: t('suggestAnIdea'), icon: Lightbulb, onSelect: () => navigate('/ideas') },
          { id: 'whatsNew', label: t('whatsNew'), icon: Sparkles, onSelect: () => window.open('/changelog', '_blank', 'noopener') },
          { id: 'support', label: t('helpAndSupport'), icon: LifeBuoy, onSelect: () => window.open('/support', '_blank', 'noopener') },
          // Where this server measures with Google Analytics: this browser's opt-out (a GPC / Do Not Track signal can't be overridden).
          ...(analytics
            ? [
                {
                  id: 'analytics',
                  // The words in the interface's language (runtime.ts's toggleLabel is the site footer's English).
                  label: analytics === 'on' ? t('analytics.turnOff') : analytics === 'off' ? t('analytics.turnOn') : t('analytics.signal'),
                  icon: ChartNoAxesColumn,
                  disabled: analytics === 'signal',
                  disabledReason: t('yourBrowserSendsGlobalPrivacy'),
                  onSelect: () => {
                    toggleAnalytics();
                    notify(analytics === 'on' ? t('analyticsIsOffInThis') : t('analyticsIsOnAgainIn'), 'success');
                  },
                },
              ]
            : []),
        ]}
      />
    </>
  );
}
