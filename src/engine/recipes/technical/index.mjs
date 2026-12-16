// Recipes for the technical group. Add one import per recipe file and list it below.
import f1EngineManufacturer from './tech-f1-engine-manufacturer.mjs';
import pistonEngineLayout from './tech-piston-engine-layout.mjs';
import safetyDevice from './tech-motorsport-safety-device.mjs';
import aeroDevice from './tech-aero-device.mjs';
import vehicleDynamics from './tech-vehicle-dynamics-concept.mjs';
import brakingTerm from './tech-braking-term.mjs';
import tyreType from './tech-tyre-type.mjs';
import suspensionTerm from './tech-suspension-term.mjs';
import f1EngineModel from './tech-f1-engine-model.mjs';
import constructorModern from './tech-f1-constructor-season.mjs';
import constructorClassic from './tech-f1-constructor-season-classic.mjs';

export default [
  f1EngineManufacturer, pistonEngineLayout, safetyDevice, aeroDevice, vehicleDynamics, brakingTerm,
  tyreType, suspensionTerm, f1EngineModel, constructorModern, constructorClassic,
];

// Difficulty balance (beta fix wave, round 1): at every difficulty engineering recipes are at
// least as many as the constructor and engine lists, without implausible tags (aero stays easy),
// and the group keeps 4 easy / 4 mid / 3 deep.
//   easy: aero device, piston layout, safety device   vs F1 engine manufacturer
//   mid:  braking, tyre type                          vs F1 constructors (modern), F1 engine model
//   deep: suspension, vehicle dynamics                vs F1 constructors (classic)
