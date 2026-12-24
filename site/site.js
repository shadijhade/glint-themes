// The gallery: every theme as a picture with its label, a page for each, and one to try a theme out before it is shared.
//
// The themes are in themes.js, which scripts/build.mjs writes. What people wrote (a name, a line about it) is only ever put
// in as text. The address says where one is: #harbor is a theme's page, #sort=new&tag=dark is the gallery as it was picked.

(() => {
  'use strict';

  const { made, sample, themes } = window.themes;
  const REPOSITORY = 'https://github.com/shadijhade/glint-themes';
  /** Where a theme's file is got from, which is what GitHub counts. */
  const FILES = `${REPOSITORY}/releases/download/themes`;
  /** How many themes are hung at once, and how many tags are offered before one asks for the rest. */
  const AT_ONCE = 48;
  const TAGS = matchMedia('(max-width: 44rem)').matches ? 7 : 12;

  // ------------------------------------------------------------------------------------------------------------- Helpers

  const said = document.getElementById('said');
  const main = document.querySelector('main');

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
    element.append(...inside.flat().filter((one) => one !== undefined && one !== false && one !== ''));
    return element;
  }

  const number = new Intl.NumberFormat('en').format;
  const many = (count, what) => `${number(count)} ${what}${count === 1 ? '' : 's'}`;
  const times = (count) => many(count, 'download');
  const days = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const day = (text) => days.format(new Date(`${text}T00:00:00Z`));
  const keyOf = ({ file }) => file.replace(/\.json$/, '');

  const brought = new Map();
  /** Brings the script `src` of this site, which only some of its pages need. Once, but where it didn't come. */
  function bring(src) {
    const coming = () =>
      new Promise((done, failed) => {
        const lost = () => {
          brought.delete(src);
          failed(new Error(src));
        };
        document.head.append(make('script', { src, load: done, error: lost }));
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

  /** The preview of `theme` in `mode`, or in the visitor's own where it is made for both. */
  function picture(theme, { mode, alt = '', isFirst = false } = {}) {
    const from = (one) => `previews/${keyOf(theme)}-${one}.svg`;
    const isBoth = mode === undefined && theme.modes.length > 1;
    return make(
      'picture',
      { class: 'window', corner: theme.corner },
      isBoth && make('source', { media: '(prefers-color-scheme: dark)', srcset: from('dark') }),
      make('img', { loading: isFirst ? 'eager' : 'lazy', decoding: 'async', width: 840, height: 525, alt, src: from(mode ?? theme.modes.at(-1)) }),
    );
  }

  // ------------------------------------------------------------------------------------------------------------- Gallery

  const text = new Intl.Collator('en', { numeric: true }).compare;
  const byName = (a, b) => text(a.name, b.name);
  const byDay = (a, b) => text(b.added, a.added);
  const ofWeek = ({ week }) => week > 0 && `${number(week)} this week`;
  /** How the themes can be ordered, in the words Glint has for it, and what is said of one beside its downloads. */
  const SORTS = {
    popular: { name: 'Popular', by: (a, b) => b.downloads - a.downloads || b.week - a.week || byDay(a, b) || byName(a, b), also: ofWeek },
    week: { name: 'This week', by: (a, b) => b.week - a.week || b.downloads - a.downloads || byDay(a, b) || byName(a, b), also: ofWeek },
    new: { name: 'Newest', by: (a, b) => byDay(a, b) || b.downloads - a.downloads || byName(a, b), also: ({ added }) => `added ${day(added)}` },
    name: { name: 'Name', by: byName },
  };

  const tags = new Map();
  for (const tag of themes.flatMap((theme) => theme.tags ?? [])) tags.set(tag, (tags.get(tag) ?? 0) + 1);

  const picked = { q: '', tag: '', sort: 'popular' };

  const words = new Map(
    themes.map((theme) => [theme, `${theme.name} ${theme.author ?? ''} ${theme.about ?? ''} ${(theme.tags ?? []).join(' ')}`.toLowerCase()]),
  );
  /** The themes picked, in the order picked. Each word typed has to be in what is said of a theme, as Glint has it. */
  function chosen() {
    const typed = picked.q.toLowerCase().split(/\s+/).filter(Boolean);
    const isIt = (theme) => (!picked.tag || theme.tags?.includes(picked.tag)) && typed.every((word) => words.get(theme).includes(word));
    return themes.filter(isIt).sort(SORTS[picked.sort].by);
  }

  /** How often a theme was downloaded, where it was, and what `also` says of it. */
  function countOf(theme, also) {
    const said = [theme.downloads > 0 && times(theme.downloads), also?.(theme)].filter(Boolean).join(', ');
    return said.charAt(0).toUpperCase() + said.slice(1);
  }

  /** A theme on the wall. The first one hangs larger, and says why it is first. */
  function hung(theme, { isFirst = false, why = false, also } = {}) {
    const count = countOf(theme, also);
    const label = [
      why && make('p', { class: 'quiet' }, why),
      make('h2', {}, make('a', { href: `#${keyOf(theme)}` }, theme.name)),
      theme.author && make('p', { class: 'quiet' }, `by ${theme.author}`),
      theme.about && make('p', { class: 'about' }, theme.about),
      count && make('p', { class: 'count' }, count),
    ];
    return make('li', { class: isFirst ? 'theme first' : 'theme' }, picture(theme, { isFirst }), make('div', {}, label));
  }

  /** The place on the wall that is free. */
  const free = () =>
    make(
      'li',
      { class: 'free' },
      make('p', {}, 'This place is free.'),
      make('p', { class: 'quiet' }, 'In Glint, save a look of yours in the Theme Studio and press “Offer it to everyone”.'),
      make('p', {}, make('a', { href: `${REPOSITORY}/blob/master/GUIDE.md` }, 'How it works')),
    );

  const why = ({ downloads }) => (downloads > 0 ? 'Most downloaded' : 'The newest');

  function gallery() {
    const wall = make('ol', { class: 'wall' });
    let count = AT_ONCE;
    const hangMore = () => {
      const next = count;
      count += AT_ONCE;
      hang();
      wall.children[next].querySelector('a').focus({ preventScroll: true });
    };
    const more = make('p', { class: 'more' }, make('button', { type: 'button', class: 'button', click: hangMore }, 'Show more'));
    const lost = make('p', { class: 'lost', hidden: true }, 'There is no theme at this address any more. These are the ones there are.');

    function hang() {
      const { also } = SORTS[picked.sort];
      const all = chosen();
      const isAll = !picked.q && !picked.tag;
      const isShop = isAll && picked.sort === 'popular';
      const shown = all.slice(0, count).map((theme, nth) => hung(theme, { isFirst: isShop && nth === 0, why: isShop && nth === 0 && why(theme), also }));
      if (all.length === 0) {
        shown.push(make('li', { class: 'none' }, make('p', {}, 'No theme here is like that yet.'), make('p', { class: 'quiet' }, 'Try another word, or make the first one.')));
      }
      if (isAll && all.length <= count) shown.push(free());
      wall.replaceChildren(...shown);
      more.hidden = all.length <= count;
      if (!isAll) said.textContent = all.length === 1 ? 'One theme' : `${all.length} themes`;
    }

    const search = make('input', {
      type: 'search',
      placeholder: 'Search',
      'aria-label': 'Search the themes',
      spellcheck: 'false',
      input: () => pick({ q: search.value }),
    });
    const lens = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    for (const [key, value] of Object.entries({ viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', 'stroke-width': 2, 'stroke-linecap': 'round', 'aria-hidden': 'true' })) {
      lens.setAttribute(key, value);
    }
    const lines = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    lines.setAttribute('d', 'M21 21l-4.3-4.3M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0z');
    lens.append(lines);

    const press = (label, on, is) => make('button', { type: 'button', click: on, ...is }, label);
    const sorts = Object.entries(SORTS).map(([key, { name }]) => [key, press(name, () => pick({ sort: key }))]);
    const most = [...tags].sort((a, b) => b[1] - a[1] || text(a[0], b[0]));
    const marks = most.map(([tag, count], nth) => [
      tag,
      press([tag, make('small', {}, String(count))], () => pick({ tag: picked.tag === tag ? '' : tag }), { hidden: nth >= TAGS }),
    ]);
    const rest = press('More', () => {
      for (const [, button] of marks) button.hidden = false;
      rest.remove();
    });

    /** Picks what `what` says, and says so in the address: it can be sent to someone, and is there again on the way back. */
    function pick(what) {
      Object.assign(picked, what);
      count = AT_ONCE;
      const usual = { q: '', tag: '', sort: 'popular' };
      const other = Object.entries(picked).filter(([key, value]) => value !== usual[key]);
      try {
        history.replaceState(null, '', other.length > 0 ? `#${new URLSearchParams(other)}` : '#');
      } catch {
        // Without it the gallery works all the same.
      }
      show();
    }

    function show(isLost = false) {
      lost.hidden = !isLost;
      if (search.value !== picked.q) search.value = picked.q;
      for (const [key, button] of sorts) button.setAttribute('aria-pressed', String(key === picked.sort));
      for (const [tag, button] of marks) {
        button.setAttribute('aria-pressed', String(tag === picked.tag));
        if (tag === picked.tag) button.hidden = false;
      }
      hang();
    }

    const downloads = themes.reduce((sum, theme) => sum + theme.downloads, 0);
    const whole = make(
      'section',
      {},
      make(
        'div',
        { class: 'picks' },
        make('div', {}, make('h1', {}, 'Themes people made for Glint'), make('p', { class: 'quiet' }, `${many(themes.length, 'theme')}${downloads > 0 ? ` with ${times(downloads)}` : ''}. A theme changes how Glint looks, and nothing else.`)),
        make('div', { class: 'search' }, lens, search),
        make('div', { class: 'choices', role: 'group', 'aria-label': 'Tags' }, marks.map(([, button]) => button), marks.length > TAGS && rest),
        make('div', { class: 'choices', role: 'group', 'aria-label': 'Order' }, sorts.map(([, button]) => button)),
      ),
      lost,
      wall,
      more,
    );
    return { whole, show, search };
  }

  // ------------------------------------------------------------------------------------------------------ A theme's page

  const MODES = { dark: 'Dark', light: 'Light' };
  /** Something as it is called in Glint. */
  const named = (word) => make('b', {}, word);

  function page(theme) {
    const isDark = matchMedia('(prefers-color-scheme: dark)').matches;
    let mode = theme.modes.includes(isDark ? 'dark' : 'light') ? (isDark ? 'dark' : 'light') : theme.modes[0];
    const frame = make('div');
    const toggles = theme.modes.map((one) => make('button', { type: 'button', click: () => see(one) }, MODES[one]));
    const download = make('a', { class: 'button main', href: `${FILES}/${theme.file}`, download: theme.file }, 'Download');

    function see(one) {
      mode = one;
      frame.replaceChildren(picture(theme, { mode, isFirst: true, alt: `Glint's window with ${theme.name} on, in the ${mode}` }));
      theme.modes.forEach((other, nth) => toggles[nth].setAttribute('aria-pressed', String(other === mode)));
    }
    see(mode);
    // So that it is there when Copy is pressed.
    textOf(theme).catch(() => {});
    for (const [name, color] of Object.entries(theme.buttons[isDark ? 'dark' : 'light'])) download.style.setProperty(`--${name}`, color);

    const title = make('h1', { tabindex: -1 }, theme.name);
    const count = countOf(theme, SORTS.popular.also);
    const label = make(
      'div',
      { class: 'label' },
      make('div', {}, title, make('p', { class: 'by quiet' }, theme.author && `by ${theme.author}, `, `added ${day(theme.added)}`)),
      theme.about && make('p', { class: 'about' }, theme.about),
      count && make('p', { class: 'quiet' }, count),
      make('div', { class: 'buttons' }, download, make('button', { type: 'button', class: 'button', click: ({ currentTarget }) => copy(textOf(theme), currentTarget) }, 'Copy')),
      make(
        'ol',
        { class: 'steps' },
        make('li', {}, 'In Glint, open ', named('Settings'), ', ', named('Themes'), ', and press ', named('Open the gallery'), '.'),
        make('li', {}, 'Press ', named(theme.name), ', then ', named('Try it on'), '. You go on using Glint in it, and press ', named('Keep it'), ' or ', named('Take it off'), '.'),
        make('li', {}, 'Or press ', named('Download'), ' here, and ', named('Import'), ' there.'),
      ),
      theme.tags?.length > 0 && make('p', { class: 'tags' }, theme.tags.map((tag) => make('a', { href: `#${new URLSearchParams({ tag })}` }, tag))),
    );

    const swatch = ({ title: name, color, to, angle, text: written = color }) => {
      const fill = to ? `linear-gradient(${angle}deg, ${color}, ${to})` : color;
      return make(
        'li',
        {},
        make(
          'button',
          { type: 'button', title: `Copy ${written}`, click: ({ currentTarget }) => copy(written, currentTarget) },
          make('span', { class: 'swatch', fill }),
          name,
          make('br'),
          make('code', { 'data-word': true }, written),
        ),
      );
    };
    const colors = theme.swatches.flatMap(({ dark, colors: some }) => [
      theme.swatches.length > 1 && make('h3', {}, dark ? 'In the dark' : 'In the light'),
      make('ul', { class: 'colors' }, some.map(swatch)),
    ]);
    const change = ({ title: name, said: does }) => make('div', {}, make('dt', {}, name), make('dd', {}, does));
    const others = themes.filter((other) => other !== theme && theme.author && other.author === theme.author).sort(SORTS.popular.by);

    const whole = make(
      'article',
      {},
      wayBack(),
      make(
        'div',
        { class: 'page' },
        make('div', {}, frame, theme.modes.length > 1 && make('div', { class: 'choices modes', role: 'group', 'aria-label': 'Mode' }, toggles)),
        label,
        make('section', {}, make('h2', {}, 'What it changes'), theme.changes.length > 0 ? make('dl', { class: 'changes' }, theme.changes.map(change)) : make('p', { class: 'quiet' }, 'Nothing but the colors.')),
        make('section', {}, make('h2', {}, 'Its colors'), theme.swatches.length > 0 ? colors : make('p', { class: 'quiet' }, "Glint's own.")),
      ),
      others.length > 0 &&
        make('section', { class: 'others' }, make('h2', {}, `Also by ${theme.author}`), make('ol', { class: 'wall' }, others.slice(0, 6).map((other) => hung(other)))),
    );
    return { whole, title };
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
    const frame = make('div');
    const found = make('ul', { class: 'found' });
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
      const { look: check, preview, cornerOf, modesOf, fileName } = window.glint;
      const [signs, stickers] = [window.art.signs, window.art.stickers].map(Object.keys);
      const { theme, values, problems } = check(tried, { others: themes.map(({ file, name }) => ({ file, name })), signs, stickers });
      const errors = problems.filter(({ level }) => level === 'error').length;
      verdict.className = `verdict ${errors > 0 ? 'bad' : 'good'}`;
      verdict.textContent = errors > 0 ? `${errors === 1 ? 'One thing' : `${errors} things`} to change before it can be shared` : 'Nothing to change: it can be shared';
      found.replaceChildren(
        ...problems.map(({ level, line, column, said: what }) =>
          make('li', {}, make('button', { type: 'button', click: () => goTo(line, column) }, `Line ${line}`), make('span', { class: level === 'error' ? '' : 'quiet' }, what)),
        ),
      );
      const shown = modesOf(values).map((dark) => {
        const drawn = `data:image/svg+xml,${encodeURIComponent(preview(values, { dark, art: window.art }))}`;
        return make('p', { class: 'window', corner: cornerOf(values) }, make('img', { src: drawn, width: 840, height: 525, alt: `Glint's window with this theme on, in the ${dark ? 'dark' : 'light'}` }));
      });
      frame.replaceChildren(...shown);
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
      wayBack(),
      title,
      make('p', { class: 'quiet' }, 'Paste a theme or change this one. It is drawn as you type, and checked as it would be on GitHub. Nothing is sent anywhere.'),
      make(
        'div',
        { class: 'try' },
        make('div', {}, area, make('p', { class: 'buttons' }, make('button', { type: 'button', class: 'button', click: ({ currentTarget }) => copy(area.value, currentTarget) }, 'Copy'), share)),
        make('div', {}, frame, verdict, found),
      ),
    );
    verdict.textContent = 'One moment';
    Promise.all([bring('glint.js'), bring('art.js')]).then(look, () => {
      verdict.className = 'verdict bad';
      verdict.textContent = "This part of the page couldn't be loaded. Reload the page to try again.";
    });
    return { whole, title };
  }

  // ------------------------------------------------------------------------------------------------------- Where one is

  const wall = gallery();
  /** What is shown, how far down the gallery was left, and whether the gallery is where one came from. */
  let [now, left, isFromWall] = [undefined, 0, false];

  /** The way back to the gallery as it was left, and not to its beginning. */
  function wayBack() {
    const back = (event) => {
      if (!isFromWall) return;
      event.preventDefault();
      history.back();
    };
    return make('a', { class: 'back', href: '#', click: back }, make('span', { 'aria-hidden': 'true' }, '\u2190 '), 'All themes');
  }

  function where() {
    let hash = '';
    try {
      hash = decodeURIComponent(location.hash.slice(1));
    } catch {
      // Nothing that this page wrote.
    }
    if (hash === '/try') return { key: hash, title: 'Try a theme out', make: trying };
    const theme = themes.find((one) => keyOf(one) === hash);
    if (theme) return { key: hash, title: `${theme.name}, a theme for Glint`, make: () => page(theme) };
    const read = new URLSearchParams(location.hash.slice(1));
    const sort = Object.hasOwn(SORTS, read.get('sort') ?? '') ? read.get('sort') : 'popular';
    Object.assign(picked, { q: read.get('q') ?? '', tag: tags.has(read.get('tag')) ? read.get('tag') : '', sort });
    return { key: '', title: 'Themes for Glint', isLost: /^[a-z0-9-]+$/.test(hash) };
  }

  function go() {
    const next = where();
    const last = now;
    if (last?.key === '' && next.key !== '') left = window.scrollY;
    isFromWall = last !== undefined && last.key === '' && next.key !== '';
    now = next;

    const turn = () => {
      document.title = next.title;
      if (next.key === '') {
        wall.show(next.isLost);
        main.replaceChildren(wall.whole);
        window.scrollTo(0, last && last.key !== '' ? left : 0);
        const link = last?.key && main.querySelector(`a[href="#${CSS.escape(last.key)}"]`);
        if (link) link.focus({ preventScroll: true });
      } else {
        const { whole, title } = next.make();
        main.replaceChildren(whole);
        window.scrollTo(0, 0);
        if (last) title.focus({ preventScroll: true });
      }
    };
    const isStill = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (last && last.key !== next.key && document.startViewTransition && !isStill) document.startViewTransition(turn);
    else turn();
  }

  if (sample) {
    document.querySelector('header').after(make('p', { class: 'sample' }, 'These themes and their counts are made up, to work on this page with.'));
  }
  document.querySelector('footer p').append(` Last counted ${days.format(new Date(made))}.`);
  document.querySelector('.skip').addEventListener('click', (event) => {
    event.preventDefault();
    main.focus();
  });
  history.scrollRestoration = 'manual';
  addEventListener('hashchange', go);
  addEventListener('keydown', (event) => {
    const isWriting = /^(input|textarea)$/i.test(event.target.tagName);
    if (event.key === '/' && !isWriting && now?.key === '') {
      event.preventDefault();
      wall.search.focus();
    }
  });
  go();
})();
