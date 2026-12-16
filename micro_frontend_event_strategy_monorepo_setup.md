# Micro Frontend Event Strategy & Monorepo Setup

This guide documents the communication architecture, compliance guardrails, and step-by-step setup for sharing a type-safe `CustomEvent` contract across Micro Frontends (`host-shell`, `mfe-catalog`, `mfe-cart`) inside a single repository while keeping each app deployed as an independent Docker container.

---

## 1. Architecture vs. Repo vs. Deployment

| Layer | Decision | Choice in This Repo |
| :--- | :--- | :--- |
| **Repo Strategy** | Where source code lives in Git | **Monorepo** (all apps + shared contracts in 1 repo) |
| **Architecture** | How apps integrate in the browser | **Micro Frontend** (Module Federation + `CustomEvent`) |
| **Deployment** | How apps are built and shipped | **Independent Containers** (separate Nginx containers) |

---

## 2. Tiered Communication Strategy (Weakest Coupling First)

Always default to the loosest coupling that solves the problem:

1. **URL & Query Params (Default):** Filters, selected IDs, pagination, active tabs. Zero shared code; works with browser navigation.
2. **Shell Props / Init Context:** Read-only session metadata (locale, theme, feature flags). One-way data flow from `host-shell` to remotes.
3. **Typed Event Bus (`CustomEvent` Wrapper):** Fire-and-forget cross-domain notifications (`mfe:cart:add`, `mfe:cart:clear`, `mfe:auth:expired`). Native browser performance and framework-agnostic.
4. **Backend / BFF + Cache Invalidation:** Real business state (cart items, orders, profiles). MFE A mutates the API, emits an invalidation event, and MFE B refetches its own data.
5. **Tiny Shared Store (Last Resort):** Zustand / Nanostores / RxJS `BehaviorSubject` only when late-mounting MFEs must read reactive client-only state.

---

## 3. Compliance & Security Guardrails

* **Lock internal packages with `"private": true`:** Prevents accidental `npm publish` to the public npm registry.
* **Zero third-party dependencies:** Keep `@techshop/mfe-contracts` pure TypeScript + native `CustomEvent` so it introduces zero license conflicts and zero CVEs.
* **No PII or secrets in `window` events:** Never pass raw auth tokens, passwords, or sensitive customer data in `CustomEvent.detail` (any script or browser extension on the page can listen to `window`).
* **Additive-only contract changes:** Add new optional fields instead of renaming or removing existing fields so remotes can deploy independently without breaking each other.

---

## 4. Step-by-Step Setup (npm Workspaces)

### Folder Structure

```text
dm-mcf/
├── package.json              # Root workspace config ("private": true)
├── package-lock.json         # Single lockfile for the workspace
├── Dockerfile                # Multi-stage Dockerfile per app
├── nginx.conf                # Shared Nginx config with CORS headers
├── docker-compose.yml        # Local container orchestration
├── packages/
│   └── mfe-contracts/        # Internal-only shared event contract
│       ├── package.json      # "private": true
│       └── src/
│           └── index.ts
├── host-shell/
├── mfe-catalog/
└── mfe-cart/
```

### Step 1: Create the root `package.json`

Create `dm-mcf/package.json`:

```json
{
  "name": "dm-mcf-monorepo",
  "private": true,
  "workspaces": [
    "packages/*",
    "host-shell",
    "mfe-catalog",
    "mfe-cart"
  ]
}
```

### Step 2: Create the internal contract package

Create `packages/mfe-contracts/package.json`:

```json
{
  "name": "@techshop/mfe-contracts",
  "version": "1.0.0",
  "private": true,
  "type": "module",
  "main": "./src/index.ts",
  "types": "./src/index.ts"
}
```

Create `packages/mfe-contracts/src/index.ts`:

