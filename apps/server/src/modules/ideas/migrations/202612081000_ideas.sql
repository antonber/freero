-- Owned by modules/ideas. Only modules/ideas/repo.ts writes these tables.
--
-- Ideas for improving Freero, posted and voted on by people signed in (public to read at /ideas).
-- Votes are counted from idea_votes when read (no stored count to drift when a voter's account
-- goes). A hidden idea (an operator's call: spam, abuse, off topic) is shown to operators only.
-- `duplicate_of`: merged into that idea, which took its votes. The author's account going deletes
-- their ideas (and the votes on them); a voter's account going takes their votes off.
CREATE TABLE ideas (
  id                text PRIMARY KEY,
  user_id           text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title             text NOT NULL,
  body              text NOT NULL DEFAULT '',
  status            text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'planned', 'in_progress', 'done', 'declined')),
  hidden            boolean NOT NULL DEFAULT false,
  duplicate_of      text REFERENCES ideas (id) ON DELETE SET NULL,
  created_at        timestamptz NOT NULL,
  status_changed_at timestamptz
);
CREATE INDEX ideas_new ON ideas (created_at DESC) WHERE NOT hidden;
CREATE INDEX ideas_user ON ideas (user_id);

CREATE TABLE idea_votes (
  idea_id    text NOT NULL REFERENCES ideas (id) ON DELETE CASCADE,
  user_id    text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL,
  PRIMARY KEY (idea_id, user_id)
);
CREATE INDEX idea_votes_user ON idea_votes (user_id);
