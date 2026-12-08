// @vitest-environment jsdom
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { describe, expect, it } from 'vitest';
import { installTranslationGuard } from './translationGuard';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function Status({ saving }: { saving: boolean }) {
  return <p>{saving ? 'Saving' : null}Board</p>;
}

/** What Chrome's and Edge's page translators do: each text node becomes <font><font>translated</font></font>. */
function translate(root: HTMLElement) {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  const texts: Text[] = [];
  while (walker.nextNode()) texts.push(walker.currentNode as Text);
  for (const t of texts) {
    const outer = document.createElement('font');
    const inner = document.createElement('font');
    inner.textContent = `«${t.data}»`;
    outer.appendChild(inner);
    t.parentNode!.replaceChild(outer, t);
  }
}

describe('translation guard', () => {
  it('a page the browser translated keeps working when React then removes or adds text there, instead of the whole app unmounting', () => {
    installTranslationGuard();
    const host = document.createElement('div');
    document.body.appendChild(host);
    const root = createRoot(host);
    act(() => root.render(<Status saving />));
    translate(host);
    // Removing "Saving" (removeChild of a text node the translator replaced) and adding it back
    // (insertBefore next to one) both threw NotFoundError before, and React dropped the tree.
    act(() => root.render(<Status saving={false} />));
    act(() => root.render(<Status saving />));
    expect(host.querySelector('p')).not.toBeNull();
    expect(host.textContent).toContain('«Board»');
    act(() => root.unmount());
    host.remove();
  });
});
