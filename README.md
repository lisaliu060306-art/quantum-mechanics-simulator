# Quantum mechanics simulator

Interactive quantum mechanics that runs in your browser. The first simulator is **quantum tunneling**: shape a barrier, send an electron at it, and watch the wave split.

**[Open the live simulator](https://lisaliu060306-art.github.io/quantum-mechanics-simulator/)**

![An electron wave packet, drawn as a corkscrew coloured by phase, hits a barrier and part of it passes through](docs/tunneling.gif)

## Run it

Use the [live page](https://lisaliu060306-art.github.io/quantum-mechanics-simulator/), or keep your own copy: download the repository (green **Code** button, then **Download ZIP**), unzip it, and open `index.html` in a browser. There is nothing to install. Fonts load from Google Fonts, and the page falls back to system fonts when you are offline.

## What you can do

### Send an electron at a wall

Change the energy, barrier height, width and packet length. The corkscrew shows the whole complex wavefunction: distance from the axis is its size, and colour is its phase. Stop the clock and measure, and each dot is one electron found in one place.

![Two walls with the wave trapped between them, and 100 measured positions](docs/two-walls.png)

### Send light across a gap

Light past the critical angle should stay in the glass, yet it crosses a thin gap by the same mathematics. Choose the wavelength, angle, glass and gap, then run that same gap as an electron barrier.

![Electric field of red light crossing a 120 nm air gap between a prism and a lens](docs/air-gap.png)

### Build your own lens

Set any focal length or curvature, choose a dome, cylinder or flat plate, pick the glass, and compare the prediction with your own measurements.

![Lens controls, simulated reflected beam and a chart of predicted ratios](docs/lens.png)

## How it works

| Part | Method |
|---|---|
| Moving electron | One-dimensional time-dependent Schrödinger equation, split-operator method, 2,048 points |
| Exact electron transmission | Transfer matrix through each constant region, averaged over the packet's energies |
| Light in the gap | Exact three-layer solution for s and p polarization |
| Glass | Sellmeier formulas for N-BK7, fused silica, SF10 and N-SF11 |
| Whole beam | Gaussian beam integrated over the gap under the lens |

The electron model is one-dimensional. The light model assumes smooth, clean surfaces and no scattered light.

## Check the physics

With [Node.js](https://nodejs.org) 18 or later:

```
node --test tests/physics.test.js
```

The tests compare the simulation with the textbook barrier formula, an independent Fresnel calculation and catalogue glass data.

## Files

```
index.html              opens the simulator
tunneling/index.html    page and styling
tunneling/app.js        controls and drawing
tunneling/physics.js    all the physics, with no page code
tests/                  physics tests
docs/                   pictures for this page
```

## Further reading

- Zhu, Yu, Hawley and Roy, [Frustrated total internal reflection: a demonstration and review](https://doi.org/10.1119/1.14514), American Journal of Physics 54, 601 (1986)
- [Beneath and beyond frustrated total reflection: a practical demonstration](https://arxiv.org/abs/2403.01938) (2024)
- [Energy–speed relationship of quantum particles challenges Bohmian mechanics](https://doi.org/10.1038/s41586-025-09099-4), Nature 643, 67 (2025), and [a comment disputing it](https://arxiv.org/abs/2508.04756)

The "Capstone experiment" example uses measurements from a Physics 5CL group project.
