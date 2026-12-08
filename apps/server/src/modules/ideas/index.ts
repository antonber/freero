// Public API of modules/ideas [S2]: suggestions for improving Freero that people post and vote on
// (/ideas), where operators say what is planned, being built, done or won't be built. It owns
// `ideas` and `idea_votes`. Rows go with their author's or voter's account (cascade); modules/privacy
// puts a person's ideas and votes in their export.
export { ideasExportOf } from './service';
