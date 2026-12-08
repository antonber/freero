// Browser page translation (Chrome, Edge) swaps the text nodes React rendered for its own <font>
// wrappers. React still holds the originals, so its next change to that spot calls removeChild /
// insertBefore with a node that is no longer where React put it: the DOM throws NotFoundError and
// React unmounts the whole app, a blank page for anyone translating it (seen in production from
// Chrome and Edge with Ukrainian, Chinese, Spanish and French browsers). With this guard those two
// calls do nothing for a node that has moved away instead of throwing (the known workaround,
// facebook/react#11538); the translated text stays until that spot renders again.
let installed = false;

export function installTranslationGuard(): void {
  if (installed || typeof Node === 'undefined') return;
  installed = true;
  const proto = Node.prototype;
  const removeChild = proto.removeChild;
  proto.removeChild = function guardedRemoveChild<T extends Node>(this: Node, child: T): T {
    if (child.parentNode !== this) return child;
    return removeChild.call(this, child) as T;
  };
  const insertBefore = proto.insertBefore;
  proto.insertBefore = function guardedInsertBefore<T extends Node>(this: Node, node: T, ref: Node | null): T {
    if (ref && ref.parentNode !== this) return node;
    return insertBefore.call(this, node, ref) as T;
  };
}
