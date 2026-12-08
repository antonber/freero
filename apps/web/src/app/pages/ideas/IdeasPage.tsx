// /ideas — suggestions for improving Freero (server modules/ideas). Anyone reads them; people signed
// in with a confirmed address suggest ideas and vote, one vote each. Ideas similar to what you are
// typing show under the title, so a person votes for the one that exists instead of posting it
// again. Everything people wrote is shown as text. ?idea=<id> (a notification's link) scrolls to
// that idea.
import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronUp, Lightbulb } from 'lucide-react';
import { MAX_IDEA_BODY, MAX_IDEA_TITLE, type Idea, type IdeaListResponse, type IdeaSort, type IdeaStatus } from '@freero/shared';
import { Button, Input, Logo, SegmentedControl, Select, Spinner, TextArea, useToast } from '@ui';
import { api, ApiError } from '../../api/client';
import { useAuth } from '../../auth/AuthContext';
import { loginPath } from '../../lib/nav';
import { relativeTime } from '../../lib/time';
import { t } from './messages';
import './IdeasPage.css';

type Filter = IdeaStatus | 'all';

export const IDEA_STATUS_LABEL: Record<IdeaStatus, string> = {
  open: t('statusOpen'),
  planned: t('statusPlanned'),
  in_progress: t('statusInProgress'),
  done: t('statusDone'),
  declined: t('statusDeclined'),
};
const FILTERS: Array<{ value: Filter; label: string }> = [
  { value: 'all', label: t('allIdeas') },
  { value: 'open', label: IDEA_STATUS_LABEL.open },
  { value: 'planned', label: IDEA_STATUS_LABEL.planned },
  { value: 'in_progress', label: IDEA_STATUS_LABEL.in_progress },
  { value: 'done', label: IDEA_STATUS_LABEL.done },
  { value: 'declined', label: IDEA_STATUS_LABEL.declined },
];
const VOTABLE: readonly IdeaStatus[] = ['open', 'planned', 'in_progress'];
const message = (e: unknown) => (e instanceof ApiError ? e.message : t('somethingWentWrong'));

/** Words worth matching on (not "the", "a", "add"…): what makes two ideas look alike. */
const keyWords = (s: string) =>
  s
    .toLowerCase()
    .split(/[^\p{L}\p{N}]+/u)
    .filter((w) => w.length >= 4);

