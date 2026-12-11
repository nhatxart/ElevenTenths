// Scoring tiers, worst to best. Index = tier index 0-6.
export const TIERS = [
  { id: 'barriers', name: 'Into the Barriers', points: 0, emoji: '💥', color: '#ff4d4d', blurb: 'Contact with the wall. The marshals are already waving flags.' },
  { id: 'yellow', name: 'Yellow Sector', points: 10, emoji: '🟨', color: '#ffd23f', blurb: 'Lifted off the throttle. Caution, but still circulating.' },
  { id: 'oversteer', name: 'Oversteer', points: 15, emoji: '🌀', color: '#ff8a3d', blurb: 'Tail out, hands busy, somehow still pointing forwards.' },
  { id: 'green', name: 'Green Sector', points: 30, emoji: '🟩', color: '#3ddc63', blurb: 'Clean and tidy. Nothing flashy, nothing lost.' },
  { id: 'latebraker', name: 'Late Braker', points: 60, emoji: '💨', color: '#4dd2ff', blurb: 'Braking later than sense allows, and it paid off.' },
  { id: 'purple', name: 'Purple Sector', points: 85, emoji: '🟪', color: '#a64dff', blurb: 'Fastest of anyone, at least for this sector.' },
  { id: 'eleven', name: 'Eleven Tenths', points: 100, emoji: '✨', color: '#ffcf4d', blurb: 'Ten tenths is the limit. This was one more.' },
];

export const TIER_INDEX = Object.fromEntries(TIERS.map((t, i) => [t.id, i]));
