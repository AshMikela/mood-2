// Everything the app says and offers: feelings, reasons, actions and ideas. Plain lists, easy to read and change.
(function (root) {
  'use strict';

  // ---------- Feelings ----------
  // word, pleasant (0 to 100), energy (0 to 100), tense (1), group. The group counts close words together: stressed and overwhelmed are one feeling in two sizes.
  var FEEL = [
    ['Anxious', 20, 74, 1, 'worry'], ['Worried', 28, 60, 1, 'worry'], ['Nervous', 34, 68, 1, 'worry'], ['Scared', 14, 80, 1, 'worry'],
    ['Stressed', 24, 64, 1, 'over'], ['Overwhelmed', 12, 70, 1, 'over'],
    ['Angry', 8, 86, 0, 'angry'], ['Frustrated', 20, 74, 0, 'angry'], ['Irritated', 30, 64, 0, 'angry'], ['Resentful', 16, 56, 0, 'angry'],
    ['Jealous', 26, 58, 0, 'envy'], ['Envious', 32, 54, 0, 'envy'],
    ['Sad', 16, 32, 0, 'low'], ['Disappointed', 26, 44, 0, 'low'], ['Numb', 36, 8, 0, 'low'], ['Hopeless', 6, 16, 0, 'low'], ['Lonely', 20, 38, 0, 'lonely'],
    ['Drained', 28, 12, 0, 'tired'], ['Tired', 42, 18, 0, 'tired'],
    ['Bored', 40, 30, 0, 'flat'], ['Stuck', 34, 42, 0, 'flat'], ['Restless', 42, 62, 1, 'worry'],
    ['Mixed', 48, 52, 0, 'mixed'], ['Not sure', 52, 44, 0, 'mixed'],
    ['Calm', 72, 28, 0, 'calm'], ['Relaxed', 80, 20, 0, 'calm'], ['Relieved', 68, 36, 0, 'calm'],
    ['Content', 74, 40, 0, 'good'], ['Grateful', 82, 46, 0, 'good'], ['Loving', 86, 52, 0, 'good'], ['Hopeful', 70, 60, 0, 'good'],
    ['Happy', 84, 68, 0, 'happy'], ['Excited', 86, 86, 0, 'happy'], ['Amused', 74, 64, 0, 'happy'], ['Proud', 78, 72, 0, 'proud'], ['Inspired', 76, 82, 0, 'proud']
  ];
  // From version 1: what it called a moment when no word was picked. Only for diaries that were brought over. Never offered.
  var OLD = [
    ['Good, full of energy', 78, 80, 0, 'happy'], ['On edge', 50, 78, 1, 'worry'], ['Lots of energy', 50, 80, 0, 'mixed'], ['Wound up', 22, 78, 1, 'over'], ['Worked up', 22, 80, 0, 'angry'],
    ['Good', 78, 50, 0, 'good'], ['A bit on edge', 50, 50, 1, 'worry'], ['In between', 50, 50, 0, 'mixed'], ['Not great', 22, 50, 0, 'low'], ['Calm and good', 78, 20, 0, 'calm'],
    ['Tired and tense', 45, 20, 1, 'tired'], ['Low on energy', 45, 18, 0, 'tired'], ['Tense and drained', 18, 20, 1, 'tired'], ['Low and drained', 18, 18, 0, 'low']
  ];
  var GROUP = {
    over: { name: 'Overwhelmed', say: 'overwhelmed', hard: 1 }, worry: { name: 'Anxious', say: 'anxious', hard: 1 }, angry: { name: 'Angry', say: 'angry', hard: 1 }, envy: { name: 'Envious', say: 'envious', hard: 1 },
    low: { name: 'Low', say: 'low', hard: 1 }, lonely: { name: 'Lonely', say: 'lonely', hard: 1 }, tired: { name: 'Tired', say: 'tired', hard: 1 }, flat: { name: 'Stuck or bored', say: 'stuck or bored', hard: 1 }, mixed: { name: 'Mixed', say: 'mixed feelings' },
    calm: { name: 'Calm', say: 'calm' }, good: { name: 'Content', say: 'content' }, happy: { name: 'Happy', say: 'happy' }, proud: { name: 'Proud', say: 'proud' }
  };

  // ---------- What it's about ----------
  // chip = on the button. pre + w = in a sentence. noun = when it stands alone: "Time outdoors usually lifts me."
  var ABOUT = [
    ['work', 'work', 'about', 'work', 'work'], ['study', 'my studies', 'about', '{my} studies', 'studying'], ['money', 'money', 'about', 'money', 'money'],
    ['family', 'family', 'about', 'family', 'family'], ['partner', 'my partner', 'about', '{my} partner', 'time with {my} partner'], ['friends', 'friends', 'about', 'friends', 'time with friends'],
    ['sleep', 'sleep', 'because of', 'how {I} slept', 'sleep'], ['health', 'my health', 'about', '{my} health', '{my} health'], ['self', 'how I see myself', 'about', 'how {I} see {myself}', 'how {I} see {myself}'],
    ['news', 'waiting for news', 'while', 'waiting for news', 'waiting for news'], ['think', 'overthinking', 'from', 'overthinking', 'overthinking'],
    ['alone', 'being alone', 'while', 'alone', 'time alone'], ['active', 'being active', 'after', 'being active', 'being active'], ['out', 'being outdoors', 'after', 'being outdoors', 'time outdoors'],
    ['fun', 'doing something fun', 'after', 'doing something fun', 'doing something fun'], ['phone', 'my phone', 'after', 'being on {my} phone', 'time on {my} phone'], ['food', 'food or drink', 'because of', 'what {I} ate or drank', 'food or drink'],
    ['home', 'home', 'about', 'things at home', 'being at home'], ['weather', 'the weather', 'because of', 'the weather', 'the weather'], ['caring', 'caring for someone', 'while', 'caring for someone', 'caring for someone'], ['world', 'what’s going on in the world', 'about', 'what’s going on in the world', 'what’s going on in the world'],
    ['none', 'no clear reason', 'for', 'no clear reason', '']
  ];
  // The small word between a feeling and its reason, only where “about” would sound wrong: tired because of work, angry with my partner, grateful for friends.
  // First for things, then for people. A word of its own goes before its group.
  var LINK = {
    tired: ['because of', 'because of'], lonely: ['because of', 'because of'], flat: ['with', 'with'], angry: ['about', 'with'], calm: ['about', 'with'], good: ['about', 'with'], happy: ['about', 'with'],
    Content: ['with', 'with'], Grateful: ['for', 'for'], Loving: ['about', 'towards'], Proud: ['about', 'of'], Inspired: ['by', 'by'], Amused: ['by', 'with'],
    Resentful: ['about', 'towards'], Hopeful: ['about', 'about'], Relieved: ['about', 'about'], Stuck: ['with', 'because of']
  }, PEOPLE = ['family', 'partner', 'friends'];

  // ---------- What I did ----------
  // id, past (I …), now (I usually …), shelf in the full list, when it's offered: h = after hard feelings, g = after good ones, d = in the evening.
  // Nothing in here is called good or bad. The diary shows what happens afterwards, and you decide.
  var DID = [
    ['step', 'took one small step', 'take one small step', 'do', 'h'], ['onething', 'picked one thing first', 'pick one thing first', 'do', 'h'], ['askhelp', 'asked for help', 'ask for help', 'do', 'hd'],
    ['said', 'said what {I} needed', 'say what {I} need', 'do', 'hd'], ['settime', 'set a time for it', 'set a time for it', 'do', 'h'], ['small', 'started small', 'start small', 'do', 'h'],
    ['break', 'took a break', 'take a break', 'care', 'hd'], ['walk', 'went for a walk', 'go for a walk', 'care', 'hd'], ['moved', 'got moving', 'get moving', 'care', 'hd'], ['breathe', 'breathed slowly', 'breathe slowly', 'care', 'h'],
    ['rest', 'rested', 'rest', 'care', 'hd'], ['bed', 'went to bed', 'go to bed', 'care', 'h'], ['eat', 'had something to eat', 'have something to eat', 'care', 'h'], ['music', 'listened to music', 'listen to music', 'care', 'hd'],
    ['letbe', 'let it be there', 'let it be there', 'with', 'h'], ['wrote', 'wrote it down', 'write it down', 'with', 'hg'], ['cried', 'cried', 'cry', 'with', 'h'], ['waited', 'waited before {I} acted', 'wait before {I} act', 'with', 'h'],
    ['outsideview', 'looked at it from the outside', 'look at it from the outside', 'with', 'h'], ['letgo', 'let it go', 'let it go', 'with', 'h'], ['pray', 'prayed or had a quiet moment', 'pray or have a quiet moment', 'with', 'hd'], ['over', 'went over it again and again', 'go over it again and again', 'with', 'h'], ['checked', 'kept checking', 'keep checking', 'with', 'h'],
    ['talk', 'talked to someone', 'talk to someone', 'people', 'hd'], ['vent', 'let it all out', 'let it all out', 'people', 'h'], ['reassure', 'asked for reassurance', 'ask for reassurance', 'people', 'h'],
    ['snapped', 'snapped at someone', 'snap at someone', 'people', 'hd'], ['quiet', 'went quiet', 'go quiet', 'people', 'h'], ['kept', 'kept it to {myself}', 'keep it to {myself}', 'people', 'h'], ['along', 'went along with it', 'go along with it', 'people', 'h'], ['argued', 'argued', 'argue', 'people', 'h'],
    ['absorb', 'did something absorbing', 'do something absorbing', 'away', 'h'], ['watch', 'watched something', 'watch something', 'away', 'h'], ['scroll', 'scrolled on {my} phone', 'scroll on {my} phone', 'away', 'h'],
    ['putoff', 'put it off', 'put it off', 'away', 'h'], ['cancel', 'cancelled plans', 'cancel plans', 'away', 'hd'], ['comfort', 'ate for comfort', 'eat for comfort', 'away', 'h'], ['drink', 'had a drink', 'have a drink', 'away', 'h'], ['bought', 'bought something', 'buy something', 'away', 'h'],
    ['juggle', 'juggled everything', 'juggle everything', 'on', 'h'], ['push', 'pushed through', 'push through', 'on', 'h'], ['busy', 'kept busy', 'keep busy', 'on', 'h'],
    ['share', 'told someone', 'tell someone', 'good', 'g'], ['savour', 'enjoyed the moment', 'enjoy the moment', 'good', 'g'], ['kepton', 'kept going', 'keep going', 'good', 'g'], ['thanks', 'said thank you', 'say thank you', 'good', 'gd'],
    ['celebrate', 'celebrated', 'celebrate', 'good', 'g'], ['again', 'planned to do it again', 'plan to do it again', 'good', 'g'], ['photo', 'kept a photo or a note', 'keep a photo or a note', 'good', 'g'], ['moveon', 'moved on quickly', 'move on quickly', 'good', 'g'], ['playdown', 'played it down', 'play it down', 'good', 'g'],
    ['finished', 'finished something', 'finish something', 'day', 'd'], ['helped', 'helped someone', 'help someone', 'day', 'd'], ['kind', 'did something kind', 'do something kind', 'day', 'd'], ['cared', 'looked after someone', 'look after someone', 'day', 'd'], ['made', 'made or practised something', 'make or practise something', 'day', 'd'],
    ['worked', 'worked or studied', 'work or study', 'day', 'd'], ['tidied', 'looked after {my} home', 'look after {my} home', 'day', 'd'], ['promise', 'did what {I} said {I} would', 'do what {I} say {I} will', 'day', 'd'], ['forfun', 'did something just for fun', 'do something just for fun', 'day', 'd'], ['metime', 'had time to {myself}', 'have time to {myself}', 'day', 'd'], ['listened', 'listened to someone', 'listen to someone', 'day', 'd'],
    ['time', 'saw people {I} like', 'see people {I} like', 'day', 'd'], ['out', 'got outside', 'get outside', 'day', 'd'], ['new', 'tried something new', 'try something new', 'day', 'd'], ['learned', 'learned something', 'learn something', 'day', 'd'],
    ['laughed', 'laughed a lot', 'laugh a lot', 'day', 'd'], ['nothing', 'did nothing for a while', 'do nothing for a while', 'day', 'd'], ['yes', 'said yes when {I} meant no', 'say yes when {I} mean no', 'day', 'd'], ['no', 'said no when {I} needed to', 'say no when {I} need to', 'day', 'd'],
    ['late', 'went to bed late', 'go to bed late', 'day', 'd'], ['bedtime', 'went to bed when {I} meant to', 'go to bed when {I} mean to', 'day', 'd'], ['phone', '{was} on {my} phone a lot', '{am} on {my} phone a lot', 'day', 'd'], ['sorry', 'said sorry', 'say sorry', 'day', 'd']
  ];
  var SHELF = [['do', 'Did something about it'], ['care', 'Looked after myself'], ['with', 'Stayed with it'], ['people', 'With other people'], ['away', 'Got away from it'], ['on', 'Carried on'], ['good', 'With a good moment'], ['day', 'That day']];
  // What's offered first for each group of feelings. Your own habits move to the front.
  var FIRST = {
    over: ['juggle', 'push', 'break', 'onething', 'putoff', 'askhelp', 'scroll'], worry: ['over', 'talk', 'checked', 'step', 'putoff', 'kept', 'scroll'], angry: ['snapped', 'quiet', 'waited', 'walk', 'vent', 'said', 'over'], envy: ['over', 'scroll', 'kept', 'said', 'letbe', 'talk', 'quiet'],
    low: ['rest', 'cancel', 'talk', 'walk', 'scroll', 'cried', 'kept'], lonely: ['scroll', 'talk', 'watch', 'kept', 'walk', 'rest', 'letbe'], tired: ['rest', 'push', 'scroll', 'break', 'watch', 'eat', 'walk'], flat: ['scroll', 'moved', 'watch', 'small', 'putoff', 'talk', 'walk'],
    mixed: ['letbe', 'talk', 'wrote', 'rest', 'walk', 'kept', 'busy'], calm: ['savour', 'kepton', 'share', 'moveon', 'rest', 'thanks', 'again'], good: ['savour', 'share', 'kepton', 'thanks', 'moveon', 'again', 'wrote'], happy: ['share', 'savour', 'kepton', 'thanks', 'moveon', 'celebrate', 'again'], proud: ['share', 'moveon', 'celebrate', 'kepton', 'playdown', 'savour', 'thanks']
  };
  // Which reasons come first, for hard and for good moments. Your own come before these.
  var REASONS = {
    hard: ['work', 'sleep', 'family', 'money', 'partner', 'think', 'health', 'self', 'friends', 'alone', 'news', 'home', 'phone', 'study', 'caring', 'world', 'weather', 'food', 'none'],
    good: ['friends', 'out', 'active', 'family', 'work', 'fun', 'partner', 'alone', 'sleep', 'home', 'food', 'weather', 'health', 'self', 'study', 'news', 'caring', 'none']
  };
  // Eight at a time, your own usual ones first. The rest is behind “More”.
  var EVENING = ['finished', 'helped', 'time', 'out', 'metime', 'laughed', 'nothing', 'phone', 'new', 'promise', 'yes', 'late'];

  // ---------- Something else that meets the same need ----------
  // A habit is easier to change when the new one gives something similar. First: what the old one gives you. Never what's wrong with it.
  var SWAP = {
    juggle: ['Juggling can feel like staying on top of everything.', ['onething', 'askhelp', 'break']], push: ['Pushing through gets you to the end.', ['break', 'onething', 'askhelp']], busy: ['Keeping busy leaves no room for the feeling.', ['walk', 'letbe', 'talk']],
    over: ['Going over it can feel like working on it.', ['step', 'settime', 'absorb']], checked: ['Checking gives you a moment of certainty.', ['settime', 'wrote', 'absorb']], reassure: ['Asking again gives you a moment of certainty.', ['wrote', 'settime', 'step']],
    vent: ['Letting it all out gives the feeling somewhere to go.', ['wrote', 'walk', 'talk']], snapped: ['Snapping gives the feeling somewhere to go.', ['waited', 'walk', 'wrote']], quiet: ['Going quiet avoids a fight.', ['waited', 'said', 'wrote']], kept: ['Keeping it to yourself keeps things simple with others.', ['talk', 'wrote', 'said']],
    scroll: ['Scrolling takes you somewhere else, fast.', ['walk', 'talk', 'absorb']], watch: ['Watching something takes you somewhere else.', ['walk', 'talk', 'absorb']], putoff: ['Putting it off takes the bad feeling away for now.', ['small', 'step', 'settime']], cancel: ['Cancelling makes things easier for now.', ['small', 'talk', 'walk']],
    comfort: ['Eating for comfort can be soothing.', ['break', 'walk', 'eat']], drink: ['A drink can take the edge off quickly.', ['walk', 'break', 'talk']], bought: ['Buying something gives you a small lift.', ['walk', 'share', 'absorb']],
    moveon: ['Moving on quickly keeps you going.', ['savour', 'share', 'celebrate']], playdown: ['Playing it down keeps you modest.', ['share', 'savour', 'thanks']], late: ['Going to bed late gives you time for yourself.', ['rest', 'settime', 'break']], cried: ['Crying gives the feeling somewhere to go.', ['talk', 'wrote', 'walk']], argued: ['Arguing gets you heard.', ['waited', 'said', 'walk']], along: ['Going along with it keeps the peace.', ['said', 'waited', 'wrote']], rest: ['Resting gives you a pause.', ['walk', 'small', 'talk']]
  };

  // What the app never holds up as something that helped, even when it felt better right after: the diary can’t see what comes later. It still shows in your own counts.
  var COSTS = ['juggle', 'push', 'busy', 'over', 'checked', 'reassure', 'vent', 'snapped', 'quiet', 'kept', 'along', 'argued', 'scroll', 'putoff', 'cancel', 'comfort', 'drink', 'bought', 'moveon', 'playdown', 'late', 'phone', 'yes'];
  var LATER = { drink: 'The next day isn’t in this count.' };

  // ---------- What I'll do now ----------
  // For a feeling you have right now nothing has been done about it yet, so the third step looks ahead: “and now I’ll take a break”.
  // First comes what helped you before, then the ideas from research (FOR, NIGHT), then these. Never anything from COSTS.
  var ALSO = {
    over: ['said', 'settime', 'music'], worried: ['talk', 'walk', 'music'], think: ['wrote', 'talk', 'breathe'], waiting: ['walk', 'talk', 'music'], angry: ['breathe', 'said', 'wrote', 'music'], envy: ['letbe', 'wrote', 'absorb', 'music'],
    lonely: ['time', 'music', 'absorb', 'letbe', 'wrote'], low: ['music', 'wrote', 'moved'], numb: ['moved', 'music', 'letbe', 'wrote'], tired: ['rest', 'eat', 'music'], flat: ['moved', 'music', 'onething'], mixed: ['wrote', 'talk', 'walk', 'breathe', 'letbe', 'break', 'music']
  };
  // From ten in the evening only these.
  var QUIET = ['rest', 'music', 'letbe', 'wrote', 'breathe', 'pray', 'bed', 'waited', 'outsideview', 'absorb', 'letgo'];
  // These two happen by deciding, so nobody has to be asked later whether they did.
  var ATONCE = ['savour', 'kepton'];
  // The full list for right now: the same shelves, looking ahead, with a few things that otherwise only the evening offers.
  var AHEAD = { do: 'Do something about it', care: 'Look after myself', with: 'Stay with it', people: 'With other people', away: 'Get away from it', good: 'With a good moment' };
  var AHEADTOO = { care: ['out', 'metime'], people: ['time', 'sorry'], away: ['forfun'] };
  // Your own words are written one way and needed the other way too: “call my mum”, “called my mum”. Only verbs that can hardly be anything else.
  var PAST = {}, BASE = {};
  ('call called,go went,take took,have had,make made,do did,get got,talk talked,speak spoke,ask asked,tell told,say said,write wrote,read read,text texted,message messaged,email emailed,phone phoned,see saw,meet met,visit visited,hug hugged,invite invited,thank thanked,help helped,' +
    'eat ate,drink drank,cook cooked,bake baked,clean cleaned,tidy tidied,wash washed,shower showered,listen listened,watch watched,play played,sing sang,draw drew,paint painted,sit sat,lie lay,stand stood,sleep slept,nap napped,relax relaxed,rest rested,breathe breathed,stretch stretched,meditate meditated,pray prayed,' +
    'walk walked,run ran,jog jogged,swim swam,cycle cycled,ride rode,drive drove,move moved,leave left,stop stopped,start started,finish finished,try tried,buy bought,give gave,send sent,bring brought,keep kept,put put,set set,let let,turn turned,open opened,close closed,look looked,find found,think thought,wait waited,spend spent,learn learned,study studied,practise practised,practice practiced,cry cried,laugh laughed')
    .split(',').forEach(function (p) { var w = p.split(' '); PAST[w[0]] = w[1]; BASE[w[1]] = w[0]; });
  // What you can want more of next week. “More weather” makes no sense. Reasons of your own are always fine.
  var MORE = ['friends', 'out', 'active', 'family', 'partner', 'alone', 'fun', 'sleep', 'home', 'study'];

  // ---------- Ideas ----------
  // From version 1, word for word: title, time, steps, why it works, how sure the research is. The last two are new, for late at night.
  var IDEAS = [
    {"fam": "over", "did": "onething", "fit": "y", "title": "Brain dump, then one thing", "time": "25 min", "steps": ["Write down everything on your plate.", "Circle the one thing that matters most today.", "Give everything else a day or time.", "Work only on the circled thing for 25 minutes."], "why": "Each switch between tasks costs time and adds mistakes. Giving the rest a plan stops it nagging at you.", "evidence": "Moderate", "source": "Masicampo & Baumeister 2011; Monsell 2003", "caution": ""},
    {"fam": "over", "did": "askhelp", "fit": "y", "title": "Ask for more time or help", "time": "3 min", "steps": ["Write what’s on your plate in one line.", "Say what won’t fit in the time you have.", "Suggest one change: move, drop or share a task.", "Send it, or say it calmly."], "why": "People are more willing to help than we expect, and asking for more time didn’t make others think less of the asker.", "evidence": "Moderate", "source": "Flynn & Lake 2008; Whillans 2022", "caution": ""},
    {"fam": "over", "did": "break", "fit": "ln", "title": "Short break, no phone", "time": "10 min", "steps": ["Step away from all screens.", "Walk, look out a window, or get water.", "Come back and pick up one task."], "why": "Breaks of ten minutes or less raise energy and ease tiredness. A break without your phone recharges you more.", "evidence": "Moderate", "source": "Albulescu 2022; Kang & Kurtzberg 2019", "caution": ""},
    {"fam": "worried", "did": "step", "fit": "y", "title": "One next step, with a time", "time": "5 min", "steps": ["Ask: is there anything I can do about this?", "If yes, pick one small, specific step.", "Decide when and where you’ll do it.", "Let the worry rest until then."], "why": "Worry tries to solve things in your head. A fixable problem shrinks fastest when one step has a time on it.", "evidence": "Strong", "source": "Problem-solving therapy, Cuijpers 2018", "caution": ""},
    {"fam": "worried", "did": "wrote", "fit": "ln", "title": "Write the worry, check later", "time": "2 min", "steps": ["Write down what you fear will happen.", "Note when you’ll find out.", "Afterwards, write what actually happened."], "why": "Most worries don’t come true. In one study 91% didn’t, and logging what really happened reduced worry.", "evidence": "Moderate", "source": "LaFreniere & Newman 2016, 2020", "caution": ""},
    {"fam": "worried", "did": "breathe", "fit": "ln", "title": "Slow, gentle breathing", "time": "1 min", "steps": ["Breathe in gently through your nose for 4.", "Breathe out slowly for 6.", "Keep it soft, not big. Repeat 6 times."], "why": "A slow out-breath slows your heart and settles your body. Keep it gentle: big deep breaths can wind you up.", "evidence": "Moderate", "source": "Fincham 2023; Laborde 2022", "caution": "If noticing your breath makes it worse, open your eyes and focus on what’s around you."},
    {"fam": "think", "did": "step", "fit": "y", "title": "Swap why for what next", "time": "3 min", "steps": ["Notice the loop: why, why me, what if.", "Ask instead: what exactly is happening, right now?", "Then: what is one small step I could take?", "If there’s none for now, say so and turn to something else."], "why": "Asking why over and over keeps the loop turning. Switching to what and how questions helped people overthink less and feel less low in trials.", "evidence": "Moderate", "source": "Watkins 2008; Watkins 2012", "caution": ""},
    {"fam": "think", "did": "settime", "fit": "l", "title": "Give it a set time", "time": "15 min", "steps": ["Pick 15 minutes later today for thinking it through.", "When the thoughts start before then, jot one line and park them.", "At that time, think it through on paper.", "When the 15 minutes are up, stop, even mid-thought."], "why": "Putting worries off to a set time cut down how much people worried in studies, and the thoughts still get a place to go.", "evidence": "Moderate", "source": "Borkovec 1983; McGowan & Behar 2013", "caution": ""},
    {"fam": "think", "did": "absorb", "fit": "ln", "title": "Something that takes your hands", "time": "15 min", "steps": ["Pick something absorbing: cooking, a puzzle, tidying one spot, a game.", "Give it 15 minutes, phone away.", "When the thoughts come back, notice them and go back to the task."], "why": "In experiments, a few minutes of absorbing distraction broke the loop and lifted low mood, while dwelling kept it low.", "evidence": "Moderate", "source": "Nolen-Hoeksema & Morrow 1993; Lyubomirsky & Nolen-Hoeksema 1995", "caution": ""},
    {"fam": "low", "did": "small", "fit": "y", "title": "Five-minute start", "time": "5 min", "steps": ["Pick one small thing: routine, needed, or enjoyable.", "Set a timer for 5 minutes.", "Start before you feel like it.", "Afterwards, notice any enjoyment or sense of done."], "why": "Low mood makes us pull back, which removes what lifts us. Doing one small thing first breaks that loop.", "evidence": "Strong", "source": "Behavioural activation, Cuijpers 2007; Ekers 2014", "caution": ""},
    {"fam": "low", "did": "walk", "fit": "yl", "title": "A ten-minute walk", "time": "10 min", "steps": ["Walk at a comfortable, brisk pace.", "Go outside if you can.", "Leave your phone in your pocket."], "why": "A short walk lifts mood and energy for a while, even when you don’t expect it to.", "evidence": "Moderate", "source": "Weinstein 2024; Thayer 1987", "caution": ""},
    {"fam": "low", "did": "letbe", "fit": "n", "title": "Let the sadness be there", "time": "2 min", "steps": ["Notice where the feeling sits in your body.", "Let it be there, without fighting it.", "Treat yourself as you’d treat a sad friend."], "why": "Sadness often signals a need for comfort, not fixing. Letting it be there tends to hurt less than pushing it away.", "evidence": "Moderate", "source": "Ford 2018; Campbell-Sills 2006", "caution": ""},
    {"fam": "angry", "did": "waited", "fit": "yl", "title": "Pause before you act", "time": "20 min", "steps": ["Breathe out slowly a few times.", "Wait 20 minutes before you reply or act.", "Write what you want to say, don’t send.", "Send it later, once calm, or not at all."], "why": "Calming your body lowers anger. Venting, punching things or a hard run don’t, across 154 studies.", "evidence": "Moderate", "source": "Kjærvik & Bushman 2024", "caution": ""},
    {"fam": "angry", "did": "walk", "fit": "ln", "title": "Calm walk, not a hard run", "time": "10 min", "steps": ["Walk at an easy pace, no phone.", "Keep it gentle: don’t try to run it off.", "Decide what to do once you’re back."], "why": "Anger is high energy. Calm movement brings it down; hard exercise didn’t reduce anger across studies.", "evidence": "Moderate", "source": "Kjærvik & Bushman 2024; Weinstein 2024", "caution": ""},
    {"fam": "angry", "did": "outsideview", "fit": "yn", "title": "The fly-on-the-wall view", "time": "3 min", "steps": ["Replay what happened as if watching from across the room.", "Ask why each person, you included, acted that way.", "What would a fair outsider say is the next step?"], "why": "Seeing it from outside cooled angry thoughts in studies, and lets you think about it like a friend’s problem.", "evidence": "Moderate", "source": "Mischkowski 2012; Kross 2014", "caution": ""},
    {"fam": "lonely", "did": "talk", "fit": "y", "title": "Guess, then call someone", "time": "5 min", "steps": ["Pick one person you’d like to hear from.", "Guess, 0 to 10, how glad they’ll be.", "Call or send a voice message, not text.", "Afterwards, compare how it went with your guess."], "why": "People are gladder to hear from us than we predict, and a voice connects more than text.", "evidence": "Moderate", "source": "Kumar & Epley 2021; Liu 2023", "caution": ""},
    {"fam": "lonely", "did": "talk", "fit": "yl", "title": "A small chat with anyone", "time": "2 min", "steps": ["Say hello to someone nearby: a barista, neighbour, coworker.", "Add one friendly question or remark.", "Notice how you feel afterwards."], "why": "Even brief chats with strangers lift mood more than people expect, and others usually like us more than we think.", "evidence": "Moderate", "source": "Epley & Schroeder 2014; Sandstrom & Dunn 2014", "caution": ""},
    {"fam": "lonely", "did": "talk", "fit": "yn", "title": "Tell someone, once", "time": "5 min", "steps": ["Tell one person how you’ve been feeling.", "Ask for what you need: comfort or another view.", "Then talk about something else together."], "why": "Being heard builds closeness, and a fresh view helps you move on. Going over it again and again doesn’t.", "evidence": "Moderate", "source": "Nils & Rimé 2012; Spendelow 2017", "caution": ""},
    {"fam": "waiting", "did": "absorb", "fit": "ln", "title": "Get absorbed in something", "time": "20 min", "steps": ["Name it: this is waiting worry.", "Pick something absorbing with an end: a game, cooking, a task.", "Let the worry sit in the background."], "why": "When nothing can be done, going over it doesn’t prepare you. Getting absorbed is linked to less distress while waiting.", "evidence": "Moderate", "source": "Rankin 2019; Sweeny 2020", "caution": ""},
    {"fam": "waiting", "did": "settime", "fit": "yl", "title": "Set a checking limit", "time": "1 min", "steps": ["Choose one time a day to check for news.", "When the urge to check comes, jot it down.", "Let it wait until your check time."], "why": "Checking again and again tends to increase doubt rather than settle it.", "evidence": "Early", "source": "van den Hout & Kindt 2003; Cougle 2012", "caution": ""},
    {"fam": "waiting", "did": "letbe", "fit": "n", "title": "Let the worry be there", "time": "2 min", "steps": ["Notice where the worry sits in your body.", "Let it be there, like weather passing through.", "Go back to what you were doing."], "why": "Pushing a worry away tends to make it bounce back. Letting the feeling be there is linked to less distress.", "evidence": "Moderate", "source": "Ford 2018; Wang 2020", "caution": ""},
    {"fam": "night", "did": "wrote", "fit": "yln", "title": "Write tomorrow down, then stop", "time": "5 min", "steps": ["Write down what’s waiting for you tomorrow, one short line each.", "Mark the one thing you’d start with.", "Put it away. It’s all still there in the morning."], "why": "In a sleep lab, people who spent five minutes writing down what was waiting for them fell asleep faster.", "evidence": "Early", "source": "Scullin 2018", "caution": ""},
    {"fam": "night", "did": "bed", "fit": "yln", "title": "End the day here", "time": "Tonight", "steps": ["Put your phone away, out of reach.", "Dim the lights and get ready for bed.", "Lie down when you’re sleepy. Nothing has to be solved tonight."], "why": "After too little sleep, people feel less good and more anxious, across 154 studies. Sleep won’t solve it, but tomorrow is harder without it.", "evidence": "Strong", "source": "Palmer 2024", "caution": "If you can’t fall asleep, get up for a while and do something quiet."}
  ];

  // Which ideas fit which feeling, best first. Tired isn’t sad, and jealous isn’t angry, so each has its own list.
  var FOR = {
    over: ['Brain dump, then one thing', 'Ask for more time or help', 'Short break, no phone', 'A ten-minute walk', 'Slow, gentle breathing'],
    worried: ['One next step, with a time', 'Write the worry, check later', 'Slow, gentle breathing', 'Let the worry be there', 'Give it a set time'],
    think: ['Swap why for what next', 'Give it a set time', 'Something that takes your hands', 'A ten-minute walk'],
    waiting: ['Get absorbed in something', 'Set a checking limit', 'Let the worry be there', 'Slow, gentle breathing'],
    angry: ['Pause before you act', 'Calm walk, not a hard run', 'The fly-on-the-wall view'],
    envy: ['The fly-on-the-wall view', 'Tell someone, once', 'A ten-minute walk'],
    lonely: ['Guess, then call someone', 'A small chat with anyone', 'Tell someone, once', 'A ten-minute walk'],
    low: ['Five-minute start', 'A ten-minute walk', 'Let the sadness be there', 'Tell someone, once'],
    numb: ['Five-minute start', 'A ten-minute walk', 'Tell someone, once'],
    tired: ['Short break, no phone', 'A ten-minute walk', 'Ask for more time or help', 'Slow, gentle breathing'],
    flat: ['A ten-minute walk', 'A small chat with anyone', 'Five-minute start', 'Something that takes your hands']
  };
  // From ten in the evening until the day ends at four: nothing that needs daylight, shops, other people or a clear head.
  var NIGHT = {
    over: ['Write tomorrow down, then stop', 'Slow, gentle breathing', 'End the day here'],
    worried: ['Write the worry, check later', 'Slow, gentle breathing', 'Let the worry be there', 'End the day here'],
    think: ['Write tomorrow down, then stop', 'Slow, gentle breathing', 'End the day here'],
    waiting: ['Let the worry be there', 'Slow, gentle breathing', 'End the day here'],
    angry: ['Pause before you act', 'The fly-on-the-wall view', 'End the day here'],
    envy: ['The fly-on-the-wall view', 'Slow, gentle breathing', 'End the day here'],
    lonely: ['End the day here', 'Slow, gentle breathing'],
    low: ['Let the sadness be there', 'Slow, gentle breathing', 'End the day here'],
    numb: ['End the day here', 'Slow, gentle breathing'],
    tired: ['End the day here', 'Slow, gentle breathing'],
    flat: ['End the day here', 'Something that takes your hands'],
    mixed: ['Slow, gentle breathing', 'End the day here']
  };
  // Reasons that name no feeling, so they’re true next to any of them.
  var ANY = ['Brain dump, then one thing', 'Ask for more time or help', 'Short break, no phone', 'Slow, gentle breathing', 'A ten-minute walk', 'Tell someone, once'];

  var PARTS = { morning: ['Mornings', 'the morning', 'this morning'], afternoon: ['Afternoons', 'the afternoon', 'this afternoon'], evening: ['Evenings', 'the evening', 'this evening'], night: ['Late nights', 'the night', 'tonight'] };
  var AFTER = { lighter: ['better', 'Then {I} felt better.'], same: ['the same', 'Then {I} felt the same.'], heavier: ['worse', 'Then {I} felt worse.'] };

  // ---------- Look things up ----------
  var bare = Object.create, word = bare(null), about = bare(null), did = bare(null);
  FEEL.concat(OLD).forEach(function (w) { word[w[0]] = { w: w[0], p: w[1], e: w[2], tense: w[3], fam: w[4], say: w[0].toLowerCase() }; });
  ABOUT.forEach(function (a) { about[a[0]] = { id: a[0], chip: a[1], pre: a[2], w: a[3], noun: a[4] }; });
  DID.forEach(function (d) { did[d[0]] = { id: d[0], past: d[1], now: d[2], shelf: d[3], when: d[4] }; });
  root.Content = { FEEL: FEEL, OLD: OLD, GROUP: GROUP, ABOUT: ABOUT, LINK: LINK, PEOPLE: PEOPLE, DID: DID, SHELF: SHELF, FIRST: FIRST, REASONS: REASONS, EVENING: EVENING, SWAP: SWAP, COSTS: COSTS, LATER: LATER, ALSO: ALSO, QUIET: QUIET, ATONCE: ATONCE, AHEAD: AHEAD, AHEADTOO: AHEADTOO, PAST: PAST, BASE: BASE, MORE: MORE, IDEAS: IDEAS, FOR: FOR, NIGHT: NIGHT, ANY: ANY, PARTS: PARTS, AFTER: AFTER, word: word, about: about, did: did };
})(typeof window !== 'undefined' ? window : globalThis);
