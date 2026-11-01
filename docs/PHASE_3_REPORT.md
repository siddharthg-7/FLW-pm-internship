# Phase 3 Report: Dependency Audit & Optimization
**Project:** PM Internship Scheme Recommendation Platform (`FLW-pm-internship`)  
**Phase:** 3 – Dependency Optimization, Lockfile Analysis & Asset Consolidation  
**Engineer:** Senior Software Engineer (AI Pair Programmer)  
**Date:** November 2, 2026  
**Status:** Completed & Validated  

---

## 1. Executive Summary

Following the stabilization of TypeScript compilation and ESLint in Phase 2, Phase 3 focused on auditing and optimizing the project's dependency tree, investigating lockfile expansions, eliminating duplicate stylesheet assets, and establishing a lean, maintainable dependency baseline for our upcoming modular monolith architecture.

All changes were strictly constrained by Phase 3 rules:
- No Next.js major version upgrades.
- No Tailwind migrations.
- No bulk pruning of UI primitives.
- Conclusive verification of every removed package across all source files, configurations, and scripts.

---

## 2. Dependency Inventory & Classification

A complete scan of the codebase was executed across all `.ts`, `.tsx`, `.mjs`, `.json`, and `.css` files.

### 2.1 Essential Production Dependencies (Directly Used in Code)
| Package Name | Installed Version | Purpose in Application |
| :--- | :--- | :--- |
| `next` | `14.2.16` | Core web application framework (App Router, SSR, SSG, Routing) |
| `react` | `^18.0.0` | Declarative UI rendering engine |
| `react-dom` | `^18.0.0` | DOM renderer for React |
| `lucide-react` | `^0.454.0` | UI icons across navigation, cards, badges, and dashboard |
| `class-variance-authority` | `^0.7.1` | Type-safe component variant styles (`buttonVariants`, etc.) |
| `clsx` | `^2.1.1` | Utility for conditionally constructing `className` strings |
| `tailwind-merge` | `^2.5.5` | Intelligently merges Tailwind utility classes without specificity conflicts |
| `next-themes` | `^0.4.6` | Theme management abstraction (light/dark mode support) |
| `geist` | `latest` | High-performance typeface fonts (`GeistSans`, `GeistMono`) |
| `@vercel/analytics` | `latest` | Client-side performance and visitor analytics |
| `@radix-ui/react-accordion` | `1.2.2` | Accessible accordion primitive (used in `/faq`) |
| `@radix-ui/react-checkbox` | `1.1.3` | Accessible checkbox primitive (used in `/internship-filter`) |
| `@radix-ui/react-dropdown-menu`| `2.1.4` | Accessible dropdown menus (used in `/language-switcher`) |
| `@radix-ui/react-label` | `2.1.1` | Accessible form label primitive |
| `@radix-ui/react-select` | `2.1.4` | Accessible select primitive (used in search and registration) |
| `@radix-ui/react-slot` | `1.1.1` | Element composition primitive (`asChild` pattern on buttons) |
| `@radix-ui/react-tabs` | `1.1.2` | Tabbed navigation primitive (used in `/admin`) |

### 2.2 Essential Development Dependencies (Build & Code Quality)
| Package Name | Installed Version | Purpose in Toolchain |
| :--- | :--- | :--- |
| `typescript` | `^5.0.2` | Static type checking and compiler |
| `@types/node` | `^22.0.0` | Node.js runtime type definitions |
| `@types/react` | `^18.0.0` | React 18 type definitions |
| `@types/react-dom` | `^18.0.0` | React DOM type definitions |
| `eslint` | `8.57.1` | Static code analysis engine |
| `eslint-config-next` | `14.2.16` | Next.js recommended ESLint ruleset (React hooks, Next.js vitals) |
| `tailwindcss` | `^4.1.9` | Utility-first CSS styling framework |
| `@tailwindcss/postcss` | `^4.1.9` | Next-generation PostCSS plugin for Tailwind v4 |
| `postcss` | `^8.5.0` | CSS transformation engine |
| `tw-animate-css` | `1.3.3` | Keyframe animation utilities imported via CSS `@import 'tw-animate-css'` |

### 2.3 Dependencies Retained for Upcoming Phases
| Package Name | Installed Version | Rationale for Retention |
| :--- | :--- | :--- |
| `zod` | `3.25.67` | Core schema validation for upcoming student intake forms and API routes (Phase 4) |
| `react-hook-form` | `^7.60.0` | Performant, uncontrolled form management for Phase 4 student applications |
| `@hookform/resolvers` | `^3.10.0` | Connects Zod validation schemas directly into `react-hook-form` |
| Secondary Radix Primitives | Various | Installed atomic UI primitives (`alert-dialog`, `avatar`, `card`, `dialog`, etc.) reserved for upcoming student modals and admin dialogs |

---

## 3. Dependencies Removed (Conclusively Unused)

The following 7 packages were conclusively verified to have zero imports, zero configuration bindings, and zero runtime necessity:

