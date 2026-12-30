'use strict';
// What each class's code cell and solution print. Written by the notebook build.
const OUTPUTS = [
 [
  "total amplitude: (0.75+0.433j)\nprobability:     0.75",
  "180 degrees: 0.0\n90 degrees: 0.5"
 ],
 [
  "chance of 1:        0.25\ncounted in 100:     23",
  "100 shots: 0.2\n1000 shots: 0.238\n10000 shots: 0.2497"
 ],
 [
  "X on 0:      [0 1]\nH, Z, H on 0: [-0.  1.]\ntwo qubits:  [0.707 0.707 0.    0.   ]",
  "amplitudes of 00, 01, 10, 11: [0.707 0.    0.    0.707]"
 ],
 [
  "0 ns, chance of 1: 0.0\n25 ns, chance of 1: 0.5\n50 ns, chance of 1: 1.0\nheat excites a 5 GHz qubit at 20 mK with chance 6.2e-06",
  "highest chance of 1: 0.5"
 ],
 [
  "frequency: 5.033 GHz\nlevels: [ 2.52  7.55 12.58 17.62 22.65]\nsteps:  [5.03 5.03 5.03 5.03]",
  "L = 10.13 nH"
 ],
 [
  "Ic = 33.3 nA\nEJ/h = 16.52 GHz\nLJ = 9.89 nH",
  "6 kOhm: EJ/h = 23.41 GHz\n8 kOhm: EJ/h = 17.56 GHz\n10 kOhm: EJ/h = 14.04 GHz"
 ],
 [
  "EC/h = 0.228 GHz,  EJ/EC = 72.5\nf01 = 5.249 GHz,  anharmonicity = -254 MHz\nquick formula: 5.26 GHz",
  "best capacitance: 94 fF"
 ],
 [
  "flux 0.0: 5.159 GHz, slope   0.00 GHz per flux quantum\nflux 0.1: 5.025 GHz, slope  -2.69 GHz per flux quantum\nflux 0.2: 4.616 GHz, slope  -5.55 GHz per flux quantum\nflux 0.3: 3.898 GHz, slope  -8.97 GHz per flux quantum",
  "starts at 5.159 GHz, reaches 5.0 GHz at flux 0.109"
 ],
 [
  "EC matrix:\n [[0.2229 0.0077]\n [0.0077 0.2229]]\ng = 93.6 MHz,  swap = 2.67 ns",
  "simple estimate: 89.7 MHz"
 ],
 [
  "10 um strip, 6 um gap: 50.9 ohm\n7 GHz resonator: 4.291 mm",
  "gap: 8.44 um"
 ],
 [
  "shift between 0 and 1: 1.08 MHz\nshift / linewidth:     1.08\nphoton limit:          100",
  "g = 76.9 MHz"
 ],
 [
  "material    63.7 us\nPurcell     63.7 us\nT1          31.8 us\nT2          38.9 us",
  "T1 goes from 31.8 to 45.8 us"
 ],
 [
  "plain leak: 1.9e-03\nDRAG leak: 5.1e-06",
  "8 ns leak: 1.9e-03\n12 ns leak: 2.1e-04\n16 ns leak: 6.6e-05"
 ],
 [
  "gap between the states: 174.6 MHz\nresonator, pair empty:  7.00536 GHz\nshift, lower state: -0.677 MHz\nshift, upper state: -0.682 MHz",
  "gap moves by 0.278 MHz for a 10.0 MHz mismatch"
 ],
 [
  "quarter 4.29 mm, 357 fF, 1.45 nH\nhalf    8.58 mm, 714 fF, 0.72 nH",
  "coupling drops to 0.707 of its value"
 ],
 [
  "modes at [5.212 6.9  ] GHz",
  "mode at [5.459]  plain LC: 5.459"
 ],
 [
  "phase swings: [0.3981 0.0352]\nqubit 4.996 GHz, anharmonicity -228 MHz, shift -2.48 MHz",
  "3 levels: 154.0 MHz\n4 levels: 10.8 MHz\n6 levels: -217.0 MHz\n8 levels: -228.2 MHz\n10 levels: -229.1 MHz"
 ]
];
// The same for the circuit lab.
const LAB_OUT = [
 "9 parts, 18 legs, each used once: True",
 "4 GHz: Im Y = -1.838 millisiemens\n5 GHz: Im Y = -0.307 millisiemens\n6 GHz: Im Y = 0.935 millisiemens\n7 GHz: Im Y = 1.91 millisiemens",
 "mode at 5.231 GHz, phase swing 0.3790, linewidth 0.0009 MHz\nmode at 6.855 GHz, phase swing 0.0222, linewidth 1.0007 MHz",
 "qubit 5.036 GHz, resonator 6.855 GHz\nchi matrix, MHz:\n[[-2.05422e+02 -1.00800e+00]\n [-1.00800e+00  1.00000e-03]]",
 "qubit      Q =   5985666, lifetime  182.101 us\nresonator  Q =      6851, lifetime    0.159 us",
 "anharmonicity   205.42 MHz, goal   240 not yet\nshift             1.01 MHz, goal   1.5 not yet\nlinewidth         1.00 MHz, goal   1.5 not yet"
];
// The same for the layout class.
const LAYOUT_OUT = [
 "3 runs: 1151 um wide, 390 um tall, length 4300 um\n5 runs: 716 um wide, 550 um tall, length 4300 um\n7 runs: 513 um wide, 710 um tall, length 4300 um",
 " 7 nH: area 0.094 um2, overlap 0.296 um, draw 0.287 um\n 9 nH: area 0.073 um2, overlap 0.296 um, draw 0.217 um\n11 nH: area 0.060 um2, overlap 0.296 um, draw 0.172 um",
 "170 bytes, starting 00 06 00 02 02 58"
];
