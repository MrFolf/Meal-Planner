const test = require('node:test'), assert = require('node:assert');
const Me = require('./me.js');

test('damaged data falls back to the usual', () => {
  const me = Me.clean({ profile: { name: 5, picture: 'javascript:x', goal: 'lots' }, settings: { theme: 'neon', accent: 'toString', home: 'constructor', hidden: 'about' }, cooked: ['nope', 3, '12 tuna-salad'] });
  assert.deepEqual(me, { profile: { name: '', picture: '', goal: 0 }, settings: { theme: '', accent: '', home: 'all', sort: 'menu', motion: true, hidden: [] }, cooked: ['12 tuna-salad'] });
  assert.deepEqual(Me.clean(null), Me.clean({}));
});
test('one thing changes at a time', () => {
  let me = Me.clean();
  me = Me.set(me, 'theme', 'plum'); me = Me.set(me, 'accent', 'neon'); me = Me.set(me, 'goal', '5'); me = Me.set(me, 'show-about', false); me = Me.set(me, 'motion', false); me = Me.set(me, 'cooked', 'x');
  assert.deepEqual([me.settings.theme, me.settings.accent, me.profile.goal, me.settings.hidden, me.settings.motion, me.cooked], ['plum', '', 5, ['about'], false, []]);
  assert.deepEqual(Me.set(me, 'show-about', true).settings.hidden, []);
});
test('a week starts on Monday', () => {
  const at = (...d) => +new Date(...d) + ' tuna-salad';
  const me = Me.clean({ cooked: [at(2026, 11, 27, 23), at(2026, 11, 28, 0), at(2026, 11, 31, 9)] });
  assert.equal(Me.thisWeek(me, new Date(2027, 0, 3, 22)), 2);
  assert.equal(Me.thisWeek(me, new Date(2027, 0, 4, 1)), 0);
});
test('a name is shown as text', () => {
  const me = Me.set(Me.clean(), 'name', '<img src=x>');
  assert.ok(!Me.drawProfile(me, [], [], () => '').includes('<img'));
});
