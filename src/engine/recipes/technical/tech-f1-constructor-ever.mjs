import { constructorAnswers } from './_helpers-constructors.mjs';

export default {
  id: 'tech-f1-constructor-ever',
  group: 'technical',
  series: 'F1',
  difficulty: 'mid',
  params: () => ({}),
  prompt: () => 'Name a chassis constructor that has entered the F1 World Championship (1950 to date)',
  explain: () => 'Every constructor in the Jolpica F1 constructors table.',
  resolve: (p, src) => constructorAnswers(src, 'constructors'),
};
