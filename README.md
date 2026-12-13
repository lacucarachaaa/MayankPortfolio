# Mayank Shrivastava’s portfolio

This project runs from the folder with HTML, CSS, and JavaScript. Open `index.html` in a browser. With Node.js installed, `node serve.mjs` also serves it at <http://127.0.0.1:4173>.

## Interactions

- Click the ability calendar to turn a page. The arrow buttons and Left and Right keys move in both directions. **View ability card** opens details for the current page.
- Click the hanging handle or pull it down to switch themes. The keyboard shortcut for a focused handle is Enter or Space.
- Scroll down to slide the doors sideways on desktop. Browse with the arrows, drag with a mouse, or swipe on touch screens. Open any door to read its case study.
- The portrait moves subtly with the cursor and scroll. The timeline updates its year as you scroll. Reduced motion keeps the controls available with direct page changes and an unpinned gallery.

## Update your content

Edit `content.js` to change your abilities, projects, story, and email. The `profile.photos` entries control the hero, About portrait, profile overlay, and ability overlay. Put new images in `assets` and update the matching `src` and `alt`. Use a project's `photos` list for a case study gallery. The email action opens a draft in the visitor’s email app once `profile.email` has a value.

The headline and main section labels are in `index.html`. The typefaces and theme colours are at the top of `styles.css`.
