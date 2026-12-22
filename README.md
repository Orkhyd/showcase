# Tower Showcase

A portfolio page for a set of self-hosted projects. Each project card has an interactive mini-preview and a simulated status.

The hosted copy at https://showcase.orkhyd.com is a static visitor build: statuses are simulated and nothing is probed. A private instance of the same code adds live health probes.

## Featured demo

- AZ-900 Adaptive Trainer: [source](https://github.com/Orkhyd/az-trainer), [live demo](https://az-trainer-demo.orkhyd.com)

## Build

```
bun install
(cd web && bun install)
bun run demo:build     # static site in web/dist-demo/
```

Serve `web/dist-demo/` with any static server.

## License

The code is MIT, see `LICENSE`. The fonts are under the SIL Open Font License, see `web/src/fonts/OFL.txt`. In the Corpore preview, skin and drawing come from Leonardo da Vinci (public domain); muscle and bone are cut out and recoloured from plates by Jan Wandelaar, 1747, Wellcome Collection, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
