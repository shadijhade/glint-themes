// What a theme's file can say: every option, its values and what each does.
//
// This is the only place that is written down. The checks read it, and so do the schema (schema/theme.schema.json), the
// tables in OPTIONS.md and the words of the site. It follows Glint's own source, crates/glint-model/src/style.rs and what is
// in style/ beside it; `GLINT_SOURCE=<a checkout of Glint> npm test` compares the two.

import { FILLS, fillText, hex, parse, parseFill } from './colors.mjs';

/** The version of the format this repository knows. */
export const VERSION = 1;

const KB = 1024;

/** What a file, and each part of it, may have at the most. Glint cuts what is longer, and doesn't read what is larger. */
export const LIMITS = {
  bytes: 512 * KB,
  name: 40,
  author: 40,
  about: 160,
  font: 64,
  tags: 5,
  tag: 16,
  words: 40,
  emoji: 12,
  stickers: 24,
  drawings: 64,
  drawing: 64 * KB,
  drawingName: 40,
  /** The list of all themes. */
  list: 4 * KB * KB,
};
/** With more bytes of drawings than this a theme is in the list of all without them: everyone loads that, and its own file has them. */
export const MUCH = 64 * KB;

const text = (key, title, about, longest) => ({ key, type: 'text', title, about, longest });
const color = (key, title, about) => ({ key, type: FILLS.includes(key) ? 'fill' : 'color', title, about });
const percent = (key, title, about, usual) => ({ key, type: 'percent', title, about, usual });
const number = (key, title, about, usual, least, most) => ({ key, type: 'number', title, about, usual, least, most });
const onOff = (key, title, about, usual) => ({ key, type: 'switch', title, about, usual });
const motif = (key, title, about) => ({ key, type: 'motif', title, about });
/** Values as `[as it is written, as Glint's Settings call it, what it does]`. */
const valuesOf = (values) => values.map(([value, name, does]) => ({ value, name, does }));
/** One of a few. Without a `usual` one, Glint takes it from elsewhere where a theme says nothing. */
const choice = (key, title, about, usual, values) => ({ key, type: 'choice', title, about, usual, values: valuesOf(values) });
/** Any of a few. */
const list = (key, title, about, values) => ({ ...choice(key, title, about, [], values), type: 'list' });

const CORNERS = [
  ['square', 'Square', 'not round at all'],
  ['slight', 'Slight', 'half as round as usual'],
  ['soft', 'Soft', 'as Glint has them'],
  ['round', 'Round', 'rounder'],
  ['full', 'Very round', 'twice as round as usual'],
];
const PATTERNS = [
  ['none', 'None', 'nothing'],
  ['dots', 'Dots', 'rows of dots'],
  ['grid', 'Grid', 'squared paper'],
  ['lines', 'Scan lines', 'fine lines across, as an old screen has them'],
  ['hatch', 'Hatching', 'fine slanted lines'],
  ['crosses', 'Crosses', 'small crosses, far apart'],
  ['checks', 'Checks', 'a chessboard'],
  ['waves', 'Waves', 'waves, as they are drawn in Japan'],
  ['honeycomb', 'Honeycomb', 'cells with six sides'],
  ['hills', 'Map of hills', 'the lines of a map of hills'],
  ['stars', 'Stars', 'the night sky'],
  ['leaves', 'Leaves', 'leaves'],
  ['confetti', 'Confetti', "bits of paper in the theme's colors"],
  ['own', 'Your own', 'the tile called "pattern" in "drawings"'],
];
const SCENES = [
  ['none', 'None', 'nothing'],
  ['peaks', 'Mountains', 'ranges of mountains, one behind the other'],
  ['dunes', 'Dunes', 'a desert under a low sun'],
  ['forest', 'Forest', 'pines in the fog'],
  ['meadow', 'Meadow', 'grass, flowers and fireflies'],
  ['sea', 'Sea', 'waves and a lighthouse'],
  ['reef', 'Reef', 'fish and corals'],
  ['clouds', 'Clouds', 'round clouds'],
  ['blossom', 'Blossom', 'a branch in flower'],
  ['city', 'City', 'a town by night'],
  ['rooftops', 'Rooftops', 'a cat on the roofs'],
  ['planets', 'Planets', 'planets and their paths'],
  ['sunset', 'Retro sunset', 'a sun going down over a grid'],
  ['rays', 'Rays', 'rays from a corner'],
  ['shapes', 'Shapes', 'circles, arcs and zigzags'],
  ['ribbons', 'Ribbons', 'bands that flow'],
  ['circuit', 'Circuit board', 'the paths of a circuit board'],
  ['own', 'Your own', 'the drawing called "scene" in "drawings"'],
];
const WEATHERS = [
  ['none', 'None', 'nothing'],
  ['snow', 'Snow', 'snow'],
  ['rain', 'Rain', 'rain'],
  ['petals', 'Petals', 'petals in the wind'],
  ['leaves', 'Falling leaves', 'leaves in the wind'],
  ['fireflies', 'Fireflies', 'fireflies'],
  ['bubbles', 'Bubbles', 'bubbles that rise'],
  ['embers', 'Embers', 'sparks of a fire'],
  ['stars', 'Twinkling stars', 'stars that twinkle'],
  ['code', 'Falling code', 'letters that fall, as on an old terminal'],
];