| Package Removed | Category | Reason for Safe Removal |
| :--- | :--- | :--- |
| `@remix-run/react` | Phantom Framework | Remix web framework runtime accidentally injected by v0 generator templates. Not a Remix app. |
| `@sveltejs/kit` | Phantom Framework | SvelteKit runtime. Irrelevant in a Next.js application. |
| `svelte` | Phantom Framework | Svelte core compiler. Irrelevant in a React project. |
| `vue` | Phantom Framework | Vue 3 core runtime. Incompatible with React App Router. |
| `vue-router` | Phantom Framework | Vue client-side router. Irrelevant in Next.js. |
| `tailwindcss-animate` | Legacy Plugin | Tailwind v3 plugin (`require('tailwindcss-animate')`). The project uses Tailwind v4 with `tw-animate-css` imported directly in CSS. |
| `autoprefixer` | Redundant Tool | Standalone vendor prefixer. Tailwind v4's `@tailwindcss/postcss` uses Lightning CSS internally with built-in prefixing. |

**Command executed:**
```bash
pnpm remove @remix-run/react @sveltejs/kit svelte vue vue-router tailwindcss-animate autoprefixer
```

---

## 4. Lockfile Investigation & Deep Analysis

In Phase 2, committing `.eslintrc.json`, `eslint`, and `eslint-config-next` resulted in an addition of ~2,935 lines in `pnpm-lock.yaml`. An in-depth inspection of this delta was conducted to explain why the lockfile expanded:

### 4.1 The Mechanism of pnpm Lockfile Version 9
Unlike npm's flat `package-lock.json`, pnpm uses a content-addressable storage model that records:
1. Every resolved dependency package node (`packages:` section).
2. The exact topological dependency graph for each package, including peer dependency resolutions.
3. Checksums, tarball hashes, and dependency matrices for every supported operating system.

### 4.2 What `eslint-config-next` Actually Installs
`eslint-config-next` is not a single script; it is a meta-package that coordinates the entire Next.js static analysis ecosystem:
- **Core ESLint Plugins:** `eslint-plugin-react`, `eslint-plugin-react-hooks`, `eslint-plugin-next`, `eslint-plugin-jsx-a11y`, `eslint-plugin-import`.
- **TypeScript AST Parser:** `@typescript-eslint/parser`, `@typescript-eslint/eslint-plugin`, `@typescript-eslint/typescript-estree`, `@typescript-eslint/scope-manager`.
- **Parser Hierarchies:** `espree`, `acorn`, `acorn-jsx`, `doctrine`, `estraverse`.
- **Accessibility Engine:** `axe-core`, `aria-query`.

This chain introduced **319 transitive packages**. In pnpm's lockfile format, recording 319 package nodes with their respective integrity hashes, peer dependency configurations, and version bindings mathematically generates ~2,935 lines of YAML.

### 4.3 Lockfile Health Assessment
- **Reproducibility:** Confirmed 100% reproducible via `pnpm install --frozen-lockfile` (completed in 1.1s).
- **Runtime Isolation:** All 319 added packages reside exclusively in `devDependencies`. **Zero bytes were added to the production client JavaScript bundle.**

---

## 5. CSS Asset Consolidation

### 5.1 Duplication Analysis
- `styles/globals.css` (4,462 bytes)
- `app/globals.css` (4,462 bytes)

Binary comparison confirmed that both files were 100% identical duplicates.

### 5.2 Canonical Reference Check
- `app/layout.tsx` imports `./globals.css` (pointing to `app/globals.css`).
- `components.json` specifies `"css": "app/globals.css"`.
- No file in the repository imported `styles/globals.css`.

### 5.3 Resolution
`styles/globals.css` and the empty `styles/` directory were permanently deleted. The application now uses `app/globals.css` as its single, canonical stylesheet.

---

## 6. Files Modified in Phase 3

| File Path | Action |
| :--- | :--- |
| `package.json` | Removed 7 unused/phantom dependencies |
| `pnpm-lock.yaml` | Pruned transitive trees for removed packages |
| `styles/globals.css` | **Deleted** redundant duplicate stylesheet |
| `docs/PHASE_3_REPORT.md` | Created technical audit & verification document |

---

## 7. Verification Matrix

All four required validation commands were executed and passed with exit code 0:

| Step | Command | Result | Verification Details |
| :--- | :--- | :--- | :--- |
| **1. Frozen Lockfile** | `pnpm install --frozen-lockfile` | **PASS (Exit 0)** | Lockfile is in exact sync with `package.json`. Done in 1.1s. |
| **2. TypeScript** | `pnpm exec tsc --noEmit` | **PASS (Exit 0)** | Zero compilation errors across all source files. |
| **3. ESLint** | `pnpm lint` | **PASS (Exit 0)** | `✔ No ESLint warnings or errors`. |
| **4. Production Build** | `pnpm build` | **PASS (Exit 0)** | All 12 static routes compiled and prerendered cleanly. |

---

## 8. Remaining Technical Debt (For Upcoming Architecture Phases)

1. **Client-Side Mock Data:** State remains in-memory; refresh resets results (Phase 4/5 Domain & DB).
2. **Translation Type Refinement:** The temporary `(key: string): any` callable signature in `hooks/use-language.tsx` should be refactored into a strictly-typed key path generator once all consumers are migrated to standard object notation.
3. **Authentication & RBAC:** Admin portal remains publicly accessible without session checks (Phase 5 Auth).
