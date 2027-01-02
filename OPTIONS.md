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
| `numberFont` | The font of sizes, dates and counts. Without it, the same as everything else. | Up to 64 characters |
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
| `marks` | What marks what is selected, and the tab and the place you are in. | **`fill`** one even fill<br>`solid` the whole color, with what is written on it in one that reads there<br>`outline` an outline<br>`line` a line at the edge, and one at the foot of the field that you type in<br>`brackets` ticks at its corners, as in the viewfinder of a camera<br>`glow` a soft light under it<br>`frame` the frame called "frame-selected" in "drawings" |
| `rows` | What the rows of files look like. | **`plain`** plain rows<br>`ruled` a line under each row<br>`cards` each row a card |
| `tiles` | What the tiles of the grid look like. | **`plain`** pictures with their names under them<br>`card` each on a card<br>`polaroid` each a print with a white edge<br>`shelf` in rows on shelves |
| `motion` | How things come, go and turn. | `quick` in half the time<br>**`usual`** as Glint has it<br>`slow` with more time<br>`springy` a little past where they go, and back |
| `icons` | How folders, files and places are drawn. | **`glint`** as Glint draws them<br>`flat` plain shapes<br>`line` outlines<br>`glass` bright glass<br>`block` thick lines and hard shadows<br>`pixel` large pixels<br>`sketch` drawn by hand<br>`neon` glowing tubes |
| `tones` | What colors the pictures of files and places have. | **`kinds`** each kind of file its own color<br>`pastel` each kind its own, light and soft<br>`muted` each kind its own, nearly gray<br>`two` folders in their color, all else in the highlight color<br>`one` all in the color of folders<br>`ink` all in the text color |
| `names` | What color the names of files are written in. | **`plain`** the text color<br>`folders` folders in the color of folders<br>`kinds` each in the color of its kind |
| `strokes` | How the small signs on buttons and in menus are drawn. | `thin` thin lines<br>**`regular`** as Glint has them<br>`thick` thick lines<br>`sharp` corners instead of round ends<br>`windows` the signs of Windows itself, in thin lines |
| `sheet` | What the files lie on. | **`joined`** a sheet that goes to the edges of the window<br>`card` a card, with the window round it<br>`islands` the files, the sidebar and the preview each on a card<br>`open` nothing: the files are on the window itself |
| `buttons` | The buttons that minimize, maximize and close the window. | **`windows`** as Windows has them<br>`dots` three dots<br>`geometric` a line, a square and a diamond<br>`own` the drawings called "btn-min", "btn-max" and "btn-close" in "drawings", and those of Windows for one that isn't there |
| `head` | How large the head over the files is: the folder's picture and its name. | `hidden` no head<br>`small` one line<br>**`regular`** as Glint has it<br>`large` larger<br>`huge` a title page<br>`poster` a poster: the name as large as there is room for |
| `headAlign` | Where the folder's name is in the head. | **`start`** where the rows under it begin<br>`center` in the middle, as a title page has it |
| `headCase` | How the folder's name is written in the head. | **`plain`** as it is<br>`upper` IN CAPITALS<br>`lower` in small letters |
| `headWeight` | How heavy the folder's name is in the head. | `thin` thin<br>`regular` as text is<br>**`semibold`** as Glint has it<br>`heavy` as heavy as the font gets |
| `headCover` | What is behind the head. | **`none`** nothing<br>`wash` the color of the place, gone before the files begin<br>`block` a block of the color called head, or of the highlight color, from one side of the files to the other<br>`card` a card of that color that lies on the files<br>`scene` the drawing called "head", or else the scene, here and not behind the window (a wash of color where there is neither) |
| `headPicture` | Whether the folder's picture is beside its name. | **`true`** or `false` |
| `headChips` | Whether the head counts each kind of file. | **`true`** or `false` |
| `headBand` | Whether there is a band under the head with the share of each kind of file. | **`true`** or `false` |
| `tabs` | Where the open tabs are. | **`sidebar`** a list at the top of the sidebar<br>`top` a row over the files<br>`folder` a row over the files, the open one a part of the sheet, as the tabs of paper folders are<br>`title` a row in the title bar, as in Windows 11, over a row with the address: a toolbar at the top is in that too, unless it floats |
| `tabMarks` | What marks the open tab. Without it, the same as marks. | `fill` one even fill<br>`solid` the whole color, with what is written on it in one that reads there<br>`outline` an outline<br>`line` a line at the edge<br>`brackets` ticks at its corners, as in the viewfinder of a camera<br>`glow` a soft light under it<br>`frame` the frame called "frame-selected" in "drawings" |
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
| `stickers` | What is stuck on the window, from the back to the front: 64 at the most. | A list of [stickers](#a-sticker) |
| `drawings` | Drawings of the theme's own, each the text of an SVG under its name: 192 at the most, each up to 64 KB. | [Names, each with a drawing](#drawings-of-your-own) |
| `cornerShape` | What corners are, beside how large `corners` has them. What is a circle or a pill stays one. | **`round`** round<br>`squircle` round, and flatter toward the sides<br>`chamfer` cut off straight<br>`notch` scooped out, as an old ticket is<br>`step` in two steps, as in large pixels |
| `cornerShapeRows` | What the corners of what is selected, in the list and in the grid are. Without it, the same as cornerShape. | The same as `cornerShape` |
| `cornerShapeTabs` | What the corners of tabs are. Without it, the same as cornerShape. | The same as `cornerShape` |
| `cornerShapeControls` | What the corners of buttons and fields are. Without it, the same as cornerShape. | The same as `cornerShape` |
| `cornerShapePanels` | What the corners of menus, dialogs and cards are. Without it, the same as cornerShape. | The same as `cornerShape` |
| `cornerShapeSheet` | What the corners of the sheet under the files are. Without it, the same as cornerShape. | The same as `cornerShape` |
| `cornerShapeBar` | What the corners of the toolbar are. Without it, the same as cornerShape. | The same as `cornerShape` |
| `lineStyle` | What the lines round the sheet, the toolbar, menus and dialogs are drawn as. | **`solid`** one line<br>`double` two lines, where "lineWidth" is "bold": narrower ones are one line on most screens<br>`dashed` dashes<br>`dotted` dots<br>`bevelRaised` light above and dark below, so that it stands out<br>`bevelSunken` dark above and light below, so that it is pressed in<br>`ridge` a ridge that goes round<br>`glow` a line that glows in the highlight color |
| `lineWidth` | How wide those lines are. | **`hairline`** one pixel<br>`medium` one and a half pixels<br>`thick` two pixels<br>`bold` three pixels |
| `cardGap` | How much room there is round the sheet where that is a card, and between islands. | `compact` half of what Glint has<br>**`regular`** as Glint has it<br>`wide` more<br>`airy` much more |
| `railStyle` | What the sidebar is, where the sheet isn't "islands". | **`flush`** a part of the window<br>`floating` a card that floats<br>`ruled` a part of the window, with a line beside it and one under each of its headings |
| `treeGuides` | Whether lines in the sidebar show which folder is in which. | **`none`** no lines<br>`hairline` fine lines<br>`dotted` dots<br>`curved` lines that bend into each folder |
| `tabShape` | What tabs look like. Those of another shape than "plain" are no part of the sheet. | **`plain`** as Glint has them<br>`pills` pills<br>`angled` slanted at their sides<br>`ribbons` ribbons with a cut end<br>`editorial` numbers and words with a line under the open one, as in print |
| `meterStyle` | What the bars look like that show how full a drive is. | **`smooth`** one bar<br>`segmented` blocks<br>`striped` slanted stripes<br>`thin` a thin line |
| `crumbStyle` | What is between the folders of the address. | **`chevrons`** arrows<br>`slashes` slashes<br>`pills` nothing: each folder is a pill<br>`ribbons` nothing: each folder is a tag that points to the next |
| `headTracking` | How far apart the letters of the folder's name are in the head. Writing whose letters are joined, such as Arabic, stays as it is. | `tight` nearer to each other<br>**`normal`** as the font has them<br>`wide` farther apart<br>`editorial` much farther apart, as in the title of a film |
| `headEffect` | What is done to the folder's name in the head. | **`none`** nothing<br>`gradient` it goes from the highlight color to the second one<br>`shadow` a shadow<br>`glow` a light round it<br>`outline` only its outline |
| `material` | What everything is made of that `glass` has: its blur, its edge and its surface. What it doesn't say is as `glassKind` has it. | [What glass is made of](#glass) |
| `materials` | What the glass of some parts is made of, where that is something else. | [The parts of the window](#glass) |
| `backdropFx` | A picture behind the window that Glint works out and that moves: one of these by its name, or [more about it](#a-picture-that-moves) in { and }. | `aurora` northern lights<br>`fluidMesh` colors that flow into each other<br>`caustics` the light on the ground of a pool<br>`nebula` clouds among the stars<br>`synthGrid` a grid that goes to the horizon<br>`isolines` the lines of a map of hills<br>`silkWaves` folds of silk<br>or [more about it](#a-picture-that-moves) |
| `postFx` | What is done to the picture of the whole window: an old screen, print, few colors, light, grain, darker corners. | [What is done to it](#over-the-whole-picture) |
| `emitters` | What falls, rises or drifts over the window: 8 kinds at the most. | [Kinds of specks](#specks) |
| `cycle` | What the theme is at other [times of day](#times-of-day): two to 6 of them. | [Times of day](#times-of-day) |
| `moods` | What the theme is in [some kinds of places](#kinds-of-places), such as Music. | [Kinds of places](#kinds-of-places) |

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
| `syntax` | What code is written in, in the preview and in the editor. What it has none for is the nearest of the colors above, from `red` to `pink`, and all of it is made as strong as it takes to read it. | [The colors of code](#colors-of-code) |
| `treemap` | What the map of a disk tells kinds of files apart by. Without it, each kind has its own. | `kinds` each kind of file its own color<br>`harmonic` colors evenly round the wheel from the highlight color<br>`monochrome` shades of the highlight color, the strongest for what takes up the most<br>`neon` as strong as a screen has them<br>`pastel` light and soft<br>`thermal` from red for what takes up the most to blue for what takes up the least |

A mode can also say some of what stands in `"style"` for itself, and then that counts there: `"dark": { "glass": "all" }`. These
are `sceneStrength`, `patternStrength`, `weatherStrength`, `glowFrom`, `glowShape`, `glowStrength`, `seeThrough`, `desktop`, `film`, `postFx`, `backdropFx`, `glass`, `glassKind`, `glassTint`, `material`, `lines`, `lineStyle`, `lineWidth`, `depth`, `corners`, `cornerShape`, `marks`, `tabMarks`, `rows`, `tiles`, `icons`, `tones`, `names`, `strokes`, `headCover`, `headWeight`, `emblem`, `folderSign`. Where the parts of the window are is the same in both.

### Blends

Glint 1.3 and later also draw colors that go through others, or another way than along a line:

| Write | To have |
| --- | --- |
| `"oklch(#1b1030, #7a2060 45%, #ff4d8d) at 135"` | Colors along a line, up to eight. One that says how far along it is comes there, and the others are evenly between. The angle is as above. |
| `"radial(#ff4d8d, #1b1030 at 50% 0%)"` | Colors out of a point: half of the way across, and at the top. With `ellipse` after that they go as far to the sides as they go down. |
| `"conic(#1b1030, #ff4d8d, #1b1030 at 50% 50% from 90)"` | Colors round a point, as the hand of a clock goes, from the right on. |
| `"mesh(2x2: #1b1030, #7a2060 +10 -5, #102040, #ff4d8d)"` | Colors at the points of a grid, row by row, that run into each other: `2x2`, `2x3`, `3x2` or `3x3`. The two numbers move a point so many percent across and down. |

What the first is called says how the colors between are mixed: `srgb` as screens do, `oklab` as the eye does, without a dull
middle, and `oklch` through the hues. The others can end in ` in oklab` or ` in oklch`, and a mesh begins with `mesh(2x2 srgb: `.

Such a blend has a name of its own beside the color it is for: `windowFill`, `titleFill`, `sidebarFill`, `sheetFill`, `headFill`, `toolbarFill`, `previewFill`, `panelFill`, `cardFill`, `accentFill`, `selectionFill`, `lineFill`, `glowFill`. A Glint
from before 1.3 reads the color without `Fill`, so write both, as Glint does:

```json
"dark": {
  "window": "#1b1030 to #6b2045 at 135",
  "windowFill": "oklch(#1b1030, #4a1c5c 45%, #6b2045) at 135",
  "sheet": "#20142e",
  "sheetFill": "#1b1030 to #251838"
}
```

`sheet`, `panel`, `card`, `line` are one color there, so they have theirs beside them too where they only go to another one.
Of a blend of `panel`, `card` or `line` Glint draws the one color half way through it: what has those is small, and there is much of it.

### Colors of code

`"syntax": { "keyword": "#ff4d8d", "string": "#a3e09f" }`, in `"light"` and in `"dark"`:

| Option | What it is | Values |
| --- | --- | --- |
| `keyword` | The words of a language: `fn`, `if`, `return`. | A color |
| `string` | Texts between quotes. | A color |
| `number` | Numbers. | A color |
| `function` | The names of functions. | A color |
| `typeName` | The names of types. | A color |
| `comment` | Comments. They can be quieter than the rest. | A color |
| `operator` | Signs between values: `+`, `=>`, `::`. | A color |
| `tag` | The tags of a markup, such as those of a web page. | A color |
| `attr` | What a tag is given, and the keys of an object. | A color |
| `macroName` | The names of macros. | A color |
| `diffAdd` | Lines that one of two texts has more. | A color |
| `diffMod` | Lines that are in both and differ. | A color |
| `diffDel` | Lines that one of two texts has no more. | A color |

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
| `size` | How many pixels it is high. | 8 to 2400, **120** |
| `on` | How far to the front it is. | `window` behind everything<br>**`files`** on the sheet, under the files; at its top it ends where they do, also with a preview beside them<br>`head` on the head over the files, behind its words<br>`breakout` on the head too, and out over its top where it is higher than that: over the tabs and the title bar, and over the words there<br>`sidebar` on the sidebar, behind its words, also where that is a card<br>`top` over everything; the pointer goes through it |
| `turn` | How many degrees it is turned round the clock. Emoji and words are not turned. | -360 to 360, **0** |
| `flip` | Whether it looks the other way than it was drawn. Emoji and words do not. | `true` or **`false`** |
| `color` | What a sign or words are drawn in, and what a drawing calls "@color": a color of the window by what it is for, or one of its own. | A name from [the colors by what they are for](#colors-by-what-they-are-for), **`accent`**, or a color |
| `strength` | How plain it is. 0 is nothing, 100 is all of it. | 0 to 100, **100** |
| `moves` | How it moves: slowly, from the place it has, and only while the window is in front. | **`still`** it stays where it is<br>`floats` up and down, as a balloon<br>`drifts` to one side and back, farther than it floats: a leaf on water<br>`glows` it turns pale and comes back, as embers do<br>`passes` across all of what it is on, to the right or, with "flip", to the left, and in again at the other side: a cloud, a train<br>`swings` to one side and back round the point that "pivot" says: a lantern<br>`breathes` it grows a little and comes back, as something asleep<br>`orbits` round and round, as a moon<br>`bobs` up and down while it tilts, as a boat |
| `mirrors` | Whether it can look the other way where "mirrors" is "all" and the window is read from the right. false is for what has letters in it. | **`true`** or `false` |
| `room` | How many pixels wide what it is on has to be for it to be there: the window, the files, the head, the sidebar. It is there everywhere without it. | 0 to 4000, **0** |
| `keepsClear` | At the top or the foot of the sidebar: the rows begin under it, or end over it, and none of them lies on it. Where it would take more than a third of a low sidebar, it is not there. | `true` or **`false`** |
| `frames` | What it shows after `draw`, one after another: 8 at the most. It needs `fps`. | A list of texts, each as `draw` has it |
| `fps` | How many of those it shows in a second. | 0 to 24, **0** |
| `pingPong` | Whether it goes back through them from the last, and not on from the first again. | `true` or **`false`** |
| `pivot` | The point of it that stays where it is while it swings. | `top-start` the upper left corner<br>**`top`** the middle of the top<br>`top-end` the upper right corner<br>`start` the middle of the left side<br>`middle` the middle<br>`end` the middle of the right side<br>`bottom-start` the lower left corner<br>`bottom` the middle of the foot<br>`bottom-end` the lower right corner |
| `speed` | How fast it moves. 50 is as it comes. | 0 to 100, **50** |
| `reach` | How far it moves. 50 is as it comes. | 0 to 100, **50** |
| `parallax` | How far it goes along with the files as they are scrolled, and with the pointer. | [How far](#a-sticker-that-goes-along) |
| `mode` | The mode it is there in. | **`both`** in both<br>`dark` in the dark alone<br>`light` in the light alone |

### A sticker that goes along

`"parallax": { "scrollY": 30, "pointerX": 60 }` has a sticker go a third of the way with the files as they are scrolled, and nod
to the pointer. Whoever wants no motion on the PC sees none of it.

| Option | What it is | Values |
| --- | --- | --- |
| `scrollX` | How much of their way it goes with the files, across, of 100. Less than 0 is the other way. | -100 to 100, **0** |
| `scrollY` | How much of their way it goes with the files, down, of 100. Less than 0 is the other way. | -100 to 100, **0** |
| `pointerX` | How far it goes with the pointer, across, of 100. Less than 0 is the other way. | -100 to 100, **0** |
| `pointerY` | How far it goes with the pointer, down, of 100. Less than 0 is the other way. | -100 to 100, **0** |

## Specks

`"emitters": [{ "draw": "own:petal", "amount": 30, "size": [10, 22], "velocity": [20, 45], "tumble": true }]` lets petals fall. Only
`draw` is needed. There can be 8 kinds of them.

| Option | What it is | Values |
| --- | --- | --- |
| `draw` | What each of them is: `disk`, `ring`, `streak`, `spark`, or [a sign, an emoji, words or a drawing](#signs-emoji-words-and-drawings). Of words, each speck is one of the letters. | `disk` a dot<br>`ring` a ring<br>`streak` a short line along its way<br>`spark` a star of four rays<br>or anything that a sticker can show |
| `on` | How far to the front they are. | **`window`** behind everything<br>`files` on the sheet, under the files; at its top it ends where they do, also with a preview beside them<br>`head` on the head over the files, behind its words<br>`breakout` on the head too, and out over its top where it is higher than that: over the tabs and the title bar, and over the words there<br>`sidebar` on the sidebar, behind its words, also where that is a card<br>`top` over everything; the pointer goes through it |
| `from` | Where they come from. | **`top`** the top<br>`bottom` the foot<br>`start` the left side<br>`end` the right side<br>`anywhere` anywhere<br>`header` the foot of the head over the files<br>`corners` the four corners |
| `amount` | How many there are. 100 is 300 of them; all kinds together have 900 at the most. | 0 to 100, **50** |
| `size` | How many pixels the smallest and the largest is high. | Two numbers, **`[2, 6]`**: the smallest, 1 to 400, and the largest, 1 to 400 |
| `planes` | How many distances from the eye they are at. Those farther away are smaller, slower and paler. | 1 to 4, **2** |
| `velocity` | How many pixels they go in a second, across and down. | Two numbers, **`[0, 40]`**: across, -2000 to 2000, and down, -2000 to 2000 |
| `spread` | How much each of them differs from the rest in where it goes and how fast. | 0 to 100, **30** |
| `sway` | How many pixels they sway to either side, and how quickly, from 0 to 100. | Two numbers, **`[0, 50]`**: how far, 0 to 400, and how quickly, 0 to 100 |
| `tumble` | Whether each turns over as it goes, as a leaf does. | `true` or **`false`** |
| `spin` | How many degrees they turn in a second, round the clock. | -720 to 720, **0** |
| `life` | How each of them comes and goes on its way. | **`endless`** it is there all the way<br>`fadeOut` it is paler the farther it has come<br>`twinkle` it is there and gone again, quickly, as a star<br>`pulse` it comes and goes slowly, as a firefly<br>`emberRise` it is bright at first, then smaller and paler, as a spark of a fire |
| `halo` | Whether each has a soft light round it. | `true` or **`false`** |
| `colors` | What colors they have, 4 at the most, each a name from [the colors by what they are for](#colors-by-what-they-are-for) or a color. Without it, what suits the window. | A list, `["accent", "#ffffff"]` |
| `mode` | The mode they are there in. | **`both`** in both<br>`dark` in the dark alone<br>`light` in the light alone |

## A picture that moves

`"backdropFx": "aurora"` has northern lights behind the window. `"backdropFx": { "kind": "aurora", "strength": 70 }` says more
about them:

| Option | What it is | Values |
| --- | --- | --- |
| `kind` | Which picture it is: one of those, or `custom` for the one that `ops` works out. | `aurora` northern lights<br>`fluidMesh` colors that flow into each other<br>`caustics` the light on the ground of a pool<br>`nebula` clouds among the stars<br>`synthGrid` a grid that goes to the horizon<br>`isolines` the lines of a map of hills<br>`silkWaves` folds of silk<br>`custom` one of your own |
| `strength` | How plain it is. | 0 to 100, **50** |
| `speed` | How fast it moves. 0 is a still picture, 50 is as it comes. | 0 to 100, **50** |
| `scale` | How large what is in it is. 50 is as it comes. | 0 to 100, **50** |
| `ops` | The steps that work it out, where `kind` is `custom`: [32 at the most](#a-picture-of-your-own). | [Steps](#a-picture-of-your-own) |

### A picture of your own

The easiest way to one is the Theme Studio: **Living window** puts one together from blocks. By hand, `ops` are steps that Glint
goes through for each dot of the window, one after the other, 32 at the most. A step is a list: what it does, the register it
puts that in, `r0` to `r7`, and what it takes. What is in `r0` after the last step is the color of the dot.

```json
"backdropFx": {
  "kind": "custom",
  "ops": [
    ["mul", "r1", "p", 3],
    ["add", "r1", "r1", "time"],
    ["fbm", "r1", "r1", 2, 4],
    ["mix", "r0", "@window", "@accent", "r1"]
  ]
}
```

A value is a register, a color, a number, up to four numbers in [ and ], or one of these:

| Value | What it is |
| --- | --- |
| `uv` | Where the dot is: 0 at the left and the top, 1 at the right and the foot |
| `p` | The same from the middle: 0 there, -1 at the top and 1 at the foot, and as far to the sides, so that a circle is round |
| `time` | The seconds since it began. What takes it moves |
| `scroll` | How far the files are scrolled |
| `pointer` | Where the pointer is, as `uv` says it |
| `@window`, `@accent`, `@second`, `@glow`, `@folder` | Colors of the window |

There can be 32 different numbers and colors in the steps. These are the steps:

| Step | Takes | What it makes of that |
| --- | --- | --- |
| `set` | 1 | It puts it there as it is |
| `add` | 2 | The sum of two |
| `sub` | 2 | The first less the second |
| `mul` | 2 | The product of two |
| `div` | 2 | The first divided by the second |
| `pow` | 2 | The first, without its sign, to the power of the second |
| `abs` | 1 | It without its sign |
| `fract` | 1 | What is after its point |
| `min` | 2 | The lesser of two |
| `max` | 2 | The greater of two |
| `sin` | 1 | Its sine |
| `sinCos` | 1 | The sine and the cosine of its first number, and those of its second |
| `length` | 1 | How long it is |
| `dot` | 2 | The sum of the products of two, number by number |
| `rotate` | 2 | The point turned round the middle by the second, in radians |
| `polar` | 1 | How far the point is from the middle, and where round it, from 0 to 1 |
| `fold` | 2 | The point folded into one of so many slices, as in a kaleidoscope |
| `smoothstep` | 3 | From 0 where the third is at the first, smoothly to 1 where it is at the second |
| `mix` | 3 | From the first to the second, as far as the third says |
| `noise` | 2 | Soft noise at the point, as fine as the second says: 0 to 1 |
| `worley` | 2 | How far the point is from the nearest of some that are strewn about, as fine as the second says |
| `fbm` | 3 | Noise of several sizes at once, as fine as the second says, of one to five sizes |
| `warp` | 2 | The point moved by noise, as far as the second says |
| `circle` | 3 | How far the point is outside a circle round the second, as large as the third. Inside it is less than 0 |
| `box` | 3 | How far it is outside a box round the second, half as wide and high as the third |
| `ring` | 3 | How far it is from a ring round the second, with the third as its radius and half its width |
| `line` | 3 | How far it is from the line between the two points of the second, less the third |
| `palette` | 3 | A color for the first number: the second is where on the wheel it begins, and the third how often it goes round |
| `step` | 2 | 1 where the second is at least the first, and else 0 |
| `clamp` | 3 | The first kept between the second and the third |
| `pick` | 2 | One number of the first, the one that the second counts to from 0 |
| `vec` | 3 | The first numbers of the three as one value |

## Over the whole picture

`"postFx": { "crt": true, "vignette": { "strength": 30 } }` shows the window on an old screen with darker corners:

| Option | What it is | Values |
| --- | --- | --- |
| `crt` | The glass of an old screen. | `true`, or any of these in { and }:<br>`scanlines`: How plain the lines across it are. 0 to 100, **50**<br>`mask`: How plain the three colors of each of its dots are. 0 to 100, **30**<br>`curvature`: How dark its corners are, and how far they are bent back. 0 to 100, **0**<br>`bloom`: How much light there is round what is bright. 0 to 100, **20** |
| `print` | The window as something printed. | `true`, or any of these in { and }:<br>`kind`: What it is made of. **`halftone`** dots that are larger where it is darker<br>`risograph` two inks that don't quite lie on each other<br>`angle`: The way its rows of dots go, in degrees. 0 to 179, **45**<br>`frequency`: How fine its dots are. 0 to 100, **50**<br>`offset`: Whether one ink lies a pixel beside the other. `true` or **`false`** |
| `dither` | The window in a few colors, as early screens had it. | `true`, or any of these in { and }:<br>`kind`: How the colors are strewn that stand for the others. **`bayer4`** in a pattern of four by four<br>`bayer8` in one of eight by eight<br>`bluenoise` as evenly as sand<br>`levels`: How many shades there are of each of red, green and blue. 2 to 8, **2** |
| `bloom` | Light round what is bright. | `true`, or any of these in { and }:<br>`strength`: How much of it there is. 0 to 100, **40**<br>`threshold`: How bright something has to be to have it. 0 to 100, **70** |
| `grain` | The grain of film, in place of the one of `film`. | `true`, or any of these in { and }:<br>`strength`: How much of it there is. 0 to 100, **50**<br>`tint`: What color it has. Without it, what suits the window. A name from [the colors by what they are for](#colors-by-what-they-are-for) or a color |
| `vignette` | Darker corners, in place of those of `film`. | `true`, or any of these in { and }:<br>`strength`: How dark they are. 0 to 100, **50**<br>`tint`: What color they have. Without it, black. A name from [the colors by what they are for](#colors-by-what-they-are-for) or a color |

## Glass

`"glass"` says what is of glass and `"glassKind"` what kind. `"material": { "blur": 20, "finish": "linen" }` says more of it, and
`"materials": { "toolbar": { "finish": "brushedMetal" } }` the same of one part: `sheet`, `sidebar`, `toolbar`, `floating`, `cards`, `fields`, `head`.

| Option | What it is | Values |
| --- | --- | --- |
| `blur` | How blurred what is behind it is, in pixels. | 0 to 48 |
| `refraction` | How many pixels its edge bends what is behind it. Less than 0 is the other way. | -40 to 40 |
| `bevelDepth` | How many pixels wide the cut of its edge is. | 0 to 48 |
| `bevelProfile` | What its edge is cut as. | `quarterCircle` a quarter of a circle<br>`squircle` a curve that begins sooner and turns later<br>`chamferFlat` cut off straight, with a flat face<br>`doubleRidge` two ridges, one inside the other<br>`concaveLens` hollow, as a lens that makes things small |
| `dispersion` | How far its edge takes light apart into its colors, in hundredths. | 0 to 45 |
| `saturation` | How strong the colors behind it are. 100 is as they are. | 0 to 300 |
| `rimIntensity` | How bright the light on its rim is. 100 is Glint's own. | 0 to 200 |
| `rimWidth` | How wide that light is, in tenths of a pixel. | 5 to 60 |
| `causticShadow` | How much of the light it gathers falls into its shadow, of 100. | 0 to 100 |
| `finish` | What its surface is. | `smooth` clear, as glass is<br>`frostedCrystal` frosted, with a very fine grain<br>`brushedMetal` metal that is brushed one way<br>`paperFiber` the fibers of paper<br>`linen` the weave of cloth<br>`iridescent` colors that go with the angle, as oil on water |
| `lightMode` | Where the light on it comes from. | `fixed` always from the same side<br>`pointer` from the pointer, while the window is in front |

## Times of day

`"cycle": { "stops": [{ "hour": 6, "dark": { "window": "#2a1a2e" } }, { "hour": 20, "dark": { "window": "#0b1020" } }] }` has the
window go from one color to the other and back, by the clock of the PC.

| Option | What it is | Values |
| --- | --- | --- |
| `hour` | The time, in hours after midnight: 6.5 is half past six in the morning. | 0 to less than 24 |
| `light` | The colors the light has then. What isn't there is as the theme has it. | [Colors](#colors-in-light-and-in-dark) |
| `dark` | The colors the dark has then. What isn't there is as the theme has it. | [Colors](#colors-in-light-and-in-dark) |
| `glowStrength` | What `glowStrength` is then. | 0 to 100 |
| `sceneStrength` | What `sceneStrength` is then. | 0 to 100 |
| `patternStrength` | What `patternStrength` is then. | 0 to 100 |
| `weatherStrength` | What `weatherStrength` is then. | 0 to 100 |
| `seeThrough` | What `seeThrough` is then. | 0 to 100 |

## Kinds of places

`"moods": { "music": { "accent": "#ff4d8d" } }` has another highlight color among the music. The kinds are `home`, `desktop`, `documents`, `downloads`, `pictures`, `music`, `videos`, `gallery`, `recent`, `code`, `archive`, `recycle`, `search`. In each:

| Option | What it is | Values |
| --- | --- | --- |
| `accent` | What is selected or on there. | A color, one that goes to another, or [a blend](#blends) |
| `glow` | The light behind the window there, whatever `glowFrom` says. | A color, one that goes to another, or [a blend](#blends) |
| `head` | What is behind the head over the files there. | A color, one that goes to another, or [a blend](#blends) |
| `headDrawing` | The drawing behind that head: one of the theme's own, as "own:moon". | `"own:moon"` |
| `scene` | The scene there. | The same as `scene` |
| `weather` | The weather there. | The same as `weather` |
| `emitters` | What falls, rises or drifts there, in the place of what does everywhere. | [Kinds of specks](#specks) |
| `backdropFx` | The picture that moves behind the window there. | `aurora` northern lights<br>`fluidMesh` colors that flow into each other<br>`caustics` the light on the ground of a pool<br>`nebula` clouds among the stars<br>`synthGrid` a grid that goes to the horizon<br>`isolines` the lines of a map of hills<br>`silkWaves` folds of silk<br>or [more about it](#a-picture-that-moves) |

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
| `folder-back` | The half of an open folder that is behind what is in it, in large tiles |  |
| `folder-front` | The half that is in front of it |  |
| `file` | Files | `file-image`, `file-video`, `file-audio`, `file-text`, `file-sheet`, `file-slides`, `file-book`, `file-archive`, `file-code`, `file-data`, `file-script`, `file-settings`, `file-font`, `file-database`, `file-disc`, `file-key`, `file-link`, `file-app` |
| `place` | The signs of places, in the sidebar and on tabs | `place-home`, `place-pc`, `place-desktop`, `place-documents`, `place-downloads`, `place-pictures`, `place-music`, `place-videos`, `place-recent`, `place-gallery`, `place-search`, `place-workspaces`, `place-drive`, `place-usb`, `place-network`, `place-disc`, `place-cloud`, `place-linux`, `place-bin`, `place-plugins`, `place-themes`, `place-settings` |
| `frame-sheet` | The frame round the files, round the sheet that they lie on |  |
| `frame-card` | The frame round cards: tiles, and the parts of a window of islands |  |
| `frame-panel` | The frame round menus and dialogs |  |
| `frame-head` | The frame round the head over the files |  |
| `frame-bar` | The frame round the toolbar |  |
| `frame-selected` | The frame round what is selected, where marks is "frame" |  |
| `frame-field` | The frame round the address and other fields |  |
| `frame-button` | The frame round buttons |  |
| `btn-min` | The button that minimizes the window, where buttons is "own" |  |
| `btn-max` | The one that maximizes it |  |
| `btn-close` | The one that closes it |  |
| `ext-rs` | Files whose names end in `.rs`, and so for any other ending of up to 16 letters and digits. It comes before the one for their kind |  |

A folder stands open in large tiles with what is in it between its two halves, `folder-back` and `folder-front`. It needs both, and
a folder that Glint knows can have its own: `folder-music-back` and `folder-music-front`.

A frame is drawn as large as what it is round: a `rect` with `id='slice'` says what is its middle, which stays empty. The corners
beside that keep their size and the sides are stretched. With `data-repeat='tile'` at the `rect` they are repeated instead, as a rope is.

`head` is drawn as high as the head, and ends where that ends. In a usual window there is room for its right half, and for less of
it in a higher head, so put what matters at the right. Under the folder's name it is faint, so that the name can be read. The scene
stays behind the window. In a language that is read from the right, both look the other way: if there are words in yours, write
`"mirrors": "none"`, and they can be read there too.

<!-- /options -->