/** What a mode has of its own: its colors, and what is behind its window. What isn't there is Glint's, or comes from what is. */
export const PALETTE = [
  color('window', 'Window', 'The window itself: the title bar and the sidebar. It can be dark round light files, or the other way round.'),
  color('title', 'Title bar', "The title bar, where it isn't to be as the window is."),
  color('sidebar', 'Sidebar', "The sidebar, where it isn't to be as the window is."),
  color('sheet', 'File list', 'What the files lie on.'),
  color('head', 'Header', 'What is behind the head over the files. Without it, nothing, or what headCover says. Where a drawing is behind the head, the folder\'s own tab has this color.'),
  color('toolbar', 'Toolbar', "The toolbar, where it isn't to be as menus are."),
  color('preview', 'Preview pane', "The preview pane, where it isn't to be as the file list is."),
  color('panel', 'Menus', 'What floats: menus, dialogs and the toolbar.'),
  color('card', 'Cards', 'What rows, tiles and prints lie on where they are cards, and the boards of shelves. Without it, the same as menus.'),
  color('text', 'Text', 'Names, and everything else that is read.'),
  color('quiet', 'Second text', 'Text that stands back: dates, sizes and hints.'),
  color('accent', 'Highlight', 'What is selected or on, and what else is to be noticed.'),
  color('selection', 'Selected items', "What marks what is selected, where the highlight color isn't to."),
  color('line', 'Lines', 'The lines between the parts of the window.'),
  color('driveBar', 'Drive bars', 'The bars that show how full each drive is. One that is nearly full stays red. Without it, gray in the sidebar and the highlight color in This PC.'),
  color('folder', 'Folders', 'The pictures of folders that have no color of their own.'),
  color('red', 'Red', 'Pictures, and what is wrong.'),
  color('orange', 'Orange', 'Music and archives.'),
  color('yellow', 'Yellow', 'Shortcuts and keys.'),
  color('green', 'Green', 'Spreadsheets, downloads, and what went well.'),
  color('teal', 'Teal', "Programs' own files."),
  color('blue', 'Blue', 'Documents.'),
  color('purple', 'Purple', 'Videos and code.'),
  color('pink', 'Pink', 'The gallery.'),
  color('glow', 'Light', 'The light behind the window, where glowFrom is "own". Without it, the highlight color.'),
  color('patternColor', 'Color of the pattern', 'What the pattern is drawn in. Without it, the text color.'),
  color('weatherColor', 'Color of the weather', 'What the weather is drawn in, and two lighter ones beside it. Without it, colors from the theme.'),
  choice('scene', 'Scene in this mode', 'The scene in this mode alone: a meadow by day can be a town by night.', undefined, SCENES),
  choice('pattern', 'Pattern in this mode', 'The pattern in this mode alone.', undefined, PATTERNS),
  choice('weather', 'Weather in this mode', 'The weather in this mode alone.', undefined, WEATHERS),
];

const MARKS = [
  ['fill', 'Fill', 'one even fill'],
  ['solid', 'Full color', 'the whole color, with what is written on it in one that reads there'],
  ['outline', 'Outlined', 'an outline'],
  ['line', 'Line at the edge', 'a line at the edge'],
];

