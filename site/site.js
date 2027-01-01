// The gallery: every theme as a cover on a wall, a page for each, and one to try a theme out before it is shared.
//
// The themes are in themes.js, which scripts/build.mjs writes, and what finds one among them is in shelf.js. What people wrote (a
// name, a line about it) is only ever put in as text. The address says where one is: #harbor is a theme's page, and
// #sort=new&tag=dark is the gallery as it was picked. To send it to somebody a theme's page has the address harbor/ too: that is
// this page once more, one folder down.

(() => {
  'use strict';

  const { made, sample, themes } = window.themes;
  const { ANY, ORDERS, SHADES, dayIn, found, ofTheDay, offers } = window.shelf;
  const REPOSITORY = 'https://github.com/shadijhade/glint-themes';
  /** Where a theme's file is got from, which is what GitHub counts. */
  const FILES = `${REPOSITORY}/releases/download/themes`;
  /** The theme that this page is about where it has an address of its own, and where the gallery is from here. */
  const OWN = document.documentElement.dataset.theme;
  const HOME = OWN ? '../' : '';
  /** How many themes are hung at once, and how many tags are offered before one asks for the rest. */
  const AT_ONCE = 60;
  const TAGS = 14;
  /** What there is of a theme to see, and the sides of each. */
  const SIDES = { covers: [356, 290], previews: [840, 525], banners: [760, 190] };

  // ------------------------------------------------------------------------------------------------------------- Helpers

  const said = document.getElementById('said');
  const main = document.querySelector('main');
  const asks = (what) => matchMedia(what).matches;
  /** Whether the visitor has the dark on, and wants things to stay still. */
  const isNight = () => asks('(prefers-color-scheme: dark)');
  const isStill = () => asks('(prefers-reduced-motion: reduce)');

  /** An element called `tag` with the attributes `is` and what is in it. What is a function there is run on that event. */
  function make(tag, is = {}, ...inside) {
    const element = document.createElement(tag);
    for (const [key, value] of Object.entries(is)) {
      if (typeof value === 'function') element.addEventListener(key, value);
      else if (key === 'fill') element.style.background = value;
      // The corners of the window in a preview, which has these sides.
      else if (key === 'corner') element.style.borderRadius = `${value / 8.4}% / ${value / 5.25}%`;
      else if (value !== undefined && value !== false) element.setAttribute(key, value === true ? '' : value);
    }
    element.append(...inside.flat(2).filter((one) => one !== undefined && one !== false && one !== ''));
    return element;
  }

  /** A sign of lines, in the color of what is written beside it. */
  function sign(lines) {
    const [svg, path] = ['svg', 'path'].map((tag) => document.createElementNS('http://www.w3.org/2000/svg', tag));
    for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', class: 'sign', 'aria-hidden': 'true' })) svg.setAttribute(key, value);
    path.setAttribute('d', lines);
    svg.append(path);
    return svg;
  }
  const SIGNS = { lens: 'M21 21l-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z', back: 'M15 18l-6-6 6-6', next: 'M9 18l6-6-6-6' };

  const press = (label, click, is) => make('button', { type: 'button', click, ...is }, label);
  const number = new Intl.NumberFormat('en').format;
  const many = (count, what) => `${number(count)} ${what}${count === 1 ? '' : 's'}`;
  const days = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const day = (text) => days.format(new Date(`${text}T00:00:00Z`));
  const keyOf = ({ file }) => file.replace(/\.json$/, '');
  const byKey = new Map(themes.map((theme) => [keyOf(theme), theme]));
  const linkTo = (theme) => `${HOME}#${keyOf(theme)}`;

  const brought = new Map();
  /** Brings the script `src` of this site, which only some of its pages need. Once, but where it didn't come. */
  function bring(src) {
    const coming = () =>
      new Promise((done, failed) => {
        const lost = () => {
          brought.delete(src);
          failed(new Error(src));
        };
        document.head.append(make('script', { src: `${HOME}${src}`, load: done, error: lost }));
      });
    if (!brought.has(src)) brought.set(src, coming());
    return brought.get(src);
  }
  /** The text of a theme's file. */
  const textOf = (theme) => bring(`texts/${keyOf(theme)}.js`).then(() => window.texts[keyOf(theme)]);

  /** Copies `text` without the clipboard of the page, which some browsers keep from one that is on the disk. */
  function copyByHand(text, button) {
    const area = make('textarea', { class: 'away', readonly: true });
    area.value = text;
    document.body.append(area);
    area.select();
    const isDone = document.execCommand('copy');
    area.remove();
    button.focus();
    return isDone;
  }

  /** Copies `text`, or what comes of it, and says so on `button` for a moment. */
  async function copy(text, button) {
    let isDone = false;
    try {
      const whole = await text;
      isDone = await navigator.clipboard.writeText(whole).then(
        () => true,
        () => copyByHand(whole, button),
      );
    } catch {
      // The text didn't come, or there is no clipboard at all.
    }
    const word = button.querySelector('[data-word]') ?? button;
    const before = word.dataset.before ?? word.textContent;
    word.dataset.before = before;
    word.textContent = isDone ? 'Copied' : "Couldn't copy";
    said.textContent = word.textContent;
    setTimeout(() => {
      word.textContent = before;
      said.textContent = '';
    }, 1600);
  }

  // ------------------------------------------------------------------------------------------------------------ Pictures

  /** What there is of `theme` in `mode`: a cover, a preview or a banner. */
  function drawn(theme, what, mode, { isFirst = false, ...is } = {}) {
    const [width, height] = SIDES[what];
    const src = `${HOME}${what}/${keyOf(theme)}-${mode}.svg`;
    return make('img', { loading: isFirst ? 'eager' : 'lazy', decoding: 'async', draggable: 'false', width, height, alt: '', ...is, src });
  }

  /** The same in the light and in the dark, over each other: the light is before a line, the dark after it. Or the one there is. */
  const both = (theme, what, { alt, ...how } = {}) => [...theme.modes].reverse().map((mode, nth) => drawn(theme, what, mode, { ...how, alt: nth === 0 ? alt : '' }));

  /** Glint's window with `theme` on, in the visitor's own mode where it is made for both. */
  function windowOf(theme, how) {
    const mode = theme.modes.at(-1);
    const isBoth = theme.modes.length > 1;
    const dark = isBoth && make('source', { media: '(prefers-color-scheme: dark)', srcset: `${HOME}previews/${keyOf(theme)}-dark.svg` });
    return make('picture', { class: 'window', corner: theme.corner }, dark, drawn(theme, 'previews', mode, how));
  }

  /** Puts the line of the cover that a mouse is on, or on the name of, where that is, and back where it leaves. A finger scrolls. */
  function follow({ target, clientX, type, pointerType }) {
    const cover = target.closest('.theme')?.querySelector('.cover') ?? target.closest('.cover');
    if (!cover || pointerType === 'touch') return;
    const { left, width } = cover.getBoundingClientRect();
    if (type === 'pointerout') cover.style.removeProperty('--cut');
    else cover.style.setProperty('--cut', `${((clientX - left) / width) * 100}%`);
  }
  /** What makes the lines of the covers in something go with the mouse. */
  const FOLLOWS = { pointermove: follow, pointerout: follow };

  // ------------------------------------------------------------------------------------------------------------ The wall

  /** What is said of a theme beside its downloads, for how the themes are ordered. */
  const ofWeek = ({ week }) => week > 0 && `${number(week)} this week`;
  const ALSO = { popular: ofWeek, week: ofWeek, new: ({ added }) => `added ${day(added)}` };
  /** Who made a theme, how often it was downloaded, where it was, and what is also to be said of it. */
  function lineOf(theme, sort) {
    const { author, downloads } = theme;
    const line = [author && `by ${author}`, downloads > 0 && many(downloads, 'download'), ALSO[sort]?.(theme)].filter(Boolean).join(', ');
    return line.charAt(0).toUpperCase() + line.slice(1);
  }

  const VIEWS = { covers: 'Covers', windows: 'Windows' };
  const USUAL = { ...ANY, sort: 'popular', view: 'covers' };
  /** What each of what can be picked is called in the address. */
  const IN_ADDRESS = { typed: 'q', tag: 'tag', shade: 'color', mode: 'mode', moves: 'moving', sort: 'sort', view: 'view' };
  const picked = { ...USUAL };
  const isPicked = () => Object.keys(ANY).some((key) => picked[key] !== ANY[key]);

  const cards = { covers: new Map(), windows: new Map() };
  /** `theme` on the wall. Each is made once, and is only hung in another place then: its pictures are there already. */
  function hung(theme, { view = 'covers', sort = 'popular' } = {}) {
    const known = cards[view].get(theme);
    if (known) {
      known.querySelector('.line').textContent = lineOf(theme, sort);
      return known;
    }
    const isWindow = view === 'windows';
    const card = make(
      'li',
      { class: 'theme' },
      isWindow ? windowOf(theme) : make('div', { class: 'cover cut' }, both(theme, 'covers')),
      make('h2', {}, make('a', { href: linkTo(theme) }, theme.name)),
      isWindow && theme.about && make('p', { class: 'about' }, theme.about),
      make('p', { class: 'line' }, lineOf(theme, sort)),
    );
    cards[view].set(theme, card);
    return card;
  }

  /** The theme of the day, on a window among the covers. */
  const stage = (theme) =>
    make(
      'li',
      { class: 'theme day' },
      windowOf(theme, { isFirst: true }),
      make('p', { class: 'what' }, 'Theme of the day'),
      make('h2', {}, make('a', { href: linkTo(theme) }, theme.name)),
      theme.about && make('p', { class: 'about' }, theme.about),
      make('p', { class: 'line' }, lineOf(theme, 'popular')),
    );

  /** The place on the wall that is free. */
  const free = () =>
    make(
      'li',
      { class: 'free' },
      make('p', {}, 'This place is free.'),
      make('p', { class: 'quiet' }, 'In Glint, save a look of yours in the Theme Studio and press “Offer it to everyone”.'),
      make('p', {}, make('a', { href: `${REPOSITORY}/blob/master/GUIDE.md` }, 'How it works')),
    );

  function gallery() {
    const [today] = ofTheDay(themes, dayIn(new Date()));
    const ofToday = stage(today);
    const place = free();
    const wall = make('ol', { class: 'wall', ...FOLLOWS });
    let count = AT_ONCE;
    const hangMore = () => {
      const next = wall.children.length;
      count += AT_ONCE;
      hang();
      wall.children[next].querySelector('a').focus({ preventScroll: true });
    };
    const more = make('p', { class: 'more' }, press('Show more', hangMore, { class: 'button' }));
    const lost = make('p', { class: 'lost', hidden: true }, 'There is no theme at this address any more. These are the ones there are.');
    const sum = make('span');
    const letGo = () => {
      pick(ANY);
      search.focus();
    };
    const left = make('p', { class: 'left' }, sum, press('Clear', letGo));

    function hang() {
      const { view, sort, mode } = picked;
      const all = found(themes, picked, sort);
      const isAll = !isPicked();
      const hasStage = isAll && view === 'covers';
      const shown = hasStage ? all.filter((theme) => theme !== today) : all;
      const hanging = shown.slice(0, count).map((theme) => hung(theme, { view, sort }));
      if (hasStage) hanging.unshift(ofToday);
      if (all.length === 0) {
        hanging.push(make('li', { class: 'none' }, make('p', {}, 'No theme here is like that yet.'), make('p', { class: 'quiet' }, 'Try another word, or make the first one.')));
      }
      if (isAll && shown.length <= count) hanging.push(place);
      wall.className = ['wall', view, mode && `in-${mode}`].filter(Boolean).join(' ');
      wall.replaceChildren(...hanging);
      more.hidden = shown.length <= count;
      left.hidden = isAll;
      sum.textContent = many(all.length, 'theme');
      if (!isAll || said.textContent) said.textContent = sum.textContent;
    }

    const search = make('input', { type: 'search', placeholder: 'Search', 'aria-label': 'Search the themes', spellcheck: 'false', input: () => pick({ typed: search.value }) });
    const surprise = () => {
      const others = themes.filter((theme) => theme !== today);
      location.hash = keyOf(others[Math.floor(Math.random() * others.length)] ?? today);
    };

    /** A button that picks `value` for `key`, and lets go of it again where nothing of it can be picked as well. */
    const choice = (key, value, label, is) =>
      press(label, () => pick({ [key]: picked[key] === value && key in ANY ? ANY[key] : value }), { ...is, 'data-key': key, 'data-value': String(value) });
    const group = (label, buttons, kind = 'choices') => make('div', { class: kind, role: 'group', 'aria-label': label }, buttons);
    const counted = (word) => [word, make('small')];
    const kinds = [choice('mode', 'light', counted('Light')), choice('mode', 'dark', counted('Dark')), choice('moves', true, counted('Moving'), { title: 'Something moves in these' })];
    const shades = Object.entries(SHADES).map(([shade, name]) => choice('shade', shade, '', { title: name }));
    const sorts = Object.entries(ORDERS).map(([key, { name }]) => choice('sort', key, name));
    const views = Object.entries(VIEWS).map(([key, name]) => choice('view', key, name));
    // Nearly every theme says that it is light or dark, for which there are the buttons above: those two come last.
    const isMode = (tag) => /^(light|dark)$/.test(tag);
    const commonest = [...offers(themes, ANY).tags].sort((a, b) => isMode(a[0]) - isMode(b[0]) || b[1] - a[1] || (a[0] < b[0] ? -1 : 1));
    const tags = commonest.map(([tag], nth) => choice('tag', tag, counted(tag), { hidden: nth >= TAGS }));
    const rest = press('More', () => {
      for (const tag of tags) tag.hidden = false;
      rest.remove();
    });

    /** Says on each button whether it is picked, and how many themes it would leave. */
    function tell() {
      const offered = offers(themes, picked);
      const leaves = { mode: (mode) => offered[mode], moves: () => offered.moves, shade: (shade) => offered.shades.get(shade) ?? 0, tag: (tag) => offered.tags.get(tag) ?? 0 };
      for (const button of [...kinds, ...shades, ...sorts, ...views, ...tags]) {
        const { key, value } = button.dataset;
        const is = String(picked[key]) === value;
        button.setAttribute('aria-pressed', String(is));
        const count = leaves[key]?.(value);
        if (count === undefined) continue;
        button.disabled = count === 0 && !is;
        if (is) button.hidden = false;
        if (key === 'shade') button.setAttribute('aria-label', `${SHADES[value]}, ${many(count, 'theme')}`);
        else button.querySelector('small').textContent = number(count);
      }
    }

    /** Picks what `what` says, and says so in the address: it can be sent to someone, and is there again on the way back. */
    function pick(what) {
      Object.assign(picked, what);
      count = AT_ONCE;
      const other = Object.entries(IN_ADDRESS).filter(([key]) => picked[key] !== USUAL[key]);
      const address = new URLSearchParams(other.map(([key, name]) => [name, picked[key] === true ? '1' : picked[key]]));
      try {
        history.replaceState(null, '', `#${address}`);
      } catch {
        // Without it the gallery works all the same.
      }
      show();
    }

    function show(isLost = false) {
      lost.hidden = !isLost;
      if (search.value !== picked.typed) search.value = picked.typed;
      tell();
      hang();
    }

    const downloads = themes.reduce((sum, theme) => sum + theme.downloads, 0);
    const whole = make(
      'section',
      {},
      make(
        'div',
        { class: 'top' },
        make('div', {}, make('h1', {}, 'Themes people made for Glint'), make('p', { class: 'quiet' }, `${many(themes.length, 'theme')}${downloads > 0 ? ` with ${many(downloads, 'download')}` : ''}. A theme changes how Glint looks, and nothing else.`)),
        make('div', { class: 'seek' }, make('div', { class: 'search' }, sign(SIGNS.lens), search), press('Surprise me', surprise, { class: 'button' })),
      ),
      make('div', { class: 'picks' }, group('What a theme is made for', kinds), group('Colors', shades, 'shades'), group('Order', sorts, 'choices sorts'), group('Pictures', views)),
      make('div', { class: 'picks' }, group('Tags', [...tags, tags.length > TAGS && rest], 'choices tags')),
      lost,
      left,
      wall,
      more,
    );
    return { whole, show, search };
  }

  // ------------------------------------------------------------------------------------------------------ A theme's page

  /** What the pictures on a theme's page show, and where the line between the light and the dark is for that, in percent. */
  const MODES = { light: ['Light', 100], both: ['Both', 50], dark: ['Dark', 0] };
  /** Something as it is called in Glint. */
  const named = (word) => make('b', {}, word);

  const bars = [...document.querySelectorAll('meta[name="theme-color"]')].map((bar) => [bar, bar.content]);
  /** Puts the colors of a theme on this page, or takes them off again. */
  function wear(worn) {
    const root = document.documentElement;
    root.classList.toggle('worn', worn !== undefined);
    for (const name of ['wall', 'ink', 'quiet', 'fill', 'words']) root.style.setProperty(`--${name}`, worn?.[name] ?? '');
    root.style.colorScheme = worn ? (worn.dark ? 'dark' : 'light') : '';
    for (const [bar, usual] of bars) bar.content = worn?.wall ?? usual;
  }

  /** The themes before and after `theme` as they hang on the wall. */
  function beside(theme) {
    const hanging = found(themes, picked, picked.sort);
    const all = hanging.includes(theme) ? hanging : found(themes, ANY);
    const at = all.indexOf(theme);
    return [all[at - 1], all[at + 1]];
  }

  function page(theme) {
    const { name, author, about, modes, tags = [] } = theme;
    const usual = modes.find((mode) => mode === (isNight() ? 'dark' : 'light')) ?? modes[0];
    const isBoth = modes.length > 1;
    const line = make('input', { type: 'range', min: 0, max: 100, step: 'any', 'aria-label': 'The line between the light and the dark', input: () => draw(Number(line.value)) });
    const toggles = Object.entries(MODES).map(([mode, [label]]) => press(label, () => turnTo(mode), { 'data-mode': mode }));

    /** Puts the line `at` so many percent. All of the page has the colors of the mode that there is more of to see. */
    function draw(at, mode) {
      // Beside the pointer at once, and on its way where a button was pressed.
      whole.classList.toggle('drawn', mode === undefined);
      whole.style.setProperty('--cut', `${at}%`);
      wear(theme.worn[mode === 'both' ? usual : at < 50 ? 'dark' : 'light']);
      for (const button of toggles) button.setAttribute('aria-pressed', String(button.dataset.mode === mode));
    }
    function turnTo(mode) {
      const [, at] = MODES[mode];
      line.value = at;
      draw(at, mode);
    }

    // So that it is there when Copy is pressed.
    textOf(theme).catch(() => {});
    const title = make('h1', { tabindex: -1, class: 'banner cut' }, both(theme, 'banners', { alt: name, isFirst: true }));
    const alt = `Glint's window with ${name} on${isBoth ? ', in the light and in the dark' : ''}`;
    const frame = make('div', { class: 'window cut', corner: theme.corner }, both(theme, 'previews', { alt, isFirst: true }), isBoth && [make('i'), line]);
    const address = new URL(`${HOME}${keyOf(theme)}/`, location.href.split('#')[0]).href;
    const count = lineOf({ ...theme, author: '' }, 'popular');
    const label = make(
      'div',
      { class: 'label' },
      make('div', {}, about && make('p', { class: 'about' }, about), make('p', { class: 'quiet' }, `${author ? `By ${author}, added` : 'Added'} ${day(theme.added)}`), count && make('p', { class: 'quiet' }, count)),
      make(
        'div',
        { class: 'buttons' },
        make('a', { class: 'button main', href: `${FILES}/${theme.file}`, download: theme.file }, 'Download'),
        press('Copy', ({ currentTarget }) => copy(textOf(theme), currentTarget), { class: 'button' }),
        press('Copy link', ({ currentTarget }) => copy(address, currentTarget), { class: 'button' }),
      ),
      make(
        'ol',
        { class: 'steps' },
        make('li', {}, 'In Glint, open ', named('Settings'), ', ', named('Themes'), ', and press ', named('Open the gallery'), '.'),
        make('li', {}, 'Press ', named(name), ', then ', named('Try it on'), '. You go on using Glint in it, and press ', named('Keep it'), ' or ', named('Take it off'), '.'),
        make('li', {}, 'Or press ', named('Download'), ' here, and ', named('Import'), ' there.'),
      ),
      tags.length > 0 && make('p', { class: 'words' }, tags.map((tag) => make('a', { href: `${HOME}#${new URLSearchParams({ tag })}` }, tag))),
    );

    const swatch = ({ title: called, color, to, angle, css, text: written = color }) => {
      const fill = css ?? (to ? `linear-gradient(${angle}deg, ${color}, ${to})` : color);
      const inside = [make('span', { class: 'swatch', fill }), called, make('br'), make('code', { 'data-word': true }, written)];
      return make('li', {}, press(inside, ({ currentTarget }) => copy(written, currentTarget), { title: `Copy ${written}` }));
    };
    const palettes = [...theme.swatches].reverse().map(({ dark, colors }) =>
      make('div', {}, theme.swatches.length > 1 && make('h3', {}, dark ? 'In the dark' : 'In the light'), make('ul', { class: 'colors' }, colors.map(swatch))),
    );
    const change = ({ title: called, said: does }) => make('div', {}, make('dt', {}, called), make('dd', {}, does));

    const [before, after] = beside(theme);
    /** Goes to a theme beside this one, and leaves the way back as it is. */
    const step = (other) => (event) => {
      event.preventDefault();
      if (other) location.replace(linkTo(other));
    };
    const way = (other, what, lines) => (other ? make('a', { href: linkTo(other), 'aria-label': `The ${what} theme, ${other.name}`, title: other.name, click: step(other) }, sign(lines)) : make('span', {}, sign(lines)));

    const like = theme.like.map((key) => byKey.get(key)).filter(Boolean).slice(0, 4);
    // Of all that somebody made those that are the nearest to it in color.
    const far = (other) => Math.abs(other.place - theme.place);
    const own = themes.filter((other) => other !== theme && author && other.author === author && !like.includes(other)).sort((a, b) => far(a) - far(b)).slice(0, 4);
    const part = (called, ...inside) => make('section', {}, make('h2', {}, called), inside);
    const shelf = (called, some) => some.length > 0 && part(called, make('ol', { class: 'wall covers', ...FOLLOWS }, some.map((other) => hung(other))));

    const whole = make(
      'article',
      { class: 'page' },
      make('div', { class: 'way' }, wayBack(), make('nav', { 'aria-label': 'Other themes' }, way(before, 'previous', SIGNS.back), way(after, 'next', SIGNS.next))),
      title,
      make(
        'div',
        { class: 'parts' },
        make('div', {}, frame, isBoth && make('div', { class: 'choices modes', role: 'group', 'aria-label': 'What the pictures show' }, toggles)),
        label,
      ),
      part('Its colors', palettes.length > 0 ? make('div', { class: 'palettes' }, palettes) : make('p', { class: 'quiet' }, "Glint's own.")),
      part('What it changes', theme.changes.length > 0 ? make('dl', { class: 'changes' }, theme.changes.map(change)) : make('p', { class: 'quiet' }, 'Nothing but the colors.')),
      shelf('More like it', like),
      shelf(`Also by ${author}`, own),
    );
    if (isBoth) turnTo('both');
    else wear(theme.worn[usual]);
    return { whole, title, keys: { ArrowLeft: step(before), ArrowRight: step(after), Escape: () => whole.querySelector('.back').click() } };
  }

  // ------------------------------------------------------------------------------------------------------------ Try one

  const START = `{
  "glint": "theme",
  "version": 1,
  "name": "Evening",
  "author": "",
  "about": "",
  "tags": ["dark", "calm"],
  "mode": "dark",
  "style": {
    "dark": {
      "window": "#1c1a2b",
      "sheet": "#232136",
      "accent": "#f6a878",
      "folder": "#e0b050"
    },
    "corners": "round",
    "scene": "clouds"
  }
}
`;
  let tried = START;

  function trying() {
    const area = make('textarea', { spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', 'aria-label': "The theme's text" });
    const windows = make('div');
    const cover = make('div', { class: 'cover cut' });
    const wrong = make('ul', { class: 'found' });
    const verdict = make('p', { class: 'verdict', 'aria-live': 'polite' });
    const share = make('a', { class: 'button', target: '_blank', rel: 'noopener' }, 'Open GitHub to share it');
    let waiting;

    function goTo(line, column) {
      const lines = area.value.split('\n');
      const at = lines.slice(0, line - 1).reduce((sum, one) => sum + one.length + 1, 0) + column - 1;
      area.focus();
      area.setSelectionRange(at, at + 1);
      area.scrollTop = Math.max(0, (line - 6) * (area.scrollHeight / lines.length));
    }

    function look() {
      tried = area.value;
      const { look: check, preview, poster, cornerOf, modesOf, fileName } = window.glint;
      const [signs, stickers] = [window.art.signs, window.art.stickers].map(Object.keys);
      const { theme, values, problems } = check(tried, { others: themes.map(({ file, name }) => ({ file, name })), signs, stickers });
      const errors = problems.filter(({ level }) => level === 'error').length;
      verdict.className = `verdict ${errors > 0 ? 'bad' : 'good'}`;
      verdict.textContent = errors > 0 ? `${errors === 1 ? 'One thing' : `${errors} things`} to change before it can be shared` : 'Nothing to change: it can be shared';
      wrong.replaceChildren(
        ...problems.map(({ level, line, column, said: what }) =>
          make('li', {}, press(`Line ${line}`, () => goTo(line, column)), make('span', { class: level === 'error' ? '' : 'quiet' }, what)),
        ),
      );
      const picture = (draw, what, dark, alt) => {
        const [width, height] = SIDES[what];
        return make('img', { src: `data:image/svg+xml,${encodeURIComponent(draw(values, { dark, art: window.art }))}`, width, height, alt });
      };
      const modes = modesOf(values);
      cover.replaceChildren(...[...modes].reverse().map((dark, nth) => picture(poster, 'covers', dark, nth === 0 ? 'Its cover in the gallery' : '')));
      windows.replaceChildren(
        ...modes.map((dark) => make('p', { class: 'window', corner: cornerOf(values) }, picture(preview, 'previews', dark, `Glint's window with this theme on, in the ${dark ? 'dark' : 'light'}`))),
      );
      share.hidden = !theme;
      if (theme) share.href = `${REPOSITORY}/new/master/themes?filename=${fileName(theme.name) ?? 'theme.json'}`;
    }

    area.value = tried;
    area.addEventListener('input', () => {
      clearTimeout(waiting);
      waiting = setTimeout(look, 200);
    });
    const title = make('h1', { tabindex: -1 }, 'Try a theme out');
    const whole = make(
      'section',
      {},
      make('div', { class: 'way' }, wayBack()),
      title,
      make('p', { class: 'quiet' }, 'Paste a theme or change this one. It is drawn as you type, and checked as it would be on GitHub. Nothing is sent anywhere.'),
      make(
        'div',
        { class: 'try' },
        make('div', {}, area, make('p', { class: 'buttons' }, press('Copy', ({ currentTarget }) => copy(area.value, currentTarget), { class: 'button' }), share)),
        make('div', {}, make('div', { class: 'judged', ...FOLLOWS }, cover, make('div', {}, verdict, wrong)), windows),
      ),
    );
    verdict.textContent = 'One moment';
    Promise.all([bring('glint.js'), bring('art.js')]).then(look, () => {
      verdict.className = 'verdict bad';
      verdict.textContent = "This part of the page couldn't be loaded. Reload the page to try again.";
    });
    return { whole, title, keys: {} };
  }

  // ------------------------------------------------------------------------------------------------------- Where one is

  /** The gallery. A theme's page at an address of its own has none: it is one folder up. */
  const wall = OWN ? undefined : gallery();
  /** What is shown, how far down the gallery was left, whether that is where one came from, and what the keys do here. */
  let [now, left, isFromWall, keys] = [undefined, 0, false, {}];

  /** The way back to the gallery as it was left, and not to its beginning. */
  function wayBack() {
    const back = (event) => {
      if (!isFromWall) return;
      event.preventDefault();
      history.back();
    };
    return make('a', { class: 'back', href: `${HOME}#`, click: back }, sign(SIGNS.back), 'All themes');
  }

  function where() {
    let hash = '';
    try {
      hash = decodeURIComponent(location.hash.slice(1));
    } catch {
      // Nothing that this page wrote.
    }
    if (hash === '/try') return { key: hash, title: 'Try a theme out', make: trying };
    const theme = byKey.get(OWN ?? hash);
    if (theme) return { key: keyOf(theme), title: `${theme.name}, a theme for Glint`, make: () => page(theme) };
    const read = new URLSearchParams(location.hash.slice(1));
    const asked = (key) => read.get(IN_ADDRESS[key]) ?? '';
    const among = (key, all) => (all.includes(asked(key)) ? asked(key) : USUAL[key]);
    Object.assign(picked, {
      typed: asked('typed'),
      tag: among('tag', themes.flatMap(({ tags = [] }) => tags)),
      shade: among('shade', Object.keys(SHADES)),
      mode: among('mode', ['light', 'dark']),
      moves: asked('moves') === '1',
      sort: among('sort', Object.keys(ORDERS)),
      view: among('view', Object.keys(VIEWS)),
    });
    return { key: '', title: 'Themes for Glint', isLost: /^[a-z0-9-]+$/.test(hash) };
  }

  /** The cover of the theme `key` on this page, where it is in sight. */
  function coverOf(key) {
    const cover = [...main.querySelectorAll('.theme')].find((theme) => theme.querySelector('h2 a').hash === `#${key}`)?.querySelector('.cover');
    const { top = 0, bottom = 0 } = cover?.getBoundingClientRect() ?? {};
    return bottom > 0 && top < innerHeight ? cover : undefined;
  }

  /** Puts what `next` says on the page, and gives the picture that stands for the theme one goes to, or comes from. */
  function turn(next, last) {
    document.title = next.title;
    keys = {};
    if (next.key === '') {
      wear();
      wall.show(next.isLost);
      main.replaceChildren(wall.whole);
      scrollTo(0, last && last.key !== '' ? left : 0);
      const link = last && [...main.querySelectorAll('h2 a')].find((one) => one.hash === `#${last.key}`);
      link?.focus({ preventScroll: true });
      return last && coverOf(last.key);
    }
    if (next.key === '/try') wear();
    const { whole, title, keys: own } = next.make();
    keys = own;
    main.replaceChildren(whole);
    scrollTo(0, 0);
    if (last) title.focus({ preventScroll: true });
    return title.matches('.banner') ? title : undefined;
  }

  function go() {
    const next = where();
    const last = now;
    if (last?.key === '') {
      isFromWall = next.key !== '';
      if (isFromWall) left = scrollY;
    }
    now = next;
    if (!last || last.key === next.key || !document.startViewTransition || isStill()) return void turn(next, last);

    // A cover becomes the head of the theme's page, and the other way round.
    const [name, theme] = ['view-transition-name', 'theme'];
    const from = coverOf(next.key) ?? main.querySelector('.banner');
    from?.style.setProperty(name, theme);
    let to;
    const moving = document.startViewTransition(() => {
      from?.style.removeProperty(name);
      to = turn(next, last);
      to?.style.setProperty(name, theme);
    });
    return void moving.finished.finally(() => to?.style.removeProperty(name));
  }

  if (sample) document.querySelector('header').after(make('p', { class: 'sample' }, 'These themes and their counts are made up, to work on this page with.'));
  document.querySelector('footer p').append(` Last counted ${days.format(new Date(made))}.`);
  document.querySelector('.skip').addEventListener('click', (event) => {
    event.preventDefault();
    main.focus();
  });
  history.scrollRestoration = 'manual';
  addEventListener('hashchange', go);
  addEventListener('keydown', (event) => {
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey || /^(input|textarea)$/i.test(event.target.tagName)) return;
    if (event.key === '/' && now?.key === '') {
      event.preventDefault();
      wall.search.focus();
    } else keys[event.key]?.(event);
  });
  go();
})();
