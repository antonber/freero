// /operator?view=ideas — what people suggested on /ideas. Newest first, by status (or the hidden
// ones); each card has the idea, its votes and who posted it, and the operator says where it
// stands, merges a duplicate into another idea (its votes move there) or hides it. Moving an idea
// along tells everyone who voted for it.
import { useCallback, useEffect, useState } from 'react';
import { IDEA_STATUSES, type IdeaForOperator, type IdeaStatus } from '@freero/shared';
import { Button, Select, Spinner, useToast } from '@ui';
import { api, ApiError } from '../../api/client';
import { relativeTime } from '../../lib/time';

import { t } from './messages';
type Filter = IdeaStatus | 'all' | 'hidden';
const STATUS_LABEL: Record<IdeaStatus, string> = {
  open: t('ideaOpen'),
  planned: t('ideaPlanned'),
  in_progress: t('ideaInProgress'),
  done: t('ideaDone'),
  declined: t('ideaDeclined'),
};
const FILTERS: Array<{ value: Filter; label: string }> = [
  ...IDEA_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] })),
  { value: 'hidden', label: t('ideaHidden') },
  { value: 'all', label: t('all') },
];
const STATUS_OPTIONS = IDEA_STATUSES.map((s) => ({ value: s, label: STATUS_LABEL[s] }));
const TONE: Record<IdeaStatus, string> = { open: 'warn', planned: 'ok', in_progress: 'ok', done: 'muted', declined: 'muted' };
const message = (e: unknown) => (e instanceof ApiError ? e.message : t('somethingWentWrongTryAgain'));

export function IdeasView({ version }: { version: number }) {
  const notify = useToast();
  const [filter, setFilter] = useState<Filter>('open');
  const [ideas, setIdeas] = useState<IdeaForOperator[] | null>(null);
  // Ideas to merge into: every shown one, whatever the filter.
  const [targets, setTargets] = useState<IdeaForOperator[]>([]);

  const load = useCallback(() => {
    setIdeas(null);
    api.operatorIdeas(filter).then(
      (r) => setIdeas(r.ideas),
      (e) => {
        notify(message(e), 'error');
        setIdeas([]);
      },
    );
    api.operatorIdeas('all').then((r) => setTargets(r.ideas.filter((i) => !i.hidden && !i.duplicateOf)), () => undefined);
  }, [filter, notify]);
  useEffect(() => load(), [load, version]);

  const changed = (c: IdeaForOperator) => setIdeas((cur) => cur?.map((x) => (x.id === c.id ? c : x)) ?? cur);

  return (
    <main className="fr-op__queue" aria-label={t('ideas')}>
      <div className="fr-op-listings__bar">
        <Select<Filter> aria-label={t('status')} value={filter} onChange={setFilter} options={FILTERS} />
      </div>
      {ideas === null ? (
        <Spinner size={22} label={t('loadingIdeas')} />
      ) : ideas.length === 0 ? (
        <p className="fr-op__empty">{t('none')}</p>
      ) : (
        ideas.map((i) => <IdeaCard key={i.id} idea={i} targets={targets.filter((x) => x.id !== i.id)} onChanged={changed} />)
      )}
    </main>
  );
}

function IdeaCard({ idea: i, targets, onChanged }: { idea: IdeaForOperator; targets: IdeaForOperator[]; onChanged: (i: IdeaForOperator) => void }) {
  const notify = useToast();
  const [busy, setBusy] = useState(false);
  const save = async (patch: Parameters<typeof api.updateIdea>[1], done: string) => {
    setBusy(true);
    try {
      onChanged((await api.updateIdea(i.id, patch)).idea);
      notify(done, 'success');
    } catch (e) {
      notify(message(e), 'error');
    } finally {
      setBusy(false);
    }
  };
  const mergedInto = i.duplicateOf ? targets.find((x) => x.id === i.duplicateOf) : null;

  return (
    <article className="fr-op-card">
      <div className="fr-op-card__head">
        <span className={`fr-op-chip fr-op-chip--${i.hidden ? 'danger' : TONE[i.status]}`}>{i.hidden ? t('ideaHidden') : STATUS_LABEL[i.status]}</span>
        <h2 className="fr-op-card__board">{i.title}</h2>
        <span className="fr-op-card__when" title={new Date(i.createdAt).toLocaleString()}>
          {relativeTime(i.createdAt, Date.now())}
        </span>
      </div>
      {i.body ? <blockquote className="fr-op-card__message">{i.body}</blockquote> : null}
      <dl className="fr-op-card__facts">
        <dt>{t('votes')}</dt>
        <dd>{i.votes}</dd>
        <dt>{t('postedBy')}</dt>
        <dd>{i.author ? `${i.author.name} <${i.author.email}>` : t('anAccountThatIsGone')}</dd>
        {i.duplicateOf ? (
          <>
            <dt>{t('mergedInto')}</dt>
            <dd>{mergedInto?.title ?? i.duplicateOf}</dd>
          </>
        ) : null}
      </dl>
      <div className="fr-op-card__actions">
        <Select<IdeaStatus>
          aria-label={t('status')}
          value={i.status}
          disabled={busy}
          onChange={(status) => void save({ status }, status === 'open' ? t('saved') : t('savedVotersWereTold'))}
          options={STATUS_OPTIONS}
        />
        {i.duplicateOf ? (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void save({ duplicateOf: null }, t('saved'))}>
            {t('undoMerge')}
          </Button>
        ) : targets.length ? (
          <Select<string>
            aria-label={t('mergeInto')}
            value=""
            disabled={busy}
            onChange={(duplicateOf) => duplicateOf && void save({ duplicateOf }, t('mergedItsVotesMoved'))}
            options={[{ value: '', label: t('mergeInto') }, ...targets.map((x) => ({ value: x.id, label: `${x.title} (${x.votes})` }))]}
          />
        ) : null}
        <Button size="sm" variant={i.hidden ? 'secondary' : 'danger'} disabled={busy} onClick={() => void save({ hidden: !i.hidden }, i.hidden ? t('shownAgain') : t('hidden'))}>
          {i.hidden ? t('showAgain') : t('hide')}
        </Button>
      </div>
    </article>
  );
}
