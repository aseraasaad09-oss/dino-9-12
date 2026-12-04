/* DINOSPEAR City Hall V01 (9/12) — your city, all cities on the 3D map, armies, wars (announced 2–5 days before),
   sieges, the nuclear bomb, the safe at home, the bank heist (200 letters in 30 s), coups, and the news of what happened.
   Every number and every money move is decided by the server (sql/city_wars_v01.sql). Until that is installed the page
   shows example cities so you can see the map and the animations. */
(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); };
  var EN = (function () { try { return localStorage.getItem('aser_lang') === 'en'; } catch (e) { return false; } })();
  var T = function (a, e) { return EN ? e : a; };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  var sb = window.supabase && window.ASER_KEY ? window.supabase.createClient('https://djpgranztcqxyfehynux.supabase.co', window.ASER_KEY, { auth: { persistSession: true, autoRefreshToken: true } }) : null;
  var S = { cities: [], mine: null, wars: [], coup: null, events: [], demo: false, login: false, sel: null };
  var ERR = { LOGIN: ['سجّل دخول الأول', 'Sign in first'], NO_COINS: ['الفلوس مش كفاية', 'Not enough coins'], NOT_OWNER: ['ده للي بيحكم المدينة بس', 'Only the ruler can do that'], FULL: ['المدينة مليانة', 'The city is full'],
    OWNER_CANNOT_LEAVE: ['انت بتحكم مدينة — ماينفعش تسيبها', 'You rule a city — you cannot leave it'], AT_WAR: ['مدينتك في حرب دلوقتي', 'Your city is at war'], HAVE_CITY: ['عندك مدينة خلاص', 'You already have a city'],
    CODE_DIGITS: ['الكود من 4 لـ 8 أرقام', 'The code is 4 to 8 digits'], WRONG_CODE: ['الكود غلط', 'Wrong code'], NO_CODE: ['اعمل كود للخزنة الأول', 'Set a safe code first'],
    OWN_CITY: ['ماينفعش تسرق مدينتك', 'You cannot rob your own city'], CITY_COOLDOWN: ['البنك ده اتسرق من شوية — استنى 12 ساعة', 'This bank was robbed lately — wait 12 hours'], MY_COOLDOWN: ['انت سرقت من شوية — استنى 6 ساعات', 'You robbed lately — wait 6 hours'],
    TOO_SLOW: ['خلص الوقت! 30 ثانية بس', 'Time is up! 30 seconds only'], TYPO: ['في غلطة في الكتابة', 'There is a typo'], BUSY: ['واحدة من المدينتين في حرب أو عندها طلب حرب', 'One of the cities already has a war'],
    SAME_SIDE: ['دي مدينتك', 'That is your city'], NOT_NOW: ['الحرب مش شغالة دلوقتي', 'The war is not on now'], NOT_YOUR_WAR: ['الحرب دي مش بتاعة مدينتك', 'Not your city\'s war'],
    YOU_RUN_IT: ['انت اللي بتحكم — مش هتعمل انقلاب على نفسك 😄', 'You rule it — no coup against yourself 😄'], COOLDOWN: ['استنى شوية قبل انقلاب تاني', 'Wait before another coup'], ALREADY: ['في واحد شغال دلوقتي', 'One is already on'],
    NEED_10_TANKS_500: ['الحصار محتاج 10 دبابات و500 في الخزينة', 'A siege needs 10 tanks and 500 in the treasury'], NO_NUKE: ['معندكش قنبلة', 'You have no bomb'], NO_SIEGE: ['مدينتك مش محاصرة', 'Your city is not under siege'],
    DAYS_2_TO_5: ['الحرب بتتعلن قبلها من 2 لـ 5 أيام', 'Wars are announced 2–5 days before'], MAX: ['وصلت لأعلى مستوى', 'Highest level already'], NO_CITY: ['انت مش في مدينة', 'You are not in a city'] };
  function errText(e) { var m = String(e && (e.message || e.code) || e || ''); for (var k in ERR) if (m.indexOf(k) >= 0) return T(ERR[k][0], ERR[k][1]); if (/42883|does not exist|Could not find/.test(m)) return T('جزء السيرفر لسه ما اتركبش', 'The server part is not installed yet'); return T('حصلت مشكلة — جرّب تاني', 'Something went wrong — try again'); }
  var noteT = 0; function note(s) { var n = $('note'); n.textContent = s; n.hidden = false; clearTimeout(noteT); noteT = setTimeout(function () { n.hidden = true; }, 3200); }
  function rpc(fn, args) { if (!sb) return Promise.reject(new Error('offline')); return sb.rpc(fn, args || {}).then(function (r) { if (r.error) throw r.error; return r.data; }); }
  function act(fn, args, ok) { return rpc(fn, args).then(function (d) { if (ok) note(typeof ok === 'function' ? ok(d) : ok); return refresh().then(function () { return d; }); }).catch(function (e) { note(errText(e)); throw e; }); }
  function fmt(n) { return (n || 0).toLocaleString(EN ? 'en' : 'ar-EG'); }
  function when(t) { try { return new Date(t).toLocaleString(EN ? 'en-GB' : 'ar-EG', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch (e) { return t; } }
  var TER = { sea: '🌊', desert: '🏜️', mountain: '⛰️', land: '🌾', snow: '❄️', forest: '🌲' };

  // example cities, only while the server part is missing
  function demo() {
    var names = ['مدينة النيل', 'مدينة الصحرا', 'مدينة البحر', 'مدينة الجبل', 'مدينة النور', 'مدينة الغابة', 'مدينة الريح', 'مدينة النار', 'مدينة التلج', 'مدينة النجوم'], ter = ['sea', 'desert', 'sea', 'mountain', 'land', 'forest', 'land', 'land', 'snow', 'land'];
    return names.map(function (n, i) { return { id: i + 1, name: n, owner: '', is_main: true, terrain: ter[i], members: 4 + (i * 7) % 20, cap: 25, soldiers: 20 + i * 9, tanks: (i * 13) % 60, army_lvl: 1 + i % 3, power: 60 + i * 55, occupied_by: i === 6 ? names[0] : null, sieged_by: i === 3 ? names[7] : null, food: 1500, treasury: 0, has_nuke: false, at_war: false }; });
  }

  function refresh() {
    if (!sb) { S.demo = true; S.cities = demo(); paint(); return Promise.resolve(); }
    return sb.auth.getSession().then(function (s) {
      S.login = !!(s.data && s.data.session);
      return rpc('city_list2').then(function (c) {
        S.demo = false; S.cities = c || [];
        if (!S.login) return;
        return Promise.all([rpc('city_mine').catch(function () { return []; }), rpc('war_now').catch(function () { return []; }), rpc('coup_now').catch(function () { return []; })])
          .then(function (r) { S.mine = (r[0] || [])[0] || null; S.wars = r[1] || []; S.coup = (r[2] || [])[0] || null; });
      }).then(function () { return rpc('city_events').then(function (e) { S.events = e || []; }).catch(function () {}); })
        .catch(function () { S.demo = true; S.cities = demo(); });
    }).then(paint);
  }

  // ---------- painting ----------
  var tab = 'mine';
  function paint() {
    if (window.CityWorld && S.cities.length) CityWorld.setCities(S.cities);
    $('cBank').textContent = '🏦 ' + (S.mine ? fmt(S.mine.coins) : '—'); $('cSafe').textContent = '🔐 ' + (S.mine ? fmt(S.mine.safe) : '—');
    paintMine(); paintCities(); paintWar(); paintSafe(); paintHeist(); paintCoup(); paintNews();
    autoPlay();
  }
  function warnBox() {
    if (S.demo) return '<div class="card" style="border:2px dashed #f59e0b"><b>⚠️ ' + T('دي مدن تجربة', 'These are example cities') + '</b><div class="mute">' + T('جزء السيرفر بتاع المدن والحروب لسه ما اتركبش، فده شكل الخريطة والحركات بس. أول ما يتركب، الأرقام هتبقى حقيقية.', 'The server part for cities and wars is not installed yet, so this shows only the map and the animations. Once installed the numbers are real.') + '</div><div class="row" style="margin-top:8px"><button class="b" data-demo="nuke">☢️ ' + T('جرّب القنبلة', 'Try the bomb') + '</button><button class="b" data-demo="tsunami">🌊 ' + T('تسونامي', 'Tsunami') + '</button><button class="b" data-demo="war">⚔️ ' + T('حرب', 'War') + '</button><button class="b" data-demo="wildfire">🔥 ' + T('حريق', 'Wildfire') + '</button></div></div>';
    if (!S.login) return '<div class="card"><b>🔑 ' + T('سجّل دخول عشان تدخل مدينة', 'Sign in to join a city') + '</b></div>';
    return '';
  }
  function paintMine() {
    var p = $('p-mine'), m = S.mine;
    if (!m) { p.innerHTML = warnBox() + '<div class="card"><h3>🏙️ ' + T('انت لسه مش في مدينة', 'You are not in a city yet') + '</h3><div class="mute">' + T('اختار مدينة من «المدن» (كل مدينة 25 لاعب، والحاكم يقدر يوسّعها لـ 50)، أو اعمل مدينتك بـ 100 عملة.', 'Pick a city in "Cities" (25 players each, the ruler can open it to 50), or make your own for 100 coins.') + '</div><div class="row" style="margin-top:10px"><input id="newName" maxlength="24" placeholder="' + T('اسم مدينتك', 'Your city\'s name') + '"><button class="b p" id="mkCity">🏗️ ' + T('اعمل مدينتي (100)', 'Make my city (100)') + '</button></div></div>'; bind(); return; }
    var c = S.cities.find(function (x) { return x.id === m.id; }) || {};
    var h = warnBox() + '<div class="card"><h3>' + (TER[c.terrain] || '🏙️') + ' ' + esc(m.name) + (m.i_run ? ' · 👑 ' + T('انت الحاكم', 'You rule it') : '') + '</h3>' +
      '<div class="mute">' + T('الحاكم: ', 'Ruler: ') + esc(m.owner || '—') + (m.occupied_by ? ' · 🏴 ' + T('محتلة من ', 'occupied by ') + esc(m.occupied_by) : '') + (c.sieged_by ? ' · ⛓️ ' + T('محاصرة من ', 'under siege by ') + esc(c.sieged_by) + T(' لحد ', ' until ') + when(c.siege_until) : '') + '</div>' +
      '<div class="stat" style="margin-top:10px"><div><b>' + fmt(m.members) + '/' + m.cap + '</b><span>' + T('لاعيبة', 'players') + '</span></div><div><b>' + fmt(m.treasury) + '</b><span>' + T('خزينة المدينة', 'treasury') + '</span></div><div><b>' + fmt(m.soldiers) + '</b><span>' + T('عساكر', 'soldiers') + '</span></div><div><b>' + fmt(c.tanks) + '</b><span>' + T('دبابات', 'tanks') + '</span></div><div><b>' + m.army_lvl + '</b><span>' + T('مستوى الجيش', 'army level') + '</span></div><div><b>' + fmt(m.power) + '</b><span>⚔️ ' + T('القوة', 'power') + '</span></div><div><b>' + fmt(c.food) + '</b><span>🍞 ' + T('أكل', 'food') + '</span></div><div><b>' + (c.has_nuke ? '☢️' : '—') + '</b><span>' + T('قنبلة', 'bomb') + '</span></div></div>' +
      '<div class="row" style="margin-top:10px"><input id="don" type="number" min="1" placeholder="' + T('كام عملة', 'How many coins') + '"><button class="b g" id="donB">🤝 ' + T('ادعم مدينتك', 'Give to your city') + '</button></div></div>';
    if (m.i_run) h += '<div class="card"><h3>👑 ' + T('حكم المدينة', 'Running the city') + '</h3><div class="mute">' + T('بتصرف من خزينة المدينة.', 'Paid from the city treasury.') + '</div><div class="row" style="margin-top:8px">' +
      '<button class="b" data-buy="soldiers" data-n="10">🪖 +10 ' + T('عساكر', 'soldiers') + ' (200)</button><button class="b" data-buy="tanks" data-n="1">🛡️ +1 ' + T('دبابة', 'tank') + ' (150)</button>' +
      '<button class="b" data-buy="level" data-n="1">⭐ ' + T('مستوى الجيش', 'Army level') + ' (' + 500 * m.army_lvl + ')</button><button class="b" data-buy="food" data-n="500">🍞 +1000 ' + T('أكل', 'food') + ' (500)</button>' +
      '<button class="b" data-buy="places" data-n="1">🏘️ +5 ' + T('أماكن', 'places') + ' (300)</button><button class="b r" data-buy="nuke" data-n="1">☢️ ' + T('قنبلة نووية', 'Nuclear bomb') + ' (20,000)</button></div>' +
      (c.sieged_by ? '<button class="b p" id="breakS" style="width:100%;margin-top:8px">💥 ' + T('اكسر الحصار بالدبابات', 'Break the siege with your tanks') + '</button>' : '') + '</div>';
    p.innerHTML = h; bind();
  }
  function paintCities() {
    var p = $('p-cities'), m = S.mine, run = m && m.i_run;
    var h = warnBox() + '<div class="card"><h3>🗺️ ' + T('كل المدن', 'All cities') + '</h3>';
    S.cities.forEach(function (c) {
      var mineC = m && m.id === c.id;
      h += '<div class="city"><div style="font-size:26px">' + (TER[c.terrain] || '🏙️') + '</div><div class="n"><b>' + esc(c.name) + (c.is_main ? ' ⭐' : '') + (mineC ? ' · ' + T('مدينتك', 'yours') : '') + '</b><span class="mute">👑 ' + esc(c.owner || T('من غير حاكم', 'no ruler')) + ' · 👥 ' + c.members + '/' + c.cap + ' · ⚔️ ' + fmt(c.power) + (c.occupied_by ? ' · 🏴 ' + esc(c.occupied_by) : '') + (c.sieged_by ? ' · ⛓️ ' + esc(c.sieged_by) : '') + (c.at_war ? ' · 🔥 ' + T('في حرب', 'at war') : '') + '</span></div>' +
        '<button class="b" data-look="' + c.id + '">👀</button>' + (!mineC && S.login && !S.demo ? '<button class="b" data-join="' + c.id + '">' + T('ادخل', 'Join') + '</button>' : '') +
        (run && !mineC ? '<button class="b r" data-war="' + c.id + '">⚔️</button><button class="b" data-siege="' + c.id + '">⛓️</button>' : '') + '</div>';
    });
    h += '</div>';
    if (run) h += '<div class="card mute">⚔️ ' + T('حرب: بتتعلن قبلها من 2 لـ 5 أيام، وكل اللاعيبة بيجيلهم إشعار. ⛓️ حصار: محتاج 10 دبابات و500، و12 ساعة مفيش أكل داخل المدينة — لو الأكل خلص الناس بتقوم على الحاكم.', 'War: announced 2–5 days before, every player gets a notification. ⛓️ Siege: needs 10 tanks and 500; for 12 hours no food gets in — if the food runs out the people rise against their ruler.') + '</div>';
    if (run && (S.cities.find(function (x) { return x.id === m.id; }) || {}).has_nuke) h += '<div class="card"><h3>☢️ ' + T('القنبلة النووية', 'The nuclear bomb') + '</h3><div class="row"><select id="nukeT">' + S.cities.filter(function (c) { return c.id !== m.id; }).map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('') + '</select><button class="b r" id="nukeB">☢️ ' + T('اضرب', 'Launch') + '</button></div><div class="mute">' + T('بتمسح 90% من جيشهم ونص أكلهم ونص خزينتهم. قنبلة واحدة كل سنة مدينة (شهرين).', 'Wipes 90% of their army, half their food and half their treasury. One bomb per city year (two months).') + '</div></div>';
    p.innerHTML = h; bind();
  }
  function paintWar() {
    var p = $('p-war'), h = warnBox(), now = Date.now();
    if (!S.wars.length) h += '<div class="card mute">' + T('مفيش حروب دلوقتي.', 'No wars right now.') + '</div>';
    S.wars.forEach(function (w) {
      var s = Date.parse(w.starts_at), e = Date.parse(w.ends_at), live = w.status === 'on' && now >= s && now < e;
      h += '<div class="card"><h3>⚔️ ' + esc(w.a_name) + ' × ' + esc(w.b_name) + '</h3>';
      if (w.status === 'asked') h += '<div class="mute">' + T('طلب حرب — مستني رد ', 'War asked — waiting for ') + esc(w.b_name) + '</div>' + (w.i_answer ? '<div class="row" style="margin-top:8px"><button class="b r" data-ans="' + w.id + '" data-yes="1">⚔️ ' + T('موافق — يلا حرب', 'Yes — war') + '</button><button class="b" data-ans="' + w.id + '" data-yes="0">🕊️ ' + T('لأ', 'No') + '</button></div>' : '');
      else if (w.status === 'on' && now < s) h += '<div class="mute">📅 ' + T('الحرب هتبدأ ', 'The war starts ') + when(s) + ' · ' + T('20 دقيقة', '20 minutes') + '</div><div class="timer" data-cd="' + s + '"></div>';
      else if (live) h += '<div class="stat"><div><b>' + fmt(w.a_pts + w.a_power) + '</b><span>' + esc(w.a_name) + '</span></div><div><b>' + fmt(w.b_pts + w.b_power) + '</b><span>' + esc(w.b_name) + '</span></div></div><div class="timer" data-cd="' + e + '"></div>' + (w.my_side ? '<canvas id="battle" data-war="' + w.id + '"></canvas><div class="mute">' + T('دوس على عساكر العدو! كل ضربة بتزوّد قوة مدينتك.', 'Tap the enemy soldiers! Every hit adds to your city\'s power.') + '</div>' : '');
      else if (w.status === 'on' && now >= e) h += '<button class="b p" data-end="' + w.id + '">🏁 ' + T('شوف مين كسب', 'See who won') + '</button>';
      else if (w.status === 'done') h += '<div class="mute">' + (w.winner ? '🏆 ' + T('كسبت ', 'Won: ') + esc(w.winner === w.a ? w.a_name : w.b_name) + ' · ' + T('خدت ', 'took ') + fmt(w.loot) + T(' عملة واحتلت التانية', ' coins and occupied the other') : T('تعادل', 'A draw')) + '</div>';
      h += '</div>';
    });
    p.innerHTML = h; bind(); battle();
  }
  function paintSafe() {
    var p = $('p-safe'), m = S.mine;
    p.innerHTML = warnBox() + '<div class="card"><h3>🔐 ' + T('الخزنة اللي في بيتك', 'The safe in your house') + '</h3><div class="mute">' + T('الفلوس اللي في البنك ممكن تتسرق (حرب أو سرقة بنك). اللي في الخزنة محدش يقدر ياخدها — بتتقفل بكود سري انت بس اللي تعرفه. 5 محاولات غلط = الخزنة تتقفل 10 دقايق.', 'Money in the bank can be stolen (a war or a bank heist). Money in your safe cannot — it is locked with a secret code only you know. 5 wrong tries lock it for 10 minutes.') + '</div>' +
      '<div class="stat" style="margin:10px 0"><div><b>' + (m ? fmt(m.coins) : '—') + '</b><span>🏦 ' + T('في البنك', 'in the bank') + '</span></div><div><b>' + (m ? fmt(m.safe) : '—') + '</b><span>🔐 ' + T('في الخزنة', 'in the safe') + '</span></div></div>' +
      (m && !m.has_code ? '<div class="row"><input id="sNew" inputmode="numeric" maxlength="8" placeholder="' + T('كود جديد (4–8 أرقام)', 'New code (4–8 digits)') + '"><button class="b p" id="sSet">🔑 ' + T('اعمل الكود', 'Set the code') + '</button></div>' :
        '<div class="row"><input id="sAmt" type="number" min="1" placeholder="' + T('كام', 'How much') + '"><button class="b g" id="sPut">⬇️ ' + T('حط في الخزنة', 'Put in') + '</button></div><div class="row" style="margin-top:8px"><input id="sCode" inputmode="numeric" maxlength="8" type="password" placeholder="' + T('الكود', 'Code') + '"><button class="b" id="sTake">⬆️ ' + T('طلّع للبنك', 'Take out') + '</button></div><details style="margin-top:8px"><summary class="mute">' + T('غيّر الكود', 'Change the code') + '</summary><div class="row" style="margin-top:6px"><input id="sOld" inputmode="numeric" type="password" maxlength="8" placeholder="' + T('القديم', 'Old') + '"><input id="sNew" inputmode="numeric" maxlength="8" placeholder="' + T('الجديد', 'New') + '"><button class="b" id="sSet">🔑</button></div></details>') + '</div>';
    bind();
  }
  var H = null;   // the heist in progress
  function paintHeist() {
    var p = $('p-heist');
    if (H) return;
    p.innerHTML = warnBox() + '<div class="card"><h3>🏦 ' + T('سرقة البنك', 'Bank heist') + '</h3><div class="mute">' + T('هتظهرلك 200 حرف. لازم تكتبهم صح في 30 ثانية. لو نجحت بتاخد نص فلوس البنك بتاعة لاعيبة المدينة دي — النص بس، والنص التاني بيتحمى للأبد (حتى لو سرقتهم تاني، مش هتاخد غير نص الفلوس الجديدة اللي كسبوها بعد كده). اللي في الخزن محدش يقدر يلمسه. ممنوع اللصق، والكتابة الأسرع من البني آدم بتتلغي. كل مدينة تتسرق مرة كل 12 ساعة، وانت تسرق مرة كل 6 ساعات.', 'You get 200 letters. Type them right in 30 seconds. Win and you take half the bank money of that city\'s players — only half: the other half is protected for good (rob them again and you only get half of what they earned since). Safes are untouchable. No pasting, and typing faster than a human is void. A city can be robbed once every 12 hours, you once every 6 hours.') + '</div>' +
      '<div class="row" style="margin-top:10px"><select id="hCity">' + S.cities.filter(function (c) { return !S.mine || c.id !== S.mine.id; }).map(function (c) { return '<option value="' + c.id + '">' + esc(c.name) + '</option>'; }).join('') + '</select><button class="b p" id="hGo">🕶️ ' + T('ابدأ', 'Start') + '</button></div></div>';
    bind();
  }
  function heistRun(d) {
    H = { id: d.id, txt: d.txt, t0: Date.now() };
    var p = $('p-heist');
    p.innerHTML = '<div class="card"><div class="timer" id="hT">30</div><div class="mute">💰 ' + T('تقدر تاخد لحد: ', 'You can take up to: ') + fmt(d.bank) + '</div><div id="heistTxt"></div><input id="heistIn" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" dir="rtl"><button class="b p" id="hDone" style="width:100%;margin-top:8px">✅ ' + T('خلصت', 'Done') + '</button></div>';
    var inp = $('heistIn'), box = $('heistTxt');
    var draw = function () { var v = inp.value, h = ''; for (var i = 0; i < H.txt.length; i++) { var ch = esc(H.txt[i]); h += i < v.length ? (v[i] === H.txt[i] ? '<span class="ok">' + ch + '</span>' : '<span class="bad">' + ch + '</span>') : ch; } box.innerHTML = h; };
    var no = function (e) { e.preventDefault(); note(T('ممنوع اللصق 😄 — اكتب بإيدك', 'No pasting 😄 — type it')); };
    ['paste', 'drop', 'contextmenu', 'copy', 'cut'].forEach(function (k) { inp.addEventListener(k, no); box.addEventListener(k, no); });
    var prev = '';
    inp.addEventListener('beforeinput', function (e) { if (/^insertFrom|insertReplacementText/.test(e.inputType || '') || (e.data && e.data.length > 2)) no(e); });
    inp.oninput = function () { if (inp.value.length - prev.length > 2) { inp.value = prev; note(T('ممنوع اللصق 😄 — اكتب بإيدك', 'No pasting 😄 — type it')); } prev = inp.value; draw(); if (inp.value === H.txt) finish(); };
    draw(); inp.focus();
    var tm = setInterval(function () { if (!H) return clearInterval(tm); var left = 30 - Math.floor((Date.now() - H.t0) / 1000); $('hT').textContent = Math.max(0, left); if (left <= 0) { clearInterval(tm); finish(); } }, 250);
    $('hDone').onclick = finish;
    function finish() {
      if (!H || H.sent) return; H.sent = 1; clearInterval(tm);
      rpc('heist_finish', { p_id: H.id, p_typed: inp.value }).then(function (loot) { var bad = { '-1': ERR.TOO_SLOW, '-2': ERR.TYPO, '-3': ['كتبت أسرع من أي بني آدم — السرقة اتلغت 🤖', 'Faster than any human — the heist is void 🤖'], '-4': ERR.CITY_COOLDOWN }[loot]; note(bad ? '❌ ' + T(bad[0], bad[1]) : '💰 ' + T('نجحت! خدت ', 'You did it! You took ') + fmt(loot)); }).catch(function (e) { note(errText(e)); })
        .then(function () { H = null; refresh(); });
    }
  }
  function paintCoup() {
    var p = $('p-coup'), m = S.mine, k = S.coup;
    var h = warnBox() + '<div class="card"><h3>✊ ' + T('الانقلاب', 'Coup') + '</h3><div class="mute">' + T('لو الحاكم زعّل الناس، أي حد في المدينة يبدأ انقلاب. لو نص المدينة (3 على الأقل) وافقوا في 24 ساعة، الحاكم يمشي واللي بدأ الانقلاب يحكم. ولو المدينة محتلة، الانقلاب بيحررها. ولو المدينة محاصرة والأكل خلص، الناس بتقوم على الحاكم لوحدها.', 'If the ruler upsets people, anyone in the city can start a coup. If half the city (at least 3) agrees within 24 hours, the ruler is out and the one who started it rules. In an occupied city a coup frees it. Under siege with no food, the people rise up by themselves.') + '</div>';
    if (k) h += '<div class="stat" style="margin:10px 0"><div><b>' + k.votes + '/' + k.need + '</b><span>' + T('موافقين', 'agree') + '</span></div><div><b>' + esc(k.leader) + '</b><span>' + T('قايد الانقلاب', 'leader') + '</span></div></div>' + (k.i_voted ? '<div class="mute">✅ ' + T('انت وافقت', 'You agreed') + '</div>' : '<button class="b r" id="cVote" style="width:100%">✊ ' + T('أنا معاكم', 'I am with you') + '</button>');
    else if (m && !m.i_run) h += '<button class="b r" id="cStart" style="width:100%;margin-top:10px">✊ ' + T('ابدأ انقلاب على ', 'Start a coup against ') + esc(m.owner || '') + '</button>';
    else if (m && m.i_run) h += '<div class="mute" style="margin-top:8px">👑 ' + T('انت الحاكم — خلّي الناس مبسوطة 😉', 'You rule — keep people happy 😉') + '</div>';
    p.innerHTML = h + '</div>'; bind();
  }
  var KIND = { tsunami: ['🌊 تسونامي', '🌊 Tsunami'], sandstorm: ['🏜️ عاصفة رملية', '🏜️ Sandstorm'], earthquake: ['🌋 زلزال', '🌋 Earthquake'], blizzard: ['❄️ عاصفة تلج', '❄️ Blizzard'], wildfire: ['🔥 حريق', '🔥 Wildfire'],
    revolt: ['✊ الناس قامت على الحاكم', '✊ The people rose against the ruler'], siege: ['⛓️ حصار', '⛓️ Siege'], siege_broken: ['💥 الحصار اتكسر', '💥 Siege broken'], nuke: ['☢️ قنبلة نووية', '☢️ Nuclear bomb'], war_set: ['⚔️ حرب اتعلنت', '⚔️ War announced'] };
  function paintNews() {
    var p = $('p-news'), h = warnBox() + '<div class="card"><h3>📰 ' + T('اللي حصل', 'What happened') + '</h3><div class="mute">' + T('سنة المدينة = شهرين. كل سنة بتحصل كارثة واحدة لكل مدينة حسب مكانها: تسونامي للبحر، عاصفة رملية للصحرا، زلزال للجبل، عاصفة تلج للتلج، وحريق للباقي.', 'A city year = two months. Every year each city gets one disaster by where it is: tsunami by the sea, sandstorm in the desert, earthquake in the mountains, blizzard in the snow, wildfire elsewhere.') + '</div>';
    if (!S.events.length) h += '<div class="mute" style="margin-top:8px">' + T('لسه مفيش أحداث.', 'Nothing yet.') + '</div>';
    S.events.forEach(function (e, i) { var k = KIND[e.kind] || [e.kind, e.kind], extra = e.kind === 'war_set' ? ' — ' + esc(e.info.a) + ' × ' + esc(e.info.b) + ' · ' + when(e.info.at) : e.kind === 'revolt' ? ' — ' + esc(e.info.old || '') + ' ⟶ ' + esc(e.info.new || '') : e.info && e.info.by ? ' — ' + esc(e.info.by) : '';
      h += '<div class="ev"><span><b>' + k[EN ? 1 : 0] + '</b> · ' + esc(e.city) + extra + '<br><small class="mute">' + when(e.at) + '</small></span><button class="b" data-ev="' + i + '">▶️</button></div>'; });
    p.innerHTML = h + '</div>'; bind();
  }
  function cityId(name) { var c = S.cities.find(function (x) { return x.name === name; }); return c && c.id; }
  function playEvent(e) {
    if (!window.CityWorld) return; var id = cityId(e.city); if (!id) return;
    CityWorld.focus(id);
    if (e.kind === 'nuke') CityWorld.nuke(id);
    else if (e.kind === 'war_set') { var a = cityId(e.info.a), b = cityId(e.info.b); if (a && b) { CityWorld.overview(); CityWorld.war(a, b); } }
    else if (KIND[e.kind] && ['siege', 'siege_broken'].indexOf(e.kind) < 0) CityWorld.disaster(id, e.kind);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  var played = {};
  function autoPlay() {   // something big happened in the last 10 minutes: play it once
    var e = S.events.find(function (x) { return Date.now() - Date.parse(x.at) < 6e5 && ['nuke', 'tsunami', 'earthquake', 'sandstorm', 'blizzard', 'wildfire', 'revolt'].indexOf(x.kind) >= 0; });
    if (!e) return; var k = e.city + e.at; if (played[k]) return; played[k] = 1; setTimeout(function () { playEvent(e); }, 1200);
  }

  // ---------- the battle (during a live war) ----------
  var BT = null;
  function battle() {
    var cv = document.getElementById('battle'); if (BT) { BT.stop = 1; BT = null; } if (!cv) return;
    var war = +cv.getAttribute('data-war'), g = cv.getContext('2d'), W, H2, hits = 0, sent = 0, foes = [], fx = [], last = performance.now();
    function size() { W = cv.clientWidth; H2 = cv.clientHeight; cv.width = W * 2; cv.height = H2 * 2; g.setTransform(2, 0, 0, 2, 0, 0); } size();
    BT = { stop: 0 };
    var me = BT;
    cv.onpointerdown = function (e) { var r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top; for (var i = foes.length - 1; i >= 0; i--) { var f = foes[i]; if (Math.hypot(f.x - x, f.y - y) < 26) { foes.splice(i, 1); hits++; fx.push({ x: x, y: y, t: 0 }); try { navigator.vibrate && navigator.vibrate(15); } catch (er) {} return; } } };
    var send = setInterval(function () { if (me.stop) return clearInterval(send); if (hits > sent) { var n = Math.min(3, hits - sent); sent += n; rpc('war_hit', { p_war: war, p_n: n }).catch(function () {}); } }, 2600);
    (function frame(now) {
      if (me.stop || !cv.isConnected) return; var dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (Math.random() < dt * 2.2) foes.push({ x: W + 20, y: 60 + Math.random() * (H2 - 90), v: 40 + Math.random() * 60, k: Math.random() < 0.2 ? 'tank' : 'man' });
      g.clearRect(0, 0, W, H2); g.fillStyle = '#3f6212'; g.fillRect(0, H2 * 0.25, W, H2);
      foes.forEach(function (f) { f.x -= f.v * dt; g.font = (f.k === 'tank' ? 34 : 28) + 'px system-ui'; g.textAlign = 'center'; g.fillText(f.k === 'tank' ? '🛡️' : '🪖', f.x, f.y); });
      foes = foes.filter(function (f) { return f.x > -30; });
      fx.forEach(function (f) { f.t += dt; g.globalAlpha = 1 - f.t / 0.5; g.font = '30px system-ui'; g.fillText('💥', f.x, f.y - f.t * 30); g.globalAlpha = 1; }); fx = fx.filter(function (f) { return f.t < 0.5; });
      g.fillStyle = '#fff'; g.font = '900 18px system-ui'; g.textAlign = 'left'; g.fillText('💥 ' + hits, 10, 24);
      requestAnimationFrame(frame);
    })(last);
  }

  // ---------- buttons ----------
  function val(id) { var e = $(id); return e ? e.value.trim() : ''; }
  function bind() {
    document.querySelectorAll('[data-demo]').forEach(function (b) { b.onclick = function () { var k = b.getAttribute('data-demo'); if (!window.CityWorld) return; window.scrollTo({ top: 0, behavior: 'smooth' }); if (k === 'nuke') { CityWorld.focus(8); CityWorld.nuke(8); } else if (k === 'war') { CityWorld.overview(); CityWorld.war(1, 4); } else if (k === 'tsunami') { CityWorld.focus(3); CityWorld.disaster(3, 'tsunami'); } else { CityWorld.focus(6); CityWorld.disaster(6, k); } }; });
    var mk = $('mkCity'); if (mk) mk.onclick = function () { var n = val('newName'); if (n.length < 2) return note(T('اكتب اسم المدينة', 'Write the city name')); act('city_create', { p_name: n }, T('مدينتك اتعملت! 🏗️', 'Your city is made! 🏗️')); };
    var dn = $('donB'); if (dn) dn.onclick = function () { var n = parseInt(val('don'), 10); if (!(n > 0)) return; act('city_donate', { p_amount: n }, T('شكراً! المدينة اتدعمت 🤝', 'Thanks! 🤝')); };
    document.querySelectorAll('[data-buy]').forEach(function (b) { b.onclick = function () { var w = b.getAttribute('data-buy'); if (w === 'nuke' && !confirm(T('تشتري قنبلة نووية بـ 20,000 من خزينة المدينة؟', 'Buy a nuclear bomb for 20,000 from the city treasury?'))) return; act('city_spend2', { p_what: w, p_n: +b.getAttribute('data-n') }, '✅'); }; });
    var bs = $('breakS'); if (bs) bs.onclick = function () { act('city_break_siege', {}, function (r) { return r === 'won' ? T('💥 الحصار اتكسر!', '💥 The siege is broken!') : T('خسرنا المعركة — الدبابات قلّت', 'We lost the fight — fewer tanks now'); }); };
    document.querySelectorAll('[data-look]').forEach(function (b) { b.onclick = function () { if (window.CityWorld) { CityWorld.focus(+b.getAttribute('data-look')); window.scrollTo({ top: 0, behavior: 'smooth' }); } }; });
    document.querySelectorAll('[data-join]').forEach(function (b) { b.onclick = function () { act('city_join', { p_city: +b.getAttribute('data-join') }, T('دخلت المدينة ✓', 'You joined ✓')); }; });
    document.querySelectorAll('[data-war]').forEach(function (b) { b.onclick = function () {
      var d = parseInt(prompt(T('الحرب تبدأ بعد كام يوم؟ (من 2 لـ 5) — كل اللاعيبة هيجيلهم إشعار', 'Start the war in how many days? (2 to 5) — every player gets a notification'), '3'), 10);
      if (!(d >= 2 && d <= 5)) return; act('war_ask', { p_city: +b.getAttribute('data-war'), p_days: d }, T('طلب الحرب اتبعت ⚔️', 'War asked ⚔️')); }; });
    document.querySelectorAll('[data-siege]').forEach(function (b) { b.onclick = function () { if (confirm(T('تحاصر المدينة دي 12 ساعة؟ (10 دبابات + 500)', 'Siege this city for 12 hours? (10 tanks + 500)'))) act('city_siege', { p_city: +b.getAttribute('data-siege') }, '⛓️'); }; });
    var nb = $('nukeB'); if (nb) nb.onclick = function () { var t = +val('nukeT'); if (!confirm(T('متأكد؟ مفيش رجوع.', 'Sure? There is no undo.'))) return; act('city_nuke', { p_city: t }, '☢️').then(function () { if (window.CityWorld) { window.scrollTo({ top: 0, behavior: 'smooth' }); CityWorld.focus(t); CityWorld.nuke(t); } }).catch(function () {}); };
    document.querySelectorAll('[data-ans]').forEach(function (b) { b.onclick = function () { act('war_answer', { p_war: +b.getAttribute('data-ans'), p_yes: b.getAttribute('data-yes') === '1' }, '✅'); }; });
    document.querySelectorAll('[data-end]').forEach(function (b) { b.onclick = function () { act('war_end', { p_war: +b.getAttribute('data-end') }, '🏁'); }; });
    var ss = $('sSet'); if (ss) ss.onclick = function () { act('safe_code', { p_old: val('sOld') || null, p_new: val('sNew') }, T('الكود اتحفظ 🔑 — متنساهوش!', 'Code saved 🔑 — do not forget it!')); };
    var sp = $('sPut'); if (sp) sp.onclick = function () { var n = parseInt(val('sAmt'), 10); if (n > 0) act('safe_put', { p_amount: n }, T('اتحطت في الخزنة 🔐', 'In the safe 🔐')); };
    var st = $('sTake'); if (st) st.onclick = function () { var n = parseInt(val('sAmt'), 10); if (!(n > 0)) return; rpc('safe_take', { p_amount: n, p_code: val('sCode') }).then(function (r) { var x = (r || [])[0] || {}; note(x.res === 'ok' ? T('طلعت للبنك ✓', 'Moved to the bank ✓') : x.res === 'locked' ? T('الخزنة مقفولة 10 دقايق', 'The safe is locked for 10 minutes') : x.res === 'wrong' ? T('الكود غلط', 'Wrong code') : T('مفيش كده في الخزنة', 'Not that much in the safe')); refresh(); }).catch(function (e) { note(errText(e)); }); };
    var hg = $('hGo'); if (hg) hg.onclick = function () { rpc('heist_start', { p_city: +val('hCity') }).then(function (r) { var d = (r || [])[0]; if (d) heistRun(d); }).catch(function (e) { note(errText(e)); }); };
    var cs = $('cStart'); if (cs) cs.onclick = function () { if (confirm(T('تبدأ انقلاب؟', 'Start a coup?'))) act('coup_start', {}, '✊'); };
    var cvb = $('cVote'); if (cvb) cvb.onclick = function () { act('coup_vote', { p_coup: S.coup.id }, function (r) { return r === 'won' ? T('✊ الانقلاب نجح!', '✊ The coup won!') : '✊ ' + r; }); };
    document.querySelectorAll('[data-ev]').forEach(function (b) { b.onclick = function () { playEvent(S.events[+b.getAttribute('data-ev')]); }; });
  }
  // countdowns
  setInterval(function () { document.querySelectorAll('[data-cd]').forEach(function (e) { var s = Math.max(0, Math.floor((+e.getAttribute('data-cd') - Date.now()) / 1000)); var d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60; e.textContent = (d ? d + T(' يوم ', 'd ') : '') + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }); }, 1000);
  $('tabs').onclick = function (e) { var b = e.target.closest('button'); if (!b) return; tab = b.getAttribute('data-p'); [].forEach.call($('tabs').children, function (x) { x.classList.toggle('on', x === b); }); ['mine', 'cities', 'war', 'safe', 'heist', 'coup', 'news'].forEach(function (k) { $('p-' + k).hidden = k !== tab; }); };
  if (EN) { document.documentElement.dir = 'ltr'; document.documentElement.lang = 'en'; $('mapHint').textContent = 'Drag to turn · tap a city'; document.title = 'City Hall · DINOSPEAR'; [].forEach.call(document.querySelectorAll('[data-t=title]'), function (e) { e.textContent = 'City Hall'; }); var L = ['🏙️ My city', '🗺️ Cities', '⚔️ War', '🔐 Safe', '🏦 Bank heist', '✊ Coup', '📰 News']; [].forEach.call($('tabs').children, function (b, i) { b.textContent = L[i]; }); }
  // the 3D map loads as a module; wait for it
  (function waitMap(n) { if (window.CityWorld) { CityWorld.init($('map'), function (id) { CityWorld.focus(id); var c = S.cities.find(function (x) { return x.id === id; }); if (c) note((TER[c.terrain] || '') + ' ' + c.name + ' · ⚔️ ' + fmt(c.power) + ' · 👥 ' + c.members); }); if (S.cities.length) CityWorld.setCities(S.cities); } else if (n < 200) setTimeout(function () { waitMap(n + 1); }, 50); })(0);
  refresh(); setInterval(function () { if (!document.hidden && !H) refresh(); }, 20000);
})();