/** What stands under "style". */
export const STYLE = [
  {
    key: 'light',
    type: 'palette',
    title: 'Colors in the light',
    about: 'The colors Glint has in its light mode. Name as many as you like: the others follow from them.',
  },
  {
    key: 'dark',
    type: 'palette',
    title: 'Colors in the dark',
    about: 'The colors Glint has in its dark mode. Name as many as you like: the others follow from them.',
  },
  choice('accentFrom', 'Highlight color from', 'Whose highlight color it is: `accent` of the theme, or the accent color that somebody has chosen in Windows.', 'own', [
    ['own', 'The theme', "the theme's own"],
    ['windows', 'Windows', 'the accent color chosen in Windows'],
  ]),
  choice('corners', 'Corners', 'How round corners are.', 'soft', CORNERS),
  ...[
    ['cornerRows', 'Corners of rows', 'what is selected is, in the list and in the grid'],
    ['cornerTabs', 'Corners of tabs', 'tabs are'],
    ['cornerControls', 'Corners of buttons', 'buttons and fields are'],
    ['cornerPanels', 'Corners of menus', 'menus, dialogs and cards are'],
    ['cornerSheet', 'Corners of the file list', 'the sheet under the files is'],
    ['cornerBar', 'Corners of the toolbar', 'the toolbar is'],
  ].map(([key, title, whose]) => choice(key, title, `How round ${whose}. Without it, the same as corners.`, undefined, CORNERS)),
  choice('density', 'Row height', 'How much air there is in the rows of files, tabs and places.', 'regular', [
    ['compact', 'Compact', 'lower rows, so more of them fit'],
    ['regular', 'Regular', 'as Glint has them'],
    ['roomy', 'Roomy', 'higher rows, with more air'],
  ]),
  choice('glowFrom', 'Color of the light', 'What the light behind the window takes its color from.', 'place', [
    ['place', 'The folder', 'Pictures, Music and the other places each have a color'],
    ['accent', 'The accent color', 'the highlight color, everywhere'],
    ['own', 'My own', 'the color called glow, in "dark" and in "light"'],
  ]),
  choice('glowShape', 'Where the light is from', 'Where the light behind the window comes from.', 'corner', [
    ['corner', 'From the sidebar', 'the corner over the sidebar, thinner along the top'],
    ['lamp', 'From above', 'the middle of the top edge'],
    ['horizon', 'From below', 'the foot of the window'],
    ['corners', 'From two corners', 'two corners that face each other, each with its own color'],
    ['whole', 'All over', 'everywhere, from one color to the other'],
  ]),
  percent('glowStrength', 'Strength of the light', 'How strong the light behind the window is. 0 is no light, 50 is what Glint has.', 50),
  percent(
    'seeThrough',
    'Seen through the file list',
    'How much of what is behind the window is seen through the file list. 0 is nothing, 50 is what Glint has.',
    50,
  ),
  percent(
    'desktop',
    'Seen of the desktop',
    'How much of the desktop\'s color is seen through the color called window, with "backdrop": "mica". 0 is nothing, 100 is Mica as the title bars of Windows 11 have it. The parts with a color of their own cover it.',
    18,
  ),
  choice('pattern', 'Pattern', 'What is drawn on the window, under everything else.', 'none', PATTERNS),
  percent('patternStrength', 'Strength of the pattern', 'How plain the pattern is. 0 is nothing, 50 is what Glint has.', 50),
  choice('scene', 'Scene', "A scene drawn behind everything, in the theme's own colors.", 'none', SCENES),
  percent('sceneStrength', 'Strength of the scene', 'How plain the scene is. 0 is nothing, 70 is what Glint has.', 70),
  choice('weather', 'Weather', 'What moves behind the parts of the window, while the window is in front.', 'none', WEATHERS),
  percent('weatherStrength', 'Strength of the weather', 'How much of the weather there is. 0 is nothing, 50 is what Glint has.', 50),
  choice('film', 'Film', 'What lies over the whole window.', 'none', [
    ['none', 'None', 'nothing'],
    ['scan', 'Old screen', 'the lines of an old screen'],
    ['grain', 'Grain', 'the grain of paper and film'],
    ['vignette', 'Dark edges', 'darker toward the edges'],
  ]),
  choice('lines', 'Lines', 'How plain the lines between the parts of the window are.', 'soft', [
    ['none', 'None', 'no lines'],
    ['soft', 'Soft', 'as Glint has them'],
    ['clear', 'Distinct', 'plain to see'],
    ['bold', 'Strong', 'in the text color'],
  ]),
  choice('depth', 'Shadows', 'How far what floats stands off the window.', 'soft', [
    ['none', 'No shadows', 'no shadows'],
    ['soft', 'Soft', 'as Glint has them'],
    ['deep', 'Deep', 'wide shadows'],
    ['hard', 'Hard', 'shadows with an edge, as a print has that is stuck on'],
  ]),
  choice(
    'glass',
    'Made of glass',
    'What of the window is of glass, which shows what is behind it, blurred and bent at its edges. There has to be something to see: a scene, a pattern, a light or a window in two colors.',
    'none',
    [
      ['none', 'None', 'nothing'],
      ['floats', 'Menus and the toolbar', 'what floats: menus, dialogs, and a toolbar that is "floating"'],
      ['panels', 'The panels too', 'the address as well, and the sidebar and the preview where the sheet is "islands"'],
      ['all', "The files' sheet too", 'the sheet under the files as well'],
    ],
  ),
  choice('glassKind', 'Kind of glass', 'What kind of glass that is.', 'soft', [
    ['clear', 'Clear as water', 'hardly blurred, with thick edges that bend what is behind them'],
    ['soft', 'Frosted', 'frosted a little'],
    ['thick', 'Milky', 'thick and milky, with only the colors behind it to be seen'],
    ['acrylic', 'Acrylic', 'flat and very blurred, as the menus of Windows 11'],
  ]),
  percent('glassTint', 'Color in the glass', "How much of the part's own color is in the glass. 0 is none, 30 is what Glint has.", 30),
  choice('marks', 'Selected items', 'What marks what is selected, and the tab and the place you are in.', 'fill', [
    ...MARKS.slice(0, -1),
    ['line', 'Line at the edge', 'a line at the edge, and one at the foot of the field that you type in'],
  ]),
  choice('rows', 'Rows', 'What the rows of files look like.', 'plain', [
    ['plain', 'Plain', 'plain rows'],
    ['ruled', 'Lines between', 'a line under each row'],
    ['cards', 'Cards', 'each row a card'],
  ]),
  choice('tiles', 'Tiles', 'What the tiles of the grid look like.', 'plain', [
    ['plain', 'Plain', 'pictures with their names under them'],
    ['card', 'Cards', 'each on a card'],
    ['polaroid', 'Prints', 'each a print with a white edge'],
    ['shelf', 'Shelves', 'in rows on shelves'],
  ]),
  choice('motion', 'Motion', 'How things come, go and turn.', 'usual', [
    ['quick', 'Quick', 'in half the time'],
    ['usual', 'Usual', 'as Glint has it'],
    ['slow', 'Slow', 'with more time'],
    ['springy', 'Springy', 'a little past where they go, and back'],
  ]),
  choice('icons', 'Icons', 'How folders, files and places are drawn.', 'glint', [
    ['glint', 'Glint', 'as Glint draws them'],
    ['flat', 'Flat', 'plain shapes'],
    ['line', 'Outlined', 'outlines'],
    ['glass', 'Glass', 'bright glass'],
    ['block', 'Block', 'thick lines and hard shadows'],
    ['pixel', 'Pixels', 'large pixels'],
    ['sketch', 'Sketch', 'drawn by hand'],
    ['neon', 'Neon', 'glowing tubes'],
  ]),
  choice('tones', 'Colors of the icons', 'What colors the pictures of files and places have.', 'kinds', [
    ['kinds', 'Each kind its own', 'each kind of file its own color'],
    ['pastel', 'Pastel', 'each kind its own, light and soft'],
    ['muted', 'Muted', 'each kind its own, nearly gray'],
    ['two', 'Two colors', 'folders in their color, all else in the highlight color'],
    ['one', 'One color', 'all in the color of folders'],
    ['ink', 'The text color', 'all in the text color'],
  ]),
  choice('names', 'Colors of the names', 'What color the names of files are written in.', 'plain', [
    ['plain', 'The text color', 'the text color'],
    ['folders', 'Folders in color', 'folders in the color of folders'],
    ['kinds', 'All in color', 'each in the color of its kind'],
  ]),
  choice('strokes', 'Signs', 'How the small signs on buttons and in menus are drawn.', 'regular', [
    ['thin', 'Thin', 'thin lines'],
    ['regular', 'Regular', 'as Glint has them'],
    ['thick', 'Thick', 'thick lines'],
    ['sharp', 'Sharp', 'corners instead of round ends'],
    ['windows', 'Like Windows', 'the signs of Windows itself, in thin lines'],
  ]),
  choice('sheet', 'File list', 'What the files lie on.', 'joined', [
    ['joined', 'Part of the window', 'a sheet that goes to the edges of the window'],
    ['card', 'Card', 'a card, with the window round it'],
    ['islands', 'Islands', 'the files, the sidebar and the preview each on a card'],
    ['open', 'None', 'nothing: the files are on the window itself'],
  ]),
  choice('buttons', "The window's buttons", 'The buttons that minimize, maximize and close the window.', 'windows', [
    ['windows', 'Like Windows', 'as Windows has them'],
    ['dots', 'Dots', 'three dots'],
  ]),
  choice('head', 'Header size', "How large the head over the files is: the folder's picture and its name.", 'regular', [
    ['hidden', 'Hidden', 'no head'],
    ['small', 'Small', 'one line'],
    ['regular', 'Regular', 'as Glint has it'],
    ['large', 'Large', 'larger'],
    ['huge', 'Huge', 'a title page'],
    ['poster', 'As on a poster', 'a poster: the name as large as there is room for'],
  ]),
  choice('headAlign', 'Place of the name', "Where the folder's name is in the head.", 'start', [
    ['start', 'In line with the files', 'where the rows under it begin'],
    ['center', 'In the middle', 'in the middle, as a title page has it'],
  ]),
  choice('headCase', 'Letters of the name', "How the folder's name is written in the head.", 'plain', [
    ['plain', 'As it is', 'as it is'],
    ['upper', 'Capitals', 'IN CAPITALS'],
    ['lower', 'Small letters', 'in small letters'],
  ]),
  choice('headWeight', 'Weight of the name', "How heavy the folder's name is in the head.", 'semibold', [
    ['thin', 'Thin', 'thin'],
    ['regular', 'Regular', 'as text is'],
    ['semibold', 'Semibold', 'as Glint has it'],
    ['heavy', 'Heavy', 'as heavy as the font gets'],
  ]),
  choice('headCover', 'Behind the head', 'What is behind the head.', 'none', [
    ['none', 'None', 'nothing'],
    ['wash', 'A wash of color', 'the color of the place, gone before the files begin'],
    ['block', 'A block of color', 'a block of the color called head, or of the highlight color, from one side of the files to the other'],
    ['card', 'A card of color', 'a card of that color that lies on the files'],
    ['scene', 'The scene', 'the drawing called "head", or else the scene, here and not behind the window (a wash of color where there is neither)'],
  ]),
  onOff('headPicture', 'Folder picture', "Whether the folder's picture is beside its name.", true),
  onOff('headChips', 'Folder facts', 'Whether the head counts each kind of file.', true),
  onOff('headBand', 'Band of color', 'Whether there is a band under the head with the share of each kind of file.', true),
  choice('tabs', 'Tabs', 'Where the open tabs are.', 'sidebar', [
    ['sidebar', 'In the sidebar', 'a list at the top of the sidebar'],
    ['top', 'On top', 'a row over the files'],
    ['folder', 'Folder tabs', 'a row over the files, the open one a part of the sheet, as the tabs of paper folders are'],
    ['title', 'In the title bar', 'a row in the title bar, as in Windows 11, over a row with the address: a toolbar at the top is in that too, unless it floats'],
  ]),
  choice('tabMarks', 'Mark on the open tab', 'What marks the open tab. Without it, the same as marks.', undefined, MARKS),
  choice(
    'sidebar',
    'Side of the sidebar',
    'The side of the window the sidebar is on. In a language read from the right, the other way round.',
    'start',
    [
      ['start', 'Left', 'on the left'],
      ['end', 'Right', 'on the right'],
    ],
  ),
  choice('bar', 'Toolbar position', 'The edge of the files the toolbar is at.', 'bottom', [
    ['top', 'Top', 'over the files'],
    ['bottom', 'Bottom', 'under the files'],
  ]),
  choice(
    'barAlign',
    'Toolbar alignment',
    'Where the toolbar is along that edge. In a language read from the right, the other way round.',
    'center',
    [
      ['start', 'Left', 'on the left'],
      ['center', 'Middle', 'in the middle'],
      ['end', 'Right', 'on the right'],
    ],
  ),
  choice('barWords', 'Toolbar words', "What the toolbar's buttons say.", 'auto', [
    ['auto', 'Icons and words', 'words while there is room'],
    ['icons', 'Icons only', 'signs alone'],
  ]),
  choice('barShape', 'Toolbar shape', 'What the toolbar looks like.', 'floating', [
    ['floating', 'Floating', 'an island that floats'],
    ['flat', 'Flat', 'a part of the window: no fill, no outline, no shadow'],
    ['strip', 'Full width', 'a strip from one side of the files to the other'],
  ]),
  choice('barFill', 'Toolbar color', 'What the toolbar is filled with, where the colors have none called toolbar.', 'panel', [
    ['panel', 'Like menus', 'the color of menus'],
    ['ink', 'The text color', 'the text color, with its words in the color of the file list'],
    ['accent', 'The accent color', 'the highlight color'],
  ]),
  list('barHides', 'Left out of the toolbar', "The parts the toolbar is without. They stay in the toolbar's menus, or have a key.", [
    ['new', 'New folder', 'New folder and the New menu'],
    ['paste', 'Paste', 'Paste'],
    ['tools', 'Tools', 'the Tools menu'],
    ['views', 'List and grid', 'list, grid and columns'],
    ['disk', 'Disk usage', 'Disk usage and Folder sizes'],
    ['palette', 'Command palette', 'the command palette'],
    ['switches', 'Switches', 'hidden items, the preview, two panes and the others'],
  ]),
  choice('address', 'Address field', 'What the address field looks like.', 'box', [
    ['box', 'Box', 'a box'],
    ['pill', 'Pill', 'a pill'],
    ['line', 'Line', 'words over a line'],
    ['plain', 'Plain', 'words on the window'],
  ]),
  motif('emblem', 'Sign of the window', "What is in the place of Glint's own mark in the title bar."),
  motif('folderSign', 'Sign on folders', 'What is on every folder that has no sign of its own, wherever folders are drawn large.'),
  choice(
    'mirrors',
    'Mirrored in Arabic',
    'What looks the other way in a language that is read from the right, where the window itself is mirrored. What has a place is on the other side there in any case.',
    'scenes',
    [
      ['scenes', 'Scenes', 'the scene, and what is behind the head'],
      ['all', 'Scenes and stickers', 'those, and the stickers'],
      ['none', 'Nothing', 'nothing: for drawings with words in them'],
    ],
  ),
  {
    key: 'stickers',
    type: 'stickers',
    title: 'Stickers',
    about: `What is stuck on the window, from the back to the front: ${LIMITS.stickers} at the most.`,
    usual: [],
  },
  {
    key: 'drawings',
    type: 'drawings',
    title: 'Drawings',
    about: `Drawings of the theme's own, each the text of an SVG under its name: ${LIMITS.drawings} at the most, each up to ${LIMITS.drawing / KB} KB.`,
    usual: {},
  },
];

