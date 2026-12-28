# Every option a theme has

This is what a theme's file can say. You need none of it to [make a theme](GUIDE.md): the Theme Studio in Glint has all of this to
press and to drag. It is for whoever writes a theme by hand, or wants to know what a word in somebody's file does.

- [At the top of the file](#at-the-top-of-the-file)
- [In `"style"`](#in-style): shapes, scenes, icons, and where the parts of the window are
- [Colors, in `"light"` and in `"dark"`](#colors-in-light-and-in-dark)
- [Signs, emoji, words and drawings](#signs-emoji-words-and-drawings)
- [A sticker](#a-sticker)
- [Colors by what they are for](#colors-by-what-they-are-for)
- [Drawings of your own](#drawings-of-your-own)

Only `glint`, `version` and `name` are needed. What a theme doesn't say stays as Glint has it: that is what is **bold** here.

[A whole theme](GUIDE.md#by-hand) to start from is in the guide. Visual Studio Code completes and explains every option as you
type, in a copy of this repository.

<!-- options -->

## At the top of the file

`"glint": "theme"` and `"version": 1` come first: Glint knows a theme by them. `"name"` is needed too. The rest is up to you.

| Option | What it is | Values |
| --- | --- | --- |
| `name` | What the theme is called. Its file is called the same: "Paper & Ink" is paper-ink.json. | Up to 40 characters |
| `author` | Who made it. Any name you like, or leave it out. | Up to 40 characters |
| `about` | A line about it. | Up to 160 characters |
| `tags` | Words the theme is found by, in small letters: 5 at the most, each up to 16 characters. | A list of texts, `["dark", "calm"]` |
| `mode` | The mode the theme is made for. Glint goes into it, and back once the theme comes off. Without it, the theme is made for both. | `dark` always dark<br>`light` always light<br>`system` both: Glint stays in the mode it is in |
| `backdrop` | The window's material. Without it, Glint keeps the one it has. | `mica` Windows 11's Mica, which lets a little of the desktop through<br>`solid` one even color |
| `font` | The font of everything but code. Where it isn't installed, Glint's own is used. | Up to 64 characters |
| `headFont` | The font of the folder's name over its files. Without it, the same as everything else. | Up to 64 characters |
| `codeFont` | The font of code. | Up to 64 characters |
| `textWeight` | How heavy text is. | **`regular`** as it is meant<br>`semibold` heavier, and what stands out is bold<br>`bold` all of it bold |
| `stripes` | Whether every other row of files has a ground. | `true` or **`false`** |
| `style` | Everything else: colors, shapes, and where the parts of the window are. | [The options in the next table](#in-style) |

## In `"style"`

| Option | What it is | Values |
| --- | --- | --- |
| `light` | The colors Glint has in its light mode. Name as many as you like: the others follow from them. | [The colors](#colors-in-light-and-in-dark) |
| `dark` | The colors Glint has in its dark mode. Name as many as you like: the others follow from them. | [The colors](#colors-in-light-and-in-dark) |
| `accentFrom` | Whose highlight color it is: `accent` of the theme, or the accent color that somebody has chosen in Windows. | **`own`** the theme's own<br>`windows` the accent color chosen in Windows |
| `corners` | How round corners are. | `square` not round at all<br>`slight` half as round as usual<br>**`soft`** as Glint has them<br>`round` rounder<br>`full` twice as round as usual |
| `cornerRows` | How round what is selected is, in the list and in the grid. Without it, the same as corners. | The same as `corners` |
| `cornerTabs` | How round tabs are. Without it, the same as corners. | The same as `corners` |
| `cornerControls` | How round buttons and fields are. Without it, the same as corners. | The same as `corners` |
| `cornerPanels` | How round menus, dialogs and cards are. Without it, the same as corners. | The same as `corners` |
| `cornerSheet` | How round the sheet under the files is. Without it, the same as corners. | The same as `corners` |
| `cornerBar` | How round the toolbar is. Without it, the same as corners. | The same as `corners` |
| `density` | How much air there is in the rows of files, tabs and places. | `compact` lower rows, so more of them fit<br>**`regular`** as Glint has them<br>`roomy` higher rows, with more air |
| `glowFrom` | What the light behind the window takes its color from. | **`place`** Pictures, Music and the other places each have a color<br>`accent` the highlight color, everywhere<br>`own` the color called glow, in "dark" and in "light" |
| `glowShape` | Where the light behind the window comes from. | **`corner`** the corner over the sidebar, thinner along the top<br>`lamp` the middle of the top edge<br>`horizon` the foot of the window<br>`corners` two corners that face each other, each with its own color<br>`whole` everywhere, from one color to the other |
| `glowStrength` | How strong the light behind the window is. 0 is no light, 50 is what Glint has. | 0 to 100, **50** |
| `seeThrough` | How much of what is behind the window is seen through the file list. 0 is nothing, 50 is what Glint has. | 0 to 100, **50** |
| `desktop` | How much of the desktop's color is seen through the color called window, with "backdrop": "mica". 0 is nothing, 100 is Mica as the title bars of Windows 11 have it. The parts with a color of their own cover it. | 0 to 100, **18** |
| `pattern` | What is drawn on the window, under everything else. | **`none`** nothing<br>`dots` rows of dots<br>`grid` squared paper<br>`lines` fine lines across, as an old screen has them<br>`hatch` fine slanted lines<br>`crosses` small crosses, far apart<br>`checks` a chessboard<br>`waves` waves, as they are drawn in Japan<br>`honeycomb` cells with six sides<br>`hills` the lines of a map of hills<br>`stars` the night sky<br>`leaves` leaves<br>`confetti` bits of paper in the theme's colors<br>`own` the tile called "pattern" in "drawings" |
| `patternStrength` | How plain the pattern is. 0 is nothing, 50 is what Glint has. | 0 to 100, **50** |
| `scene` | A scene drawn behind everything, in the theme's own colors. | **`none`** nothing<br>`peaks` ranges of mountains, one behind the other<br>`dunes` a desert under a low sun<br>`forest` pines in the fog<br>`meadow` grass, flowers and fireflies<br>`sea` waves and a lighthouse<br>`reef` fish and corals<br>`clouds` round clouds<br>`blossom` a branch in flower<br>`city` a town by night<br>`rooftops` a cat on the roofs<br>`planets` planets and their paths<br>`sunset` a sun going down over a grid<br>`rays` rays from a corner<br>`shapes` circles, arcs and zigzags<br>`ribbons` bands that flow<br>`circuit` the paths of a circuit board<br>`own` the drawing called "scene" in "drawings" |
| `sceneStrength` | How plain the scene is. 0 is nothing, 70 is what Glint has. | 0 to 100, **70** |
| `weather` | What moves behind the parts of the window, while the window is in front. | **`none`** nothing<br>`snow` snow<br>`rain` rain<br>`petals` petals in the wind<br>`leaves` leaves in the wind<br>`fireflies` fireflies<br>`bubbles` bubbles that rise<br>`embers` sparks of a fire<br>`stars` stars that twinkle<br>`code` letters that fall, as on an old terminal |
| `weatherStrength` | How much of the weather there is. 0 is nothing, 50 is what Glint has. | 0 to 100, **50** |
| `film` | What lies over the whole window. | **`none`** nothing<br>`scan` the lines of an old screen<br>`grain` the grain of paper and film<br>`vignette` darker toward the edges |
| `lines` | How plain the lines between the parts of the window are. | `none` no lines<br>**`soft`** as Glint has them<br>`clear` plain to see<br>`bold` in the text color |
| `depth` | How far what floats stands off the window. | `none` no shadows<br>**`soft`** as Glint has them<br>`deep` wide shadows<br>`hard` shadows with an edge, as a print has that is stuck on |
| `glass` | What of the window is of glass, which shows what is behind it, blurred and bent at its edges. There has to be something to see: a scene, a pattern, a light or a window in two colors. | **`none`** nothing<br>`floats` what floats: menus, dialogs, and a toolbar that is "floating"<br>`panels` the address as well, and the sidebar and the preview where the sheet is "islands"<br>`all` the sheet under the files as well |
| `glassKind` | What kind of glass that is. | `clear` hardly blurred, with thick edges that bend what is behind them<br>**`soft`** frosted a little<br>`thick` thick and milky, with only the colors behind it to be seen<br>`acrylic` flat and very blurred, as the menus of Windows 11 |
| `glassTint` | How much of the part's own color is in the glass. 0 is none, 30 is what Glint has. | 0 to 100, **30** |
| `marks` | What marks what is selected, and the tab and the place you are in. | **`fill`** one even fill<br>`solid` the whole color, with what is written on it in one that reads there<br>`outline` an outline<br>`line` a line at the edge, and one at the foot of the field that you type in |
| `rows` | What the rows of files look like. | **`plain`** plain rows<br>`ruled` a line under each row<br>`cards` each row a card |
| `tiles` | What the tiles of the grid look like. | **`plain`** pictures with their names under them<br>`card` each on a card<br>`polaroid` each a print with a white edge<br>`shelf` in rows on shelves |
| `motion` | How things come, go and turn. | `quick` in half the time<br>**`usual`** as Glint has it<br>`slow` with more time<br>`springy` a little past where they go, and back |
| `icons` | How folders, files and places are drawn. | **`glint`** as Glint draws them<br>`flat` plain shapes<br>`line` outlines<br>`glass` bright glass<br>`block` thick lines and hard shadows<br>`pixel` large pixels<br>`sketch` drawn by hand<br>`neon` glowing tubes |
| `tones` | What colors the pictures of files and places have. | **`kinds`** each kind of file its own color<br>`pastel` each kind its own, light and soft<br>`muted` each kind its own, nearly gray<br>`two` folders in their color, all else in the highlight color<br>`one` all in the color of folders<br>`ink` all in the text color |
| `names` | What color the names of files are written in. | **`plain`** the text color<br>`folders` folders in the color of folders<br>`kinds` each in the color of its kind |
| `strokes` | How the small signs on buttons and in menus are drawn. | `thin` thin lines<br>**`regular`** as Glint has them<br>`thick` thick lines<br>`sharp` corners instead of round ends<br>`windows` the signs of Windows itself, in thin lines |
| `sheet` | What the files lie on. | **`joined`** a sheet that goes to the edges of the window<br>`card` a card, with the window round it<br>`islands` the files, the sidebar and the preview each on a card<br>`open` nothing: the files are on the window itself |
| `buttons` | The buttons that minimize, maximize and close the window. | **`windows`** as Windows has them<br>`dots` three dots |
| `head` | How large the head over the files is: the folder's picture and its name. | `hidden` no head<br>`small` one line<br>**`regular`** as Glint has it<br>`large` larger<br>`huge` a title page<br>`poster` a poster: the name as large as there is room for |
| `headAlign` | Where the folder's name is in the head. | **`start`** where the rows under it begin<br>`center` in the middle, as a title page has it |
| `headCase` | How the folder's name is written in the head. | **`plain`** as it is<br>`upper` IN CAPITALS<br>`lower` in small letters |
| `headWeight` | How heavy the folder's name is in the head. | `thin` thin<br>`regular` as text is<br>**`semibold`** as Glint has it<br>`heavy` as heavy as the font gets |
| `headCover` | What is behind the head. | **`none`** nothing<br>`wash` the color of the place, gone before the files begin<br>`block` a block of the color called head, or of the highlight color, from one side of the files to the other<br>`card` a card of that color that lies on the files<br>`scene` the drawing called "head", or else the scene, here and not behind the window (a wash of color where there is neither) |
| `headPicture` | Whether the folder's picture is beside its name. | **`true`** or `false` |
| `headChips` | Whether the head counts each kind of file. | **`true`** or `false` |
| `headBand` | Whether there is a band under the head with the share of each kind of file. | **`true`** or `false` |
| `tabs` | Where the open tabs are. | **`sidebar`** a list at the top of the sidebar<br>`top` a row over the files<br>`folder` a row over the files, the open one a part of the sheet, as the tabs of paper folders are<br>`title` a row in the title bar, as in Windows 11, over a row with the address: a toolbar at the top is in that too, unless it floats |
| `tabMarks` | What marks the open tab. Without it, the same as marks. | `fill` one even fill<br>`solid` the whole color, with what is written on it in one that reads there<br>`outline` an outline<br>`line` a line at the edge |
| `sidebar` | The side of the window the sidebar is on. In a language read from the right, the other way round. | **`start`** on the left<br>`end` on the right |
| `bar` | The edge of the files the toolbar is at. | `top` over the files<br>**`bottom`** under the files |
| `barAlign` | Where the toolbar is along that edge. In a language read from the right, the other way round. | `start` on the left<br>**`center`** in the middle<br>`end` on the right |
| `barWords` | What the toolbar's buttons say. | **`auto`** words while there is room<br>`icons` signs alone |
| `barShape` | What the toolbar looks like. | **`floating`** an island that floats<br>`flat` a part of the window: no fill, no outline, no shadow<br>`strip` a strip from one side of the files to the other |
| `barFill` | What the toolbar is filled with, where the colors have none called toolbar. | **`panel`** the color of menus<br>`ink` the text color, with its words in the color of the file list<br>`accent` the highlight color |
| `barHides` | The parts the toolbar is without. They stay in the toolbar's menus, or have a key. | A list of any of these:<br>`new` New folder and the New menu<br>`paste` Paste<br>`tools` the Tools menu<br>`views` list, grid and columns<br>`disk` Disk usage and Folder sizes<br>`palette` the command palette<br>`switches` hidden items, the preview, two panes and the others |
| `address` | What the address field looks like. | **`box`** a box<br>`pill` a pill<br>`line` words over a line<br>`plain` words on the window |
| `emblem` | What is in the place of Glint's own mark in the title bar. | [A sign, an emoji, words or a drawing](#signs-emoji-words-and-drawings) |
| `folderSign` | What is on every folder that has no sign of its own, wherever folders are drawn large. | [A sign, an emoji, words or a drawing](#signs-emoji-words-and-drawings) |
| `mirrors` | What looks the other way in a language that is read from the right, where the window itself is mirrored. What has a place is on the other side there in any case. | **`scenes`** the scene, and what is behind the head<br>`all` those, and the stickers<br>`none` nothing: for drawings with words in them |
| `stickers` | What is stuck on the window, from the back to the front: 24 at the most. | A list of [stickers](#a-sticker) |
| `drawings` | Drawings of the theme's own, each the text of an SVG under its name: 64 at the most, each up to 64 KB. | [Names, each with a drawing](#drawings-of-your-own) |

## Colors, in `"light"` and in `"dark"`

Two or three are enough: Glint works out the others from them. Where text could not be read on its ground, Glint changes one of
the two until it can.

A color is written `"#1b1030"`. One that goes to another is written `"#1b1030 to #ff4d8d"`: from the first at the top to the
second at the foot. `"#1b1030 to #ff4d8d at 90"` goes to the right. The number is the way it goes, round the clock: 0 is up,
90 to the right, 180 down and 270 to the left.

| Option | What it is | Values |
| --- | --- | --- |
| `window` | The window itself: the title bar and the sidebar. It can be dark round light files, or the other way round. | A color, or one that goes to another |
| `title` | The title bar, where it isn't to be as the window is. | A color, or one that goes to another |
| `sidebar` | The sidebar, where it isn't to be as the window is. | A color, or one that goes to another |
| `sheet` | What the files lie on. | A color |
| `head` | What is behind the head over the files. Without it, nothing, or what headCover says. Where a drawing is behind the head, the folder's own tab has this color. | A color, or one that goes to another |
| `toolbar` | The toolbar, where it isn't to be as menus are. | A color, or one that goes to another |
| `preview` | The preview pane, where it isn't to be as the file list is. | A color, or one that goes to another |
| `panel` | What floats: menus, dialogs and the toolbar. | A color |
| `card` | What rows, tiles and prints lie on where they are cards, and the boards of shelves. Without it, the same as menus. | A color |
| `text` | Names, and everything else that is read. | A color |
| `quiet` | Text that stands back: dates, sizes and hints. | A color |
| `accent` | What is selected or on, and what else is to be noticed. | A color, or one that goes to another |
| `selection` | What marks what is selected, where the highlight color isn't to. | A color, or one that goes to another |
| `line` | The lines between the parts of the window. | A color |
| `driveBar` | The bars that show how full each drive is. One that is nearly full stays red. Without it, gray in the sidebar and the highlight color in This PC. | A color |
| `folder` | The pictures of folders that have no color of their own. | A color |
| `red` | Pictures, and what is wrong. | A color |
| `orange` | Music and archives. | A color |
| `yellow` | Shortcuts and keys. | A color |
| `green` | Spreadsheets, downloads, and what went well. | A color |
| `teal` | Programs' own files. | A color |
| `blue` | Documents. | A color |
| `purple` | Videos and code. | A color |
| `pink` | The gallery. | A color |
| `glow` | The light behind the window, where glowFrom is "own". Without it, the highlight color. | A color, or one that goes to another |
| `patternColor` | What the pattern is drawn in. Without it, the text color. | A color |
| `weatherColor` | What the weather is drawn in, and two lighter ones beside it. Without it, colors from the theme. | A color |
| `scene` | The scene in this mode alone: a meadow by day can be a town by night. | The same as `scene` in `"style"` |
| `pattern` | The pattern in this mode alone. | The same as `pattern` in `"style"` |
| `weather` | The weather in this mode alone. | The same as `weather` in `"style"` |

## Signs, emoji, words and drawings

What a sticker shows is written in one of these ways, and so are `emblem` and `folderSign`:

| Write | To have |
| --- | --- |
| `"cat"` | A sign by its name: [lucide.dev](https://lucide.dev/icons) shows them, and Glint has 1823 of them |
| An emoji, as it is | That emoji |
| `"words:Stay curious"` | These words, up to 40 characters |
| `"own:moon"` | The drawing called `moon` in `"drawings"` |
| `"art:hot-air-balloon"` | One of the drawings that come with Glint: `astronaut`, `bonsai`, `bookshelf`, `cactus`, `cassette`, `cat-peeking`, `cat-sitting`, `cat-sleeping`, `computer`, `crane-origami`, `dog-waiting`, `fern`, `fox`, `ghost`, `hot-air-balloon`, `koi`, `lantern`, `lighthouse`, `monstera`, `moon`, `mushroom`, `octopus`, `owl`, `paper-plane`, `poppies`, `record-player`, `ringed-planet`, `robot`, `rocket`, `sailboat`, `snail`, `teacup`, `turtle`, `typewriter`, `whale`, `wheat` |

## A sticker

`"stickers": [{ "draw": "cat", "at": "bottom-end", "size": 160, "color": "second" }]` is a cat in the lower right corner. Only
`draw` is needed. With `"on": "head"` it keeps to the corners of the head instead. A head that is `small` has no room for one.

| Option | What it is | Values |
| --- | --- | --- |
| `draw` | What the sticker shows. | [A sign, an emoji, words or a drawing](#signs-emoji-words-and-drawings) |
| `at` | The place it keeps to when the window gets another size. | `top-start` the upper left corner<br>`top` the middle of the top<br>`top-end` the upper right corner<br>`start` the middle of the left side<br>`middle` the middle<br>`end` the middle of the right side<br>`bottom-start` the lower left corner<br>`bottom` the middle of the foot<br>**`bottom-end`** the lower right corner |
| `x` | How many pixels it is from there: into the window from a side, to the right from the middle. Less than 0 is over the edge. | -4000 to 4000, **24** |
| `y` | How many pixels it is from there: into the window from the top or the foot, down from the middle. | -4000 to 4000, **24** |
| `size` | How many pixels it is high. | 12 to 1000, **120** |
| `on` | How far to the front it is. | `window` behind everything<br>**`files`** on the sheet, under the files; at its top it ends where they do, also with a preview beside them<br>`head` on the head over the files, behind its words<br>`breakout` on the head too, and out over its top where it is higher than that: over the tabs and the title bar, and over the words there<br>`sidebar` on the sidebar, behind its words, also where that is a card<br>`top` over everything; the pointer goes through it |
| `turn` | How many degrees it is turned round the clock. Emoji and words are not turned. | -360 to 360, **0** |
| `flip` | Whether it looks the other way than it was drawn. Emoji and words do not. | `true` or **`false`** |
| `color` | What a sign or words are drawn in, and what a drawing calls "@color": a color of the window by what it is for, or one of its own. | A name from [the colors by what they are for](#colors-by-what-they-are-for), **`accent`**, or a color |
| `strength` | How plain it is. 0 is nothing, 100 is all of it. | 0 to 100, **100** |
| `moves` | How it moves: slowly, from the place it has, and only while the window is in front. | **`still`** it stays where it is<br>`floats` up and down, as a balloon<br>`drifts` to one side and back, farther than it floats: a leaf on water<br>`glows` it turns pale and comes back, as embers do<br>`passes` across all of what it is on, to the right or, with "flip", to the left, and in again at the other side: a cloud, a train |
| `mirrors` | Whether it can look the other way where "mirrors" is "all" and the window is read from the right. false is for what has letters in it. | **`true`** or `false` |
| `room` | How many pixels wide what it is on has to be for it to be there: the window, the files, the head, the sidebar. It is there everywhere without it. | 0 to 4000, **0** |
| `keepsClear` | At the top or the foot of the sidebar: the rows begin under it, or end over it, and none of them lies on it. Where it would take more than a third of a low sidebar, it is not there. | `true` or **`false`** |

## Colors by what they are for

A sticker can have one of these colors by its name, and so can the shapes in a drawing. Whoever changes the colors of the theme
changes them too.

| Name | The color of |
| --- | --- |
| `accent` | the highlight color |
| `second` | the color the highlight or the light goes to, or else the folders' |
| `text` | the text |
| `quiet` | the second text |
| `folder` | folders |
| `window` | the window |
| `sheet` | the file list |
| `panel` | menus |
| `red` | the theme's red |
| `orange` | the theme's orange |
| `yellow` | the theme's yellow |
| `green` | the theme's green |
| `teal` | the theme's teal |
| `blue` | the theme's blue |
| `purple` | the theme's purple |
| `pink` | the theme's pink |

## Drawings of your own

The easiest way to one is the Theme Studio, a plugin for Glint. **Stickers** has a pad to draw on, and **Background** draws scenes
and patterns in the colors of your theme. Or press **Choose a file** there: it takes the shapes out of any SVG file, and under
**Colors of the drawing** you give its colors to the theme, so that they change with it.

By hand, a drawing is the text of an SVG file, up to 64 KB, under a name in small letters. Write it with `'` in place of
`"`, or with `\"`:

```json
"drawings": {
  "moon": "<svg viewBox='0 0 24 24'><path d='M20 14A8 8 0 0 1 10 4a8 8 0 1 0 10 10z' fill='@accent'/></svg>"
}
```

- `viewBox` says how large it is. It has to be there, or else `width` and `height`.
- It is made of `path`, `rect`, `circle`, `ellipse`, `line`, `polyline` and `polygon`. There can be groups, gradients, clips and
  masks, and `use` shows a part of it again. There is no text, no picture, no style sheet and no link in it: turn text into
  outlines first.
- A color in it is `#rrggbb`, or a name from the table above with `@` before it, as `@accent`. `@accent-40` is 40 of 100 parts of
  it on the window's color.
- `@color`, `@light` and `@dark` are the color of what is drawn, and a lighter and a darker one: of the folder, of the kind of
  file, or of the sticker.
- A `rect` with `id='mark'` isn't drawn. It is the place for a sign: the one on the folder, that of the kind of file, or that of
  the place in the sidebar. The sign has the color of the `rect`, or else that of text.
- Edges are drawn smooth. For pixel art, write `shape-rendering='crispEdges'` at `<svg>`: then squares are sharp, and there is no
  seam where two of them meet.

These names have a use of their own. Any other name is for stickers and signs, as `"own:moon"`. Every drawing can be there
for one mode alone, with `-dark` or `-light` at the end of its name: `folder-dark`, `file-image-light`, `moon-dark`. It comes
before the one for both then, and is called without that ending where a sticker shows it: `"own:moon"`.

| Name | What it draws | For some alone |
| --- | --- | --- |
| `scene` | The scene behind the window, where scene is "own" | `scene-dark`, `scene-light` |
| `head` | What is behind the head, where headCover is "scene": about 20 times as wide as it is high | `head-dark`, `head-light` |
| `pattern` | The tile of the pattern, where pattern is "own" | `pattern-dark`, `pattern-light` |
| `folder` | Folders | `folder-home`, `folder-desktop`, `folder-documents`, `folder-downloads`, `folder-pictures`, `folder-music`, `folder-videos` |
| `file` | Files | `file-image`, `file-video`, `file-audio`, `file-text`, `file-sheet`, `file-slides`, `file-book`, `file-archive`, `file-code`, `file-data`, `file-script`, `file-settings`, `file-font`, `file-database`, `file-disc`, `file-key`, `file-link`, `file-app` |
| `place` | The signs of places, in the sidebar and on tabs | `place-home`, `place-pc`, `place-desktop`, `place-documents`, `place-downloads`, `place-pictures`, `place-music`, `place-videos`, `place-recent`, `place-gallery`, `place-search`, `place-workspaces`, `place-drive`, `place-usb`, `place-network`, `place-disc`, `place-cloud`, `place-linux`, `place-bin`, `place-plugins`, `place-themes`, `place-settings` |

`head` is drawn as high as the head, and ends where that ends. In a usual window there is room for its right half, and for less of
it in a higher head, so put what matters at the right. Under the folder's name it is faint, so that the name can be read. The scene
stays behind the window. In a language that is read from the right, both look the other way: if there are words in yours, write
`"mirrors": "none"`, and they can be read there too.

<!-- /options -->
