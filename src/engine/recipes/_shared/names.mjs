// Given-name normalisation map shared by the person-answer recipes (endurance, gt-touring,
// rally, two-wheels). Not answers: every form in a group is the same given name.
const NICKNAME_GROUPS = [
  ['Peter', 'Pete'], ['James', 'Jim', 'Jimmy'], ['Robert', 'Bob', 'Bobby'], ['William', 'Bill', 'Billy'],
  ['Michael', 'Mike', 'Mick'], ['Anthony', 'Tony'], ['Richard', 'Dick'], ['Joseph', 'Joe'],
  ['Thomas', 'Tom'], ['Alexander', 'Alex'], ['Kenneth', 'Ken'],
];
const NICKNAMES = new Map(NICKNAME_GROUPS.flatMap((g) => g.map((n) => [n, g.filter((x) => x !== n)])));

// Words that mark a team, company or event rather than a person ("Joe Gibbs Racing").
const NOT_PERSON = /\b(racing|team|motorsports?|sports?|engineering|competition|corse|cars|automobiles?|works|gmbh|ltd|inc|llc|grand|prix|rally|cup|trophy|circuit|speedway|raceway|series|championship)\b/i;

/** "Peter Geoghegan" -> ["Pete Geoghegan"]: the same person under the other forms of the
 *  first name. Only for person-like names: 2-4 words, no digits, no team/company words. */
export function nicknameAliases(name) {
  const s = String(name).replace(/\s*\([^)]*\)\s*$/, '').trim();
  const toks = s.split(/\s+/);
  if (toks.length < 2 || toks.length > 4 || /\d/.test(s) || NOT_PERSON.test(s)) return [];
  const rest = toks.slice(1).join(' ');
  return (NICKNAMES.get(toks[0]) ?? []).map((n) => `${n} ${rest}`);
}
