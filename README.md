# Quantum mechanics simulator

Interactive quantum mechanics that runs in your browser. One course and two simulators:

- **[Design a quantum chip, starting from zero](https://lisaliu060306-art.github.io/quantum-mechanics-simulator/course/)**: seventeen classes, a circuit lab, a guide to research notebooks, a layout class, and a studio where you design a dual-rail chip.
- **[Quantum tunneling](https://lisaliu060306-art.github.io/quantum-mechanics-simulator/tunneling/)**: shape a barrier, send an electron at it, and watch the wave split.
- **[Dual-rail qubit](https://lisaliu060306-art.github.io/quantum-mechanics-simulator/dual-rail/)**: share one photon between two rails, lose it, and see why that error can be caught.

Every page is in English and Mandarin (Simplified Chinese). Use the button at the top right to switch, or open the [Mandarin version | 中文版](https://lisaliu060306-art.github.io/quantum-mechanics-simulator/?lang=zh) directly.

**[Open the live simulator](https://lisaliu060306-art.github.io/quantum-mechanics-simulator/)**

![An electron wave packet, drawn as a corkscrew coloured by phase, hits a barrier and part of it passes through](docs/tunneling.gif)

## Run it

Use the [live page](https://lisaliu060306-art.github.io/quantum-mechanics-simulator/), or keep your own copy: download the repository (green **Code** button, then **Download ZIP**), unzip it, and open `index.html` in a browser. There is nothing to install. The course's Python cells need the live page, or a local server such as `python -m http.server`. Fonts load from Google Fonts, and the page falls back to system fonts when you are offline.

## The course

![Layout of a dual-rail chip with two islands, a folded resonator and a feed line](docs/cover-course.png)

It starts from school algebra. Each class has something to play with, a short explanation, Python with its output, a task with a solution, and three questions that check your answer.

1. **The language of quantum**: waves, qubits, gates, energy
2. **Building a qubit**: LC circuit, Josephson junction, transmon, tuning with flux
3. **Connecting the parts**: coupling, microwave wires, readout
4. **Making it work**: loss, control pulses, the dual-rail chip
5. **From drawing to energy levels**: where to couple, ports and admittance, the black-box method, and the circuit lab
6. **On your own**: read a research notebook, draw a chip and save it as a layout file, then design a chip that meets nine targets

The Python runs in your browser, so you can change it and see the result with nothing to install. Class 18, [From a circuit to a qubit](https://lisaliu060306-art.github.io/quantum-mechanics-simulator/course/#circuit), puts the whole design method in one lab and ends with a design challenge. Class 20, [Draw the chip](https://lisaliu060306-art.github.io/quantum-mechanics-simulator/course/#layout), turns a circuit into shapes, checks them, and saves a GDS file you can open in KLayout.

If you prefer Colab, use the [course notebook](https://colab.research.google.com/github/lisaliu060306-art/quantum-mechanics-simulator/blob/main/notebooks/course.ipynb). The [chip notebook](https://colab.research.google.com/github/lisaliu060306-art/quantum-mechanics-simulator/blob/main/notebooks/design-your-chip.ipynb) turns your design into a GDS layout file. The design comes from circuit formulas, so a field solver must check it before anyone makes it.

## Quantum tunneling

### Send an electron at a wall

Change the energy, barrier height, width and packet length. The corkscrew shows the whole complex wavefunction: distance from the axis is its size, and colour is its phase. Stop the clock and measure, and each dot is one electron found in one place.

![Two walls with the wave trapped between them, and 100 measured positions](docs/two-walls.png)

### Send light across a gap

Light past the critical angle should stay in the glass, yet it crosses a thin gap by the same mathematics. Choose the wavelength, angle, glass and gap, then run that same gap as an electron barrier.

![A beam of red light reflecting inside a prism while part of it crosses a 120 nm air gap into a lens](docs/air-gap.png)

### Build your own lens

Set any focal length or curvature, choose a dome, cylinder or flat plate, pick the glass, and compare the prediction with your own measurements.

![Lens controls, simulated reflected beam and a chart of predicted ratios](docs/lens.png)

## Dual-rail qubit

![One photon moving between rail A and rail B, drawn as two coils](docs/cover-dual-rail.png)

- **Swap the photon.** Set the coupling, detuning, phase and loss, and watch both rails and the Bloch sphere.
- **Catch a loss.** Run 400 qubits and compare hidden errors with and without an erasure check.
- **Cancel noise.** See why coupled rails stay in step near an avoided crossing.
- **Correct errors.** Compare hidden and flagged errors in a repetition code.
- **Write it yourself.** The page explains a short [Python notebook](notebooks/dual-rail-basics.ipynb) cell by cell. You can also [open it in Colab](https://colab.research.google.com/github/lisaliu060306-art/quantum-mechanics-simulator/blob/main/notebooks/dual-rail-basics.ipynb).

## How it works

| Part | Method |
|---|---|
| Moving electron | One-dimensional time-dependent Schrödinger equation, split-operator method, 2,048 points |
| Exact electron transmission | Transfer matrix through each constant region, averaged over the packet's energies |
| Light in the gap | Exact three-layer solution for s and p polarization |
| Glass | Sellmeier formulas for N-BK7, fused silica, SF10 and N-SF11 |
| Dual-rail qubit | Master equation for one excitation in two modes, with loss and phase noise |
| Erasure check | Exact average over all starting states |
| Transmon levels | Charge-basis matrix, solved exactly |
| Coupled transmons | Full capacitance matrix, then the levels of both rails and the resonator together |
| Black-box model | Normal modes of the circuit, then the junction's cosine diagonalized in those modes |
| Microwave line | Conformal mapping for a coplanar waveguide |
| Whole beam | Gaussian beam integrated over the gap under the lens |

The electron model is one-dimensional. The light model assumes smooth, clean surfaces and no scattered light.

## Check the physics

With [Node.js](https://nodejs.org) 18 or later:

```
node --test
```

The tests compare the simulation with the textbook barrier formula, an independent Fresnel calculation and catalogue glass data. They compare the dual-rail model with the Rabi formula, an average over six starting states and the binomial formula. They check the course's transmon, waveguide, resonator length and design targets.

## Files

```
index.html              front page
tunneling/index.html    page and styling
tunneling/app.js        controls and drawing
tunneling/physics.js    all the physics, with no page code
dual-rail/              the same three files for the dual-rail qubit
course/                 lessons, circuit physics and the design studio
i18n/                   the language switch, and the Mandarin text for each page
notebooks/              Python notebooks
tests/                  physics tests
docs/                   pictures for this page
```

## Further reading

- Zhu, Yu, Hawley and Roy, [Frustrated total internal reflection: a demonstration and review](https://doi.org/10.1119/1.14514), American Journal of Physics 54, 601 (1986)
- [Beneath and beyond frustrated total reflection: a practical demonstration](https://arxiv.org/abs/2403.01938) (2024)
- [Energy–speed relationship of quantum particles challenges Bohmian mechanics](https://doi.org/10.1038/s41586-025-09099-4), Nature 643, 67 (2025), and [a comment disputing it](https://arxiv.org/abs/2508.04756)
- Nigg and colleagues, [Black-box superconducting circuit quantization](https://arxiv.org/abs/1204.0587) (2012)
- Chou and colleagues, [A superconducting dual-rail cavity qubit with erasure-detected logical measurements](https://arxiv.org/abs/2307.03169) (2023)
- Levine and colleagues, [Demonstrating a long-coherence dual-rail erasure qubit using tunable transmons](https://arxiv.org/abs/2307.08737) (2024)

The "Capstone experiment" example uses measurements from a Physics 5CL group project.

The course includes unmodified copies of [Pyodide](https://github.com/pyodide/pyodide) 314.0.8 (MPL-2.0) and [NumPy](https://numpy.org) 2.6.0 (BSD-3-Clause) in `course/python/`.