export function IdeasPage() {
  const { user } = useAuth();
  const notify = useToast();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const focusId = params.get('idea');
  const [sort, setSort] = useState<IdeaSort>('top');
  const [filter, setFilter] = useState<Filter>('all');
  const [data, setData] = useState<IdeaListResponse | null>(null);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [posting, setPosting] = useState(false);
  const [voting, setVoting] = useState<string | null>(null);
  const focused = useRef(false);

  const load = useCallback(() => {
    api.ideas({ sort, status: filter }).then(setData, (e) => {
      notify(message(e), 'error');
      setData({ ideas: [], canPost: false, signedIn: false });
    });
  }, [sort, filter, notify]);
  useEffect(() => load(), [load, user?.id]);

  // A notification's link: bring that idea into view once.
  useEffect(() => {
    if (!focusId || !data || focused.current) return;
    const el = document.getElementById(`idea-${focusId}`);
    if (el) {
      focused.current = true;
      el.scrollIntoView({ block: 'center' });
    }
  }, [focusId, data]);

  const similar = useMemo(() => {
    const words = keyWords(title);
    if (!words.length || !data) return [];
    return data.ideas.filter((i) => keyWords(`${i.title} ${i.body}`).some((w) => words.some((x) => w.startsWith(x) || x.startsWith(w)))).slice(0, 4);
  }, [title, data]);

  const replace = (idea: Idea) => setData((d) => (d ? { ...d, ideas: d.ideas.map((i) => (i.id === idea.id ? idea : i)) } : d));

  const vote = async (idea: Idea) => {
    if (!data?.signedIn) return navigate(loginPath('/ideas'));
    setVoting(idea.id);
    try {
      replace((await api.voteIdea(idea.id, !idea.voted)).idea);
    } catch (e) {
      notify(message(e), 'error');
    } finally {
      setVoting(null);
    }
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setPosting(true);
    try {
      const { idea } = await api.postIdea({ title, body });
      setData((d) => (d ? { ...d, ideas: [idea, ...d.ideas] } : d));
      setTitle('');
      setBody('');
      notify(t('thanksYourIdeaIsUp'), 'success');
    } catch (err) {
      notify(message(err), 'error');
    } finally {
      setPosting(false);
    }
  };

  return (
    <div className="fr-ideas">
      <header className="fr-ideas__top">
        <Link to={user ? '/app' : '/'} className="fr-ideas__brand" aria-label={t('freeroHome')}>
          <Logo />
        </Link>
        {user ? (
          <Link to="/app" className="fr-ideas__toplink">
            {t('backToYourBoards')}
          </Link>
        ) : (
          <Link to={loginPath('/ideas')} className="fr-ideas__toplink">
            {t('logIn')}
          </Link>
        )}
      </header>

      <main className="fr-ideas__main">
        <div className="fr-ideas__intro">
          <h1>
            <Lightbulb size={26} aria-hidden /> {t('ideasForFreero')}
          </h1>
          <p>{t('suggestWhatWouldMake')}</p>
        </div>

        <section className="fr-ideas__card" aria-label={t('suggestAnIdea')}>
          {data === null ? null : data.canPost ? (
            <form onSubmit={submit} className="fr-ideas__form">
              <Input
                label={t('yourIdea')}
                placeholder={t('whatShouldFreeroDo')}
                value={title}
                maxLength={MAX_IDEA_TITLE}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
              {similar.length > 0 && (
                <div className="fr-ideas__similar" aria-live="polite">
                  <p>{t('similarIdeasVoteFor')}</p>
                  <ul>
                    {similar.map((i) => (
                      <li key={i.id}>
                        <a href={`#idea-${i.id}`}>{i.title}</a> <span>· {t('votes', { count: i.votes })}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              <TextArea
                label={t('detailsOptional')}
                placeholder={t('whatWouldYouUseIt')}
                value={body}
                maxLength={MAX_IDEA_BODY}
                rows={3}
                onChange={(e) => setBody(e.target.value)}
              />
              <div className="fr-ideas__formfoot">
                <span>{t('everyoneCanSeeIdeas')}</span>
                <Button type="submit" variant="primary" loading={posting} disabled={!title.trim()}>
                  {t('postIdea')}
                </Button>
              </div>
            </form>
          ) : data.signedIn ? (
            <p className="fr-ideas__note">{t('confirmYourEmailTo')}</p>
          ) : (
            <div className="fr-ideas__signin">
              <p>{t('signInToSuggest')}</p>
              <div>
                <Link className="fr-ideas__btn" to={loginPath('/ideas', 'signup')}>
                  {t('signUpFree')}
                </Link>
                <Link className="fr-ideas__btn fr-ideas__btn--ghost" to={loginPath('/ideas')}>
                  {t('logIn')}
                </Link>
              </div>
            </div>
          )}
        </section>

        <div className="fr-ideas__bar">
          <SegmentedControl<IdeaSort>
            aria-label={t('sortIdeas')}
            value={sort}
            onChange={setSort}
            options={[
              { value: 'top', label: t('mostVotes') },
              { value: 'new', label: t('newest') },
            ]}
          />
          <Select<Filter> aria-label={t('showIdeas')} value={filter} onChange={setFilter} options={FILTERS} />
        </div>

        {data === null ? (
          <Spinner size={22} label={t('loadingIdeas')} />
        ) : data.ideas.length === 0 ? (
          <p className="fr-ideas__empty">{filter === 'all' ? t('noIdeasYetBe') : t('noIdeasHere')}</p>
        ) : (
          <ol className="fr-ideas__list">
            {data.ideas.map((idea) => {
              const canVote = VOTABLE.includes(idea.status) || idea.voted;
              return (
                <li key={idea.id} id={`idea-${idea.id}`} className={`fr-idea${idea.id === focusId ? ' is-focused' : ''}`}>
                  <button
                    type="button"
                    className={`fr-idea__vote${idea.voted ? ' is-voted' : ''}`}
                    aria-pressed={idea.voted}
                    aria-label={idea.voted ? t('takeBackYourVote', { title: idea.title }) : t('voteFor', { title: idea.title })}
                    disabled={!canVote || voting === idea.id}
                    onClick={() => void vote(idea)}
                  >
                    <ChevronUp size={18} aria-hidden />
                    <span>{idea.votes}</span>
                  </button>
                  <div className="fr-idea__text">
                    <h2>{idea.title}</h2>
                    {idea.body && <p>{idea.body}</p>}
                    <div className="fr-idea__meta">
                      <span className={`fr-idea__status fr-idea__status--${idea.status}`}>{IDEA_STATUS_LABEL[idea.status]}</span>
                      {idea.mine && <span className="fr-idea__mine">{t('yours')}</span>}
                      <span>{relativeTime(idea.createdAt)}</span>
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </main>
    </div>
  );
}
