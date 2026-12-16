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

// Difficulty balance (beta fix wave): within the group, engineering recipes outnumber the
// constructor and engine lists at every difficulty.
//   easy: piston layout, safety device            vs F1 engine manufacturer
//   mid:  braking, tyre type, vehicle dynamics    vs F1 constructors (modern), F1 engine model
//   deep: suspension, aero device                 vs F1 constructors (classic)
