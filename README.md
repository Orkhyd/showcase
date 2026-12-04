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

MIT, see `LICENSE`.
