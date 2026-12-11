// Recipe registry: one index per group folder (see GROUPS in ../tracks.mjs).
// Research agents add recipe files inside their own group folder and list them
// in that folder's index.mjs. Nothing else needs editing.
import openWheel from './open-wheel/index.mjs';
import endurance from './endurance/index.mjs';
import gtTouring from './gt-touring/index.mjs';
import twoWheels from './two-wheels/index.mjs';
import rally from './rally/index.mjs';
import technical from './technical/index.mjs';
import simRacing from './sim-racing/index.mjs';
import tracksEvents from './tracks-events/index.mjs';

export const RECIPES_BY_GROUP = Object.freeze({
  'open-wheel': openWheel,
  endurance,
  'gt-touring': gtTouring,
  'two-wheels': twoWheels,
  rally,
  technical,
  'sim-racing': simRacing,
  'tracks-events': tracksEvents,
});

export const RECIPES = Object.freeze(Object.values(RECIPES_BY_GROUP).flat());

export default RECIPES;