/** The colors of the window by what they are for. A sticker, and a drawing, has the color the theme has for that. */
export const ROLES = valuesOf([
  ['accent', 'The accent color', 'the highlight color'],
  ['second', 'The second color', "the color the highlight or the light goes to, or else the folders'"],
  ['text', 'The text color', 'the text'],
  ['quiet', 'Quiet text', 'the second text'],
  ['folder', 'Folders', 'folders'],
  ['window', 'The window', 'the window'],
  ['sheet', 'The files', 'the file list'],
  ['panel', 'Menus and dialogs', 'menus'],
  ['red', 'Red', "the theme's red"],
  ['orange', 'Orange', "the theme's orange"],
  ['yellow', 'Yellow', "the theme's yellow"],
  ['green', 'Green', "the theme's green"],
  ['teal', 'Teal', "the theme's teal"],
  ['blue', 'Blue', "the theme's blue"],
  ['purple', 'Purple', "the theme's purple"],
  ['pink', 'Pink', "the theme's pink"],
]);

/** What a sticker says. Only what it shows has to be there. */
export const STICKER = [
  motif('draw', 'What it shows', 'What the sticker shows.'),
  choice('at', 'Place', 'The place it keeps to when the window gets another size.', 'bottom-end', [
    ['top-start', 'Top left', 'the upper left corner'],
    ['top', 'Top', 'the middle of the top'],
    ['top-end', 'Top right', 'the upper right corner'],
    ['start', 'Left', 'the middle of the left side'],
    ['middle', 'Middle', 'the middle'],
    ['end', 'Right', 'the middle of the right side'],
    ['bottom-start', 'Bottom left', 'the lower left corner'],
    ['bottom', 'Bottom', 'the middle of the foot'],
    ['bottom-end', 'Bottom right', 'the lower right corner'],
  ]),
  number('x', 'Across', 'How many pixels it is from there: into the window from a side, to the right from the middle. Less than 0 is over the edge.', 24, -4000, 4000),
  number('y', 'Down', 'How many pixels it is from there: into the window from the top or the foot, down from the middle.', 24, -4000, 4000),
  number('size', 'Height', 'How many pixels it is high.', 120, 12, 1000),
  choice('on', 'Layer', 'How far to the front it is.', 'files', [
    ['window', 'Behind', 'behind everything'],
    ['files', 'Under the files', 'on the sheet, under the files; at its top it ends where they do, also with a preview beside them'],
    ['head', 'Folder header', 'on the head over the files, behind its words'],
    ['breakout', 'Out of the header', 'on the head too, and out over its top where it is higher than that: over the tabs and the title bar, and over the words there'],
    ['sidebar', 'Sidebar', 'on the sidebar, behind its words, also where that is a card'],
    ['top', 'On top', 'over everything; the pointer goes through it'],
  ]),
  { ...number('turn', 'Turn', 'How many degrees it is turned round the clock. Emoji and words are not turned.', 0, -360, 360), goesRound: true },
  onOff('flip', 'Flip', 'Whether it looks the other way than it was drawn. Emoji and words do not.', false),
  { key: 'color', type: 'ink', title: 'Color', about: 'What a sign or words are drawn in, and what a drawing calls "@color": a color of the window by what it is for, or one of its own.', usual: 'accent', values: ROLES },
  percent('strength', 'Strength', 'How plain it is. 0 is nothing, 100 is all of it.', 100),
  choice('moves', 'Motion', 'How it moves: slowly, from the place it has, and only while the window is in front.', 'still', [
    ['still', 'Stays still', 'it stays where it is'],
    ['floats', 'Floats', 'up and down, as a balloon'],
    ['drifts', 'Drifts', 'to one side and back, farther than it floats: a leaf on water'],
    ['glows', 'Glows', 'it turns pale and comes back, as embers do'],
    ['passes', 'Passes by', 'across all of what it is on, to the right or, with "flip", to the left, and in again at the other side: a cloud, a train'],
  ]),
  onOff('mirrors', 'Mirrors', 'Whether it can look the other way where "mirrors" is "all" and the window is read from the right. false is for what has letters in it.', true),
  number('room', 'Room', 'How many pixels wide what it is on has to be for it to be there: the window, the files, the head, the sidebar. It is there everywhere without it.', 0, 0, 4000),
  onOff(
    'keepsClear',
    'Nothing lies over it',
    'At the top or the foot of the sidebar: the rows begin under it, or end over it, and none of them lies on it. Where it would take more than a third of a low sidebar, it is not there.',
    false,
  ),
];

