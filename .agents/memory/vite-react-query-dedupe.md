---
name: Vite React Query dedupe in pnpm monorepo
description: Why Vite web artifacts must dedupe @tanstack/react-query alongside react and react-dom when sharing @workspace/api-client-react with Expo mobile.
---

Always include `@tanstack/react-query` in `resolve.dedupe` in Vite configs for web apps that consume `@workspace/api-client-react`.

**Why:** Expo mobile pins React 19.3 while web apps pin React 19.1, so pnpm creates two separate peer-dependency instances of `@tanstack/react-query`. Without deduping `@tanstack/react-query`, Vite bundles both copies into the same build, splitting `QueryClientContext` and crashing at runtime with `No QueryClient set, use QueryClientProvider to set one`.

**How to apply:** When creating or modifying any Vite app in this monorepo that imports hooks from `@workspace/api-client-react`, keep `resolve.dedupe: ['react', 'react-dom', '@tanstack/react-query']`.