```ts
export interface Product {
  id: number;
  name: string;
  price: number;
}

export interface MfeEventMap {
  'mfe:cart:add': Product;
  'mfe:cart:clear': undefined;
}

export function emitMfeEvent<K extends keyof MfeEventMap>(
  type: K,
  ...args: MfeEventMap[K] extends undefined ? [] : [detail: MfeEventMap[K]]
) {
  window.dispatchEvent(new CustomEvent(type, { detail: args[0] }));
}

export function onMfeEvent<K extends keyof MfeEventMap>(
  type: K,
  handler: (detail: MfeEventMap[K]) => void
) {
  const listener = (e: Event) => handler((e as CustomEvent<MfeEventMap[K]>).detail);
  window.addEventListener(type, listener);
  return () => window.removeEventListener(type, listener);
}
```

### Step 3: Link all 3 apps to the workspace

Add `"@techshop/mfe-contracts": "*"` to `"dependencies"` in:
* `host-shell/package.json`
* `mfe-catalog/package.json`
* `mfe-cart/package.json`

Then run from the `dm-mcf` root:

```bash
rm -rf host-shell/node_modules mfe-catalog/node_modules mfe-cart/node_modules
rm -f host-shell/package-lock.json mfe-catalog/package-lock.json mfe-cart/package-lock.json
npm install
npm ls @techshop/mfe-contracts
```

### Step 4: Use the typed contract in your React components

**Publisher (`mfe-catalog/src/Catalog.tsx`):**

```tsx
import { emitMfeEvent, type Product } from '@techshop/mfe-contracts';

const addToCart = (product: Product) => {
  emitMfeEvent('mfe:cart:add', product);
};
```

**Subscriber (`mfe-cart/src/Cart.tsx`):**

```tsx
import { useEffect, useState } from 'react';
import { emitMfeEvent, onMfeEvent, type Product } from '@techshop/mfe-contracts';

// Inside Cart component:
useEffect(() => {
  return onMfeEvent('mfe:cart:add', (product) => {
    setItems((prev) => [...prev, product]);
  });
}, []);

const clearCart = () => {
  setItems([]);
  emitMfeEvent('mfe:cart:clear');
};
```

**Subscriber (`host-shell/src/App.tsx`):**

```tsx
import { useEffect, useState } from 'react';
import { onMfeEvent } from '@techshop/mfe-contracts';

// Inside App component:
useEffect(() => {
  const offAdd = onMfeEvent('mfe:cart:add', () => setCartCount((c) => c + 1));
  const offClear = onMfeEvent('mfe:cart:clear', () => setCartCount(0));
  return () => {
    offAdd();
    offClear();
  };
}, []);
```

---

## 5. Independent Docker Builds (Workspace-Aware `Dockerfile`)

Update the root `Dockerfile` so each container builds only its target app + `@techshop/mfe-contracts` and ships only static assets in Nginx:

```dockerfile
FROM node:22-alpine AS builder
ARG APP_DIR
WORKDIR /repo

COPY package.json package-lock.json ./
COPY packages/mfe-contracts/package.json ./packages/mfe-contracts/
COPY ${APP_DIR}/package.json ./${APP_DIR}/

RUN npm ci --workspace=${APP_DIR} --workspace=packages/mfe-contracts

COPY packages/mfe-contracts ./packages/mfe-contracts
COPY ${APP_DIR} ./${APP_DIR}

RUN npm run build --workspace=${APP_DIR}

FROM nginx:alpine
ARG APP_DIR
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /repo/${APP_DIR}/dist /usr/share/nginx/html
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

Ensure `.dockerignore` excludes `**/node_modules`, `**/dist`, `logs`, `.pids`, and `.git`.

---

## 6. CI/CD Path-Based Trigger Strategy

* Changes in `mfe-cart/**` -> rebuild and deploy **only** `mfe-cart`.
* Changes in `mfe-catalog/**` -> rebuild and deploy **only** `mfe-catalog`.
* Changes in `host-shell/**` -> rebuild and deploy **only** `host-shell`.
* Changes in `packages/mfe-contracts/**` -> rebuild and deploy all dependent apps.