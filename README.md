# descendant-fan-chart-oaks

Standalone offline [OAKS v1](https://github.com/PeWu/oaks) descendant fan chart plugin inspired by Gramps's Descendant Fan Chart.

## Development

```bash
pnpm install
pnpm dev          # Interactive OAKS Dev Shell
pnpm typecheck    # Strict TypeScript check
pnpm test         # Unit & OAKS protocol tests (Vitest)
pnpm build        # Bundle dist/plugin.js + dist/manifest.json via oaks pack
pnpm validate     # Validate dist/manifest.json & bundle SHA-256
pnpm format:check # Prettier formatting check
```

## License

MIT