/**
 * The drawings Glint has a use for by their names: `folder` is for every folder, and `folder-music` for the one of music alone.
 * Those with any other name are there for stickers and signs, as "own:moon". Each of them can be there for one mode alone, as
 * `folder-dark` and `moon-light`, and comes before the one for both then.
 */
export const DRAWN = [
  { name: 'scene', does: 'the scene behind the window, where scene is "own"', of: ['dark', 'light'] },
  { name: 'head', does: 'what is behind the head, where headCover is "scene": about 20 times as wide as it is high', of: ['dark', 'light'] },
  { name: 'pattern', does: 'the tile of the pattern, where pattern is "own"', of: ['dark', 'light'] },
  { name: 'folder', does: 'folders', of: ['home', 'desktop', 'documents', 'downloads', 'pictures', 'music', 'videos'] },
  {
    name: 'file',
    does: 'files',
    of: 'image video audio text sheet slides book archive code data script settings font database disc key link app'.split(' '),
  },
  {
    name: 'place',
    does: 'the signs of places, in the sidebar and on tabs',
    of: 'home pc desktop documents downloads pictures music videos recent gallery search workspaces drive usb network disc cloud linux bin plugins themes settings'.split(' '),
  },
];
/** Every one of those names. */
export const USES = DRAWN.flatMap(({ name, of }) => [name, ...of.map((part) => `${name}-${part}`)]);

