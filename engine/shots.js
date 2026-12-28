// The 12 shots: camera moves, cutaway views, highlights, labels and motion.
import { SCRIPT, DUR, WORLD, look, clamp, ease, ld } from './base.js';
import { ST, setView, setWheel, resetBus } from './bus.js';

const EXT = { shell: 1, roof: 1, right: 1, interior: 1, frame: 1, mech: 1, wheels: 1 };
const CUT = { shell: 1, roof: 0, right: 0, interior: 1, frame: 1, mech: 1, wheels: 1 };
const ROLL = 0.55; // wheel radius: spin = -distance / ROLL

function road(dist) {
  const w = WORLD();
  w.movers.position.x = -(dist % 4);
  w.lamps.position.x = -(dist % 12);
}
function drive(dist) { ST.spin = -dist / ROLL; road(dist); }

export const SHOTS = [
  { // 1 - hook: the bus drives in, 3/4 front view
    t0: 0.0, t1: 2.6,
    fn(t, u) {
      setView(EXT);
      drive(1.5 + t * 9.5);
      ST.piston = 1; ST.smoke = 1;
      const k = ease(u);
      look(ld([15.2, 5.5, 16.4], [13.3, 4.95, 15.1], k), ld([0.9, 2.1, 0], [0.4, 2.1, 0], k), 40);
    },
  },
  { // 2 - cutaway: two floors on one frame
    t0: 2.6, t1: 5.0,
    labels: [{ x: 'TWO DECKS', p: [0.0, 3.3, 0.9], off: [-20, -150] }, { x: 'ONE STEEL FRAME', p: [-0.2, 0.62, 0.8], off: [40, 170] }],
    fn(t, u) {
      setView(CUT);
      const k = ease(u);
      look(ld([9.8, 7.2, 18.0], [8.2, 6.0, 16.8], k), [0, 2.0, 0], 42);
    },
  },
  { // 3 - lower deck: seats, door, driver
    t0: 5.0, t1: 7.6,
    labels: [{ x: 'DRIVER', p: [3.85, 1.7, 0.55], off: [60, -170] }, { x: 'DOOR', p: [4.0, 1.6, 1.31], off: [180, 20] }, { x: 'SEATS', p: [0.4, 1.35, 0.6], off: [-100, -160] }],
    fn(t, u) {
      setView(CUT);
      const k = ease(u);
      look(ld([4.2, 3.3, 12.6], [3.4, 2.8, 11.2], k), [1.9, 1.45, 0.1], 40);
    },
  },
  { // 4 - stairs to the top deck
    t0: 7.6, t1: 10.2,
    labels: [{ x: 'STAIRS', p: [2.6, 1.85, -0.4], off: [-130, 170] }, { x: 'TOP DECK', p: [1.0, 3.2, 0.6], off: [-130, -160] }],
    fn(t, u) {
      setView(CUT);
      const k = ease(u);
      look(ld([6.2, 5.0, 9.8], [5.2, 4.3, 8.8], k), [2.4, 2.1, -0.2], 40);
    },
  },
  { // 5 - diesel engine at the back
    t0: 10.2, t1: 13.0,
    labels: [{ x: 'DIESEL ENGINE', p: [-3.9, 0.55, 0.45], off: [-110, -170] }, { x: 'PISTONS', p: [-3.95, 1.28, 0.05], off: [150, -240] }],
    fn(t, u) {
      setView({ ...CUT, frame: 0 });
      ST.piston = 1; ST.hl = 'engine';
      const k = ease(u);
      look(ld([-1.2, 1.4, 6.7], [-2.3, 1.1, 5.8], k), ld([-3.4, 0.9, 0.1], [-3.6, 0.86, 0.05], k), 36);
    },
  },
  { // 6 - gearbox and driveshaft turn the rear wheels
    t0: 13.0, t1: 15.6,
    labels: [{ x: 'GEARBOX', p: [-3.25, 0.48, 0.3], off: [-160, -170] }, { x: 'DRIVESHAFT', p: [-2.45, 0.42, 0.12], off: [-20, 170] }, { x: 'REAR AXLE', p: [-2.1, 0.62, 0.3], off: [160, -70] }],
    fn(t, u) {
      setView({ ...CUT, frame: 0 });
      setWheel(3, false);
      ST.piston = 1; ST.hl = 'gear'; ST.spin = -(t - 13.0) * 7.5;
      const k = ease(u);
      look(ld([0.3, 0.9, 8.4], [-0.9, 0.8, 7.1], k), ld([-2.5, 0.58, 0.2], [-2.4, 0.55, 0.2], k), 38);
    },
  },
  { // 7 - strong steel frame
    t0: 15.6, t1: 18.2,
    labels: [{ x: 'STEEL FRAME', p: [0.0, 0.62, 0.8], off: [0, 170] }],
    fn(t, u) {
      setView({ shell: 1, roof: 0, right: 0, interior: 1, frame: 1, mech: 1, wheels: 1 });
      ST.hl = 'frame';
      const k = ease(u);
      look(ld([3.6, 2.4, 17.2], [-2.8, 2.1, 16.4], k), ld([2.2, 1.8, 0], [-2.2, 1.8, 0], k), 42);
    },
  },
  { // 8 - air brakes stop the heavy bus
    t0: 18.2, t1: 21.2,
    labels: [{ x: 'AIR TANKS', p: [0.45, 0.45, 0.55], off: [-90, 150] }, { x: 'BRAKE', p: [3.0, 0.55, 1.0], off: [150, -160] }],
    fn(t, u) {
      setView(CUT);
      ST.hl = 'tank'; ST.brake = 1; ST.spin = -(1 - ease(clamp(u * 1.15))) * 8.5;
      const k = ease(u);
      look(ld([3.0, 1.6, 15.4], [2.2, 1.3, 13.6], k), [1.4, 0.72, 0.2], 40);
    },
  },
  { // 9 - fuel tank under the floor
    t0: 21.2, t1: 23.8,
    labels: [{ x: 'FUEL TANK', p: [2.05, 0.42, 0.82], off: [90, 160] }],
    fn(t, u) {
      setView(CUT);
      ST.hl = 'fuel';
      const k = ease(u);
      look(ld([5.2, 1.8, 9.4], [4.2, 1.4, 8.2], k), ld([2.0, 0.72, 0.3], [2.05, 0.62, 0.3], k), 38);
    },
  },
  { // 10 - heavy parts sit low, so the bus stays steady
    t0: 23.8, t1: 26.2,
    labels: [{ x: 'HEAVY PARTS LOW', p: [0.5, 0.55, 1.32], off: [0, -300] }],
    fn(t, u) {
      setView(EXT);
      drive(20 + (t - 23.8) * 2.2);
      ST.piston = 1;
      const k = ease(u);
      look(ld([12.8, 1.9, 14.0], [11.4, 1.55, 12.8], k), [0, 2.25, 0], 38);
    },
  },
  { // 11 - everything works together on the road
    t0: 26.2, t1: 28.2,
    fn(t, u) {
      setView(EXT);
      drive(30 + (t - 26.2) * 11);
      ST.piston = 1; ST.smoke = 1;
      const k = ease(u);
      look(ld([-13.2, 4.4, 13.6], [-11.6, 3.8, 12.4], k), [0.4, 2.15, 0], 40);
    },
  },
  { // 12 - title card
    t0: 28.2, t1: 30.0,
    fn(t, u) {
      setView(EXT);
      const k = ease(u);
      look(ld([13.0, 3.9, 15.2], [12.4, 3.7, 14.6], k), [0.6, 3.0, 0], 40);
    },
  },
];
export { resetBus };
