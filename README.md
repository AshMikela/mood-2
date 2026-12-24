# Selfhood

A private diary for your phone. You save a moment: what you feel, what it's about and what you'll do now. When the same thing keeps coming back, the app asks "Is this you?", and you can turn a habit into a small plan.

It's here: **https://ashmikela.github.io/selfhood/**

This is a personal test, not a finished product, so search engines are asked not to list it.

Until 23 December 2026 it was called "Mood 2". Its first address, https://ashmikela.github.io/mood-2/, still works and gets the same versions. In the same browser both open the same diary.

## Your diary stays on your phone

- There's no account, no server and no AI. What you write is kept in your browser's storage on the phone.
- The app can only load its own files. The one exception is the typeface: until its files are part of the app, your browser gets it from Google Fonts once. Nothing you write is sent there.
- A backup is a text file that you save yourself. You can read it, and the app can read it back.
- A page can't wake itself up at a set time. For a daily reminder, Settings opens a ready-made event in your Google Calendar, at the time you chose. The event holds that time, your time zone, "How are you?" and the app's address, nothing from your diary. On an iPhone it also points to the Reminders app.
- If you clear your browser's data, the diary is gone too. The version before this one, [Mood diary](https://ashmikela.github.io/mood-diary/), shares its address (`ashmikela.github.io`), so clearing that site's data removes both diaries. Save a backup now and then.

## Put it on your phone

1. Open https://ashmikela.github.io/selfhood/ in Chrome, not inside another app such as a chat.
2. Tap ⋮ at the top right, then **Add to home screen** or **Install app**. In Samsung Internet, tap ☰, then **Add page to**, then **Home screen**.
3. Open it from your home screen. It works without internet.

On an iPhone, open the address in Safari, tap ⋯ next to the address, then **Share**, then **Add to Home Screen**, and start from there. Do that first: the app on an iPhone's home screen keeps a diary of its own, apart from the one in the browser, and Safari can delete what a page has kept after a week without a visit ([WebKit](https://webkit.org/tracking-prevention/)). It's been tried in Safari's engine on a Mac, not on a real iPhone yet.

If version 1 is on the same phone and in the same browser, the app offers to copy that diary once. Version 1 keeps its own diary, unchanged.

## Getting around

- **The sphere and the plus** let you choose how you are. The ball is in your hand from the first touch: press and move it in one go, or tap and take your time. Cancel leads back to where you were.
- **Today** shows how you've felt through the day. You can add something, change it or open yesterday.
- **Me** shows everything: the last weeks, what keeps coming back and your own sentences.
- Pressing Today or Me once more leads back to the sphere, and so does the phone's own Back.
- Where you answer something, a filled shape is an answer. An outlined one isn't: it shows more, helps you choose or skips the question.

## How it counts

- It looks at the last eight weeks, and only at what you saved.
- A pattern needs at least five moments. It also has to happen clearly more often than it otherwise does for you, so clearly that luck alone would do it less than once in 500 tries.
- The count always stands next to the sentence. Tap the small spheres to see the moments behind it.
- These are hints, not proof. You decide whether a sentence is true.

## And now I'll…

When you feel something right now, you haven't done anything about it yet. So the sentence ends with what comes next: "I feel stressed about work, and now I'll take a break." You can always skip it.

- Above the answers there's a switch: **What I'll do** or **What I did**. It changes the end of the sentence and the answers with it. What you've already picked comes along, in the other tense.
- What helped you before with that feeling comes first, with its count. What helped with other feelings never pushes in front, and where a tip mentions it, it says so. After that come ideas from research that fit the feeling and what it's about: drained because of work needs something else than drained for no clear reason. Every tip and every action has a rule for when it fits (`FITS`, `DOFITS` and `BY` in `src/js/content.js`), every note too (`no` in `src/js/notes.js`), so a new one always needs its rule. Late at night there are only quiet ones. The six answers are put into as few rows as the phone's width allows, and the first one always stays first.
- “Can you do anything about it right now?” isn't asked when there's nothing to act on, like the weather or a short night.
- Habits that often cost more than they help, such as scrolling, aren't offered here. If you did one of them, you can still say so.
- About an hour later the app asks: "You wanted to take a break. Did you?" Only what you really did is counted.
- For a moment from earlier today or from yesterday it asks what you did, as before.