/** What the drawing `name` is called without the mode it is for. */
export const bothOf = (name) => name.replace(/-(?:dark|light)$/, '');

/** What stands at the top of the file, beside "glint" and "version". */
export const ROOT = [
  text('name', 'Name', 'What the theme is called. Its file is called the same: "Paper & Ink" is paper-ink.json.', LIMITS.name),
  text('author', 'Author', 'Who made it. Any name you like, or leave it out.', LIMITS.author),
  text('about', 'About', 'A line about it.', LIMITS.about),
  {
    key: 'tags',
    type: 'tags',
    title: 'Tags',
    about: `Words the theme is found by, in small letters: ${LIMITS.tags} at the most, each up to ${LIMITS.tag} characters.`,
  },
  choice('mode', 'Mode', 'The mode the theme is made for. Glint goes into it, and back once the theme comes off. Without it, the theme is made for both.', undefined, [
    ['dark', 'Dark', 'always dark'],
    ['light', 'Light', 'always light'],
    ['system', 'System', 'both: Glint stays in the mode it is in'],
  ]),
  choice('backdrop', 'Backdrop', "The window's material. Without it, Glint keeps the one it has.", undefined, [
    ['mica', 'Mica', "Windows 11's Mica, which lets a little of the desktop through"],
    ['solid', 'Solid', 'one even color'],
  ]),
  text('font', 'Font', "The font of everything but code. Where it isn't installed, Glint's own is used.", LIMITS.font),
  text('headFont', 'Header font', "The font of the folder's name over its files. Without it, the same as everything else.", LIMITS.font),
  text('codeFont', 'Code font', 'The font of code.', LIMITS.font),
  choice('textWeight', 'Text weight', 'How heavy text is.', 'regular', [
    ['regular', 'Regular', 'as it is meant'],
    ['semibold', 'Semibold', 'heavier, and what stands out is bold'],
    ['bold', 'Bold', 'all of it bold'],
  ]),
  onOff('stripes', 'Stripes', 'Whether every other row of files has a ground.', false),
  { key: 'style', type: 'style', title: 'Style', about: 'Everything else: colors, shapes, and where the parts of the window are.' },
];

