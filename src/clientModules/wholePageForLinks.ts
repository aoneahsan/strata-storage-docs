/**
 * Lays the whole page out the moment the reader follows a link to a section.
 *
 * A long page's lower blocks hold a guessed height until they come near (`content-visibility` in custom.css), so a jump
 * past them aimed at the wrong place. The listener runs before the link's own, so the scroll aims at real heights. A page
 * opened with a section in its address is covered by the same rule's `:has(:target)`.
 */
if (typeof document !== 'undefined') {
  document.addEventListener(
    'click',
    (event) => {
      if (event.target instanceof Element && event.target.closest('a[href*="#"]')) {
        document.documentElement.dataset.laidOut = 'whole';
      }
    },
    true,
  );
}

export {};