## Good to know

After you save how you feel, one short note from research can appear under the sphere. It's picked by simple rules from the feeling, the reason, what you did and the time of day. Tap it for the rest: what you could do, what your own diary says, and which study it comes from.

- Three a day at most, and one for each kind of feeling. A note you've read stays away for four months, one you haven't opened for a month. "Not for me" puts one away for good.
- There's none after words like “hopeless”. Late at night only the ones that suit the night appear.
- All notes are under Me, sorted by feeling. The switch is in Settings.
- Every note was compared with the summary of its study, only rarely with the full paper. Each one says how well tested it is.

## Colours

- The big sphere shows every feeling of the day, each in its own colour, never mixed into one.
- The background runs through the day: the first feeling at the top, the latest at the bottom, each with about as much room as it had. Three at most: the first, the latest and the longest in between. Over several days it's the two feelings that came up most. A day with one feeling keeps one colour.
- Text, buttons and the plus take on a little of the colour at the bottom, because that's where they are.
- The light around the sphere has the colour of the side it comes from.
- The plus is flat, so it doesn't compete with the sphere, but it has the same colours and turns with it.
- Text and buttons are always equally dark, whatever the colour, so they stay easy to read. `node tests/contrast.js` checks this for the whole map of feelings and for days with two and three of them, by day and by night.

## What it isn't

It isn't therapy or medical advice, and it doesn't tell you what you have. After two heavy weeks it can ask two short questions that doctors use too, and it points to real help.

If you pick “hopeless”, or write something like “I don't want to live”, the app asks one question and shows ways to get help. It compares your words with a list on the phone, nothing is sent. The list is in English and can miss things, so “Need help now?” is always at the top of the first page and of Today.

Emergency numbers are shown only where two official sources agree on them (checked on 22 December 2026, listed in `tools/numbers.tsv`). For other countries the app says that it has no checked number.

## New versions

They arrive by themselves. The app opens at once with the version that's on the phone and asks its own address whether there's a newer one. If so, it fetches it and switches, usually within half a second, but only while you haven't pressed anything. If you've already started something, the new version waits until you're done and back at the sphere. Without internet the app simply stays on the version it has, and it never keeps half a page or a login page of some wifi.

The diary isn't part of this: a new version reads the same one. Which version you have is in the last line of Settings.

## How it's made

Everything is in `src/`. `node build.js` puts it together in `docs/`, the folder that gets served. For the first address it's `node build.js mood-2`: the same files, only the id a phone knows the app by stays the old one.

Two addresses mean two repositories, [selfhood](https://github.com/AshMikela/selfhood) and [mood-2](https://github.com/AshMikela/mood-2). Every new version goes to both, because in one browser both open the same diary. In mood-2, `node build.js` keeps the old id by itself.

| File | What it does |
| --- | --- |
| `js/diary.js` | The counting, and what is asked when |
| `js/content.js` | Every word, reason, action and idea |
| `js/notes.js` | The notes under “Good to know”, each with its source. An `id` is never reused, because diaries refer to it |
| `js/store.js` | Saving, backups, copying the version 1 diary |
| `js/app.js`, `js/setup.js` | The screens |
| `js/look.js`, `js/paint.js`, `js/field.js`, `js/stage.js` | The spheres |
| `js/places.js` | Emergency numbers, made by `node tools/places.js` |
| `sw.js` | Opening without internet, and looking for new versions |

Checks: `node tests/diary.js` (counting), `node tests/ahead.js` (what's offered for “and now I'll…”), `node tests/fit.js` (whether every tip, action and note fits, for every hard feeling with every reason, pair of reasons and time of day), `node tests/words.js` (which words bring the question about help), `node tests/store.js` (saving and backups), `node tests/notes.js` (the notes and when they appear), `node tests/contrast.js` (readable text).