/** What says how a theme is called and whose it is, and nothing of how Glint looks. */
export const LABEL = ['name', 'author', 'about', 'tags'];

/** The names this repository keeps to itself: Glint's own look is called Glint. */
export const TAKEN = ['glint'];

/** File names Windows gives to devices: a folder with such a file in it can't be copied to a PC. */
const DEVICES = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/;

const byKey = (options) => new Map(options.map((option) => [option.key, option]));
const [roots, styles, colors, stickers] = [ROOT, STYLE, PALETTE, STICKER].map(byKey);

/** The option called `key` at the top of the file, in its style, among its colors, or of a sticker. */
export const option = {
  root: (key) => roots.get(key),
  style: (key) => styles.get(key),
  color: (key) => colors.get(key),
  sticker: (key) => stickers.get(key),
};

// ------------------------------------------------------------------------------------------------------------------- Texts

/** Whether `code` draws nothing, or turns the text around it: Glint leaves such characters out of names. */
const isHidden = (code) =>
  (code >= 0x200b && code <= 0x200f) ||
  (code >= 0x2028 && code <= 0x202e) ||
  (code >= 0x2060 && code <= 0x2069) ||
  code === 0xfeff;

const isControl = (code) => code < 0x20 || (code >= 0x7f && code < 0xa0);

/** Whether `text` has a character that can't be seen. */
export const hasHidden = (text) => [...text].some((letter) => isHidden(letter.codePointAt(0)) || isControl(letter.codePointAt(0)));

/** `text` as Glint shows it: on one line, without what can't be seen, and no longer than `longest`. */
export function oneLine(text, longest = Infinity) {
  const shown = [...text]
    .filter((letter) => !isHidden(letter.codePointAt(0)))
    .map((letter) => (isControl(letter.codePointAt(0)) ? ' ' : letter));
  const words = shown.join('').split(/\s+/u).filter(Boolean).join(' ');
  return [...words].slice(0, longest).join('').trimEnd();
}

/** How many characters `text` has, as Glint counts them. */
export const lengthOf = (text) => [...text].length;
/** How many bytes it has in a file. */
export const bytesOf = (text) => new TextEncoder().encode(text).length;
/** How many of the bytes of `theme` are its drawings. */
export const weightOf = ({ style }) => (Object.keys(style?.drawings ?? {}).length > 0 ? bytesOf(JSON.stringify(style.drawings)) : 0);

/** The name of the file of a theme called `name`, as Glint makes it. None where the name has no letter a file's name can have. */
export function fileName(name) {
  const words = name.split(/[^A-Za-z0-9]+/).filter(Boolean);
  return words.length > 0 ? `${words.join('-').toLowerCase()}.json` : undefined;
}

/** Whether `file` is a name that a theme's file can have here. */
export const isFileName = (file) => /^[a-z0-9]+(-[a-z0-9]+)*\.json$/.test(file) && !DEVICES.test(file.slice(0, -5));

/** Whether Windows keeps `file`'s name for a device. */
export const isDevice = (file) => DEVICES.test(file.replace(/\.json$/, ''));

/** Two names that are the same to Glint. */
export const isSameName = (a, b) => oneLine(a, LIMITS.name).toLowerCase() === oneLine(b, LIMITS.name).toLowerCase();

// ------------------------------------------------------------------------------------------------------------------ Motifs

/** Whether `name` can be the name of a sign or of a drawing. */
export const isDrawingName = (name) => name.length <= LIMITS.drawingName && /^[a-z][a-z0-9-]*$/.test(name);

/** What joins several emoji into one, and what asks for the picture of a sign. */
const JOINS = [0x200d, 0xfe0f, 0x20e3];

/** Whether `text` is an emoji and nothing else: no letter of any language, and nothing that turns the text around it. */
function isEmoji(text) {
  const codes = [...text].map((letter) => letter.codePointAt(0));
  const isDigit = (code) => code >= 0x30 && code <= 0x39;
  const isDrawn = (code) =>
    (code >= 0x2190 && code <= 0x2bff) ||
    (code >= 0x1f000 && code <= 0x1faff) ||
    (code >= 0xe0020 && code <= 0xe007f) ||
    [0x3030, 0x303d, 0x3297, 0x3299, 0xa9, 0xae].includes(code);
  const isPart = (code) => JOINS.includes(code) || isDigit(code) || isDrawn(code);
  return codes.length <= LIMITS.emoji && codes.every(isPart) && (codes.includes(0x20e3) || codes.some(isDrawn));
}

/**
 * Something small to be drawn: on a sticker, in the place of Glint's mark, or on folders. `{ kind, name }`: a `sign` by its
 * name, an `emoji`, `words`, a drawing that comes with Glint (`art`), or one of the theme's own (`own`). None where `text`
 * names nothing.
 */
export function motifOf(text) {
  if (typeof text !== 'string') return undefined;
  const said = text.trim();
  const kind = ['own', 'art'].find((one) => said.startsWith(`${one}:`));
  if (kind) return isDrawingName(said.slice(4)) ? { kind, name: said.slice(4) } : undefined;
  if (said.startsWith('words:')) {
    const words = oneLine(said.slice(6), LIMITS.words);
    return words ? { kind: 'words', name: words } : undefined;
  }
  if (isDrawingName(said)) return { kind: 'sign', name: said };
  return isEmoji(said) ? { kind: 'emoji', name: said } : undefined;
}

/** A motif as it is written. */
export const motifText = ({ kind, name }) => (['sign', 'emoji'].includes(kind) ? name : `${kind}:${name}`);

/** Every motif of a theme's `style`, with what has it. */
export function motifsOf(style) {
  const named = ['emblem', 'folderSign'].map((key) => [key, style?.[key]]);
  const stuck = (Array.isArray(style?.stickers) ? style.stickers : []).map((sticker) => ['stickers', sticker?.draw]);
  return [...named, ...stuck].flatMap(([key, text]) => {
    const read = motifOf(text);
    return read ? [{ key, ...read }] : [];
  });
}

// ---------------------------------------------------------------------------------------------------------- As Glint reads it

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const within = (value, least, most) => Math.min(most, Math.max(least, value));

/** What each kind of option is to Glint where `value` is written. None where it can't be read. */
const READ = {
  text: (value, { longest }) => (typeof value === 'string' && oneLine(value, longest)) || undefined,
  tags: (value) => {
    if (!Array.isArray(value)) return undefined;
    const tags = value.filter((tag) => typeof tag === 'string').map((tag) => oneLine(tag, LIMITS.tag).toLowerCase());
    return [...new Set(tags.filter(Boolean))].slice(0, LIMITS.tags);
  },
  choice: (value, is) => (is.values.some((one) => one.value === value) ? value : undefined),
  list: (value, is) => (Array.isArray(value) ? is.values.map((one) => one.value).filter((one) => value.includes(one)) : undefined),
  color: (value) => parse(value) && hex(parse(value)),
  fill: (value) => parseFill(value) && fillText(parseFill(value)),
  ink(value, is) {
    const said = typeof value === 'string' ? value.trim() : '';
    return said.startsWith('#') ? READ.color(said) : READ.choice(said, is);
  },
  percent: (value) => (Number.isInteger(value) && value >= 0 && value <= 255 ? Math.min(value, 100) : undefined),
  number(value, { least, most, goesRound }) {
    if (!Number.isInteger(value) || Math.abs(value) > 32767) return undefined;
    return goesRound ? (value % 360) + 0 : within(value, least, most);
  },
  switch: (value) => (typeof value === 'boolean' ? value : undefined),
  motif: (value) => motifOf(value) && motifText(motifOf(value)),
  /** Those that show something. */
  stickers(value) {
    if (!Array.isArray(value)) return undefined;
    const read = value.filter(isObject).map((sticker) => readAll(STICKER, sticker));
    return read.filter(({ draw }) => draw).slice(0, LIMITS.stickers);
  },
  /** Those that can be drawings, by their names. scripts/drawings.mjs reads what is in them. */
  drawings(value) {
    if (!isObject(value)) return undefined;
    const isDrawing = ([name, svg]) => isDrawingName(name) && typeof svg === 'string' && svg.includes('<svg') && bytesOf(svg) <= LIMITS.drawing;
    const read = Object.entries(value).filter(isDrawing).sort(([a], [b]) => (a < b ? -1 : 1));
    return Object.fromEntries(read.slice(0, LIMITS.drawings));
  },
  palette: (value) => readAll(PALETTE, value),
  style: (value) => readAll(STYLE, value),
};

function readAll(options, from) {
  if (!isObject(from)) return undefined;
  const read = options.map((is) => [is.key, Object.hasOwn(from, is.key) ? READ[is.type](from[is.key], is) : undefined]);
  return Object.fromEntries(read.filter(([, value]) => value !== undefined));
}

/** `theme` as Glint reads it: what it doesn't know or can't read is left out, and the others are taken. */
export const asGlintReads = (theme) => ({ glint: 'theme', version: VERSION, ...readAll(ROOT, theme) });

/**
 * What `key` of a theme's style is, with Glint's own where the theme says nothing. What a mode can have for itself is asked for
 * in the `dark` or in the light: that mode's own, or the one of both.
 */
export function chosen(theme, key, dark) {
  const own = dark !== undefined && colors.get(key)?.type === 'choice' ? theme.style?.[dark ? 'dark' : 'light']?.[key] : undefined;
  return own ?? theme.style?.[key] ?? styles.get(key).usual;
}

/** The theme's own drawing for the first of `names` it has one for. */
export const drawingOf = (theme, ...names) => {
  const name = names.find((one) => Object.hasOwn(theme.style?.drawings ?? {}, one));
  return name && theme.style.drawings[name];
};

/** The modes a theme is made for: `[true]` the dark, `[false]` the light, or both, the dark first. */
export function modesOf(theme) {
  if (theme.mode === 'dark') return [true];
  if (theme.mode === 'light') return [false];
  return [true, false];
}
