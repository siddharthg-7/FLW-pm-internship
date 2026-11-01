# Application Route Architecture & URL Map
**Project:** PM Internship Scheme Recommendation Platform (`FLW-pm-internship`)  
**Phase:** 4 – Architecture Engineering & System Design  
**Author:** Senior Software Engineer (AI Pair Programmer)  
**Date:** November 2, 2026  
**Status:** Route Blueprint (Planning Phase)  

---

## 1. Existing Route Inventory & Current State

Currently, all routes are positioned flatly inside `app/` without route grouping or role-based directory isolation.

| Current Route Path | Source File | Rendering Mode | Access Level | Description & Current Responsibility |
| :--- | :--- | :--- | :--- | :--- |
| `/` | `app/page.tsx` | `"use client"` | Public | Landing page, Hero, Stats, Features, Search Form, Recommendation Results |
| `/about` | `app/about/page.tsx` | `"use client"` | Public | Static scheme overview and objectives |
| `/faq` | `app/faq/page.tsx` | `"use client"` | Public | Static frequently asked questions accordion |
| `/success-stories` | `app/success-stories/page.tsx` | `"use client"` | Public | Placement metrics and student testimonials |
| `/support` | `app/support/page.tsx` | `"use client"` | Public | Support channels and message contact form |
| `/login` | `app/login/page.tsx` | `"use client"` | Public | Student authentication input form |
| `/register` | `app/register/page.tsx` | `"use client"` | Public | Student onboarding intake form (currently missing password field) |
| `/forgot-password` | `app/forgot-password/page.tsx` | `"use client"` | Public | Password recovery request form |
| `/admin` | `app/admin/page.tsx` | `"use client"` | **Unprotected** | Administrative candidate review and metrics dashboard |
| `/admin/loading` | `app/admin/loading.tsx` | Client | Internal | Currently returns `null` |
| `*` (Not Found) | `app/not-found.tsx` | `"use client"` | Public | Custom 404 error page |

---

## 2. Proposed Target Route Architecture

In Next.js App Router, **Route Groups** (directories wrapped in parentheses like `(public)` or `(student)`) allow logical segregation of routes, layouts, and access guards **without affecting the URL path**.

```
app/
├── (public)/                               # Public Marketing & Informational Segment
│   ├── page.tsx                            # URL: / (Landing Page & Discovery)
│   ├── about/page.tsx                      # URL: /about
│   ├── faq/page.tsx                        # URL: /faq
│   ├── success-stories/page.tsx            # URL: /success-stories
│   └── support/page.tsx                    # URL: /support
│
├── (auth)/                                 # Authentication Segment
│   ├── login/page.tsx                      # URL: /login
│   ├── register/page.tsx                   # URL: /register
│   └── forgot-password/page.tsx            # URL: /forgot-password
│
├── (student)/                              # Protected Student Portal Segment
│   ├── layout.tsx                          # Shared student shell with sidebar & navigation
│   ├── dashboard/page.tsx                  # URL: /student/dashboard
│   ├── profile/page.tsx                    # URL: /student/profile
│   ├── applications/page.tsx               # URL: /student/applications
│   └── saved/page.tsx                      # URL: /student/saved
│
├── admin/                                  # Protected Administrative Segment
│   ├── layout.tsx                          # Shared admin shell with secure navigation & metrics
│   ├── page.tsx                            # URL: /admin (Dashboard Overview)
│   ├── internships/page.tsx                # URL: /admin/internships (CRUD Operations)
│   ├── students/page.tsx                   # URL: /admin/students (Candidate Directory)
│   └── analytics/page.tsx                  # URL: /admin/analytics (Program Reports)
│
├── api/                                    # Server-Side API Handlers
│   └── v1/
│       ├── auth/[...nextauth]/route.ts     # Auth callbacks, session verification
│       ├── internships/
│       │   ├── route.ts                    # GET (search/filter), POST (admin create)
│       │   └── [id]/route.ts               # GET (details), PUT (edit), DELETE (archive)
│       ├── recommendations/
│       │   └── route.ts                    # POST (weighted matching engine execution)
│       ├── applications/
│       │   ├── route.ts                    # GET (student list), POST (submit application)
│       │   └── [id]/route.ts               # PATCH (admin status update: shortlisted, etc.)
│       └── admin/
│           └── stats/route.ts              # GET (aggregated government program metrics)
│
├── error.tsx                               # Global root error boundary
├── loading.tsx                             # Global root loading skeleton
├── not-found.tsx                           # Global root 404 handler
└── layout.tsx                              # Root HTML shell, fonts, global providers
```

---

## 3. URL Stability & Preservation Guarantee

A critical engineering requirement is preserving existing URLs so that bookmarks, external government agency links, and search indexing are not broken during migration:

| External Public URL | Physical Directory | URL Preserved? |
| :--- | :--- | :---: |
| `https://domain.in/` | `app/(public)/page.tsx` | **YES** |
| `https://domain.in/about` | `app/(public)/about/page.tsx` | **YES** |
| `https://domain.in/faq` | `app/(public)/faq/page.tsx` | **YES** |
| `https://domain.in/success-stories` | `app/(public)/success-stories/page.tsx` | **YES** |
| `https://domain.in/support` | `app/(public)/support/page.tsx` | **YES** |
| `https://domain.in/login` | `app/(auth)/login/page.tsx` | **YES** |
| `https://domain.in/register` | `app/(auth)/register/page.tsx` | **YES** |
| `https://domain.in/admin` | `app/admin/page.tsx` | **YES** |

*How it works in Next.js:* Parentheses in folder names (e.g. `(public)`) are treated as route group conventions for organizational purposes only. Next.js completely omits the group name from the public URL.

---

## 4. Route Access Control Matrix

| Route Path | Allowed Roles | Unauthenticated Behavior | Unauthorized Behavior |
| :--- | :--- | :--- | :--- |
| `/(public)/*` | Anonymous, Student, Admin | Allowed | Allowed |
| `/(auth)/*` | Anonymous Only | Allowed | Redirect to `/student/dashboard` or `/admin` |
| `/student/*` | `STUDENT`, `ADMIN` | Redirect to `/login?callbackUrl=/student/...` | Return 403 Forbidden |
| `/admin/*` | `ADMIN` Only | Redirect to `/login?callbackUrl=/admin` | Return 403 Forbidden |
| `/api/v1/internships` (GET) | Anonymous, Student, Admin | Allowed | Allowed |
| `/api/v1/internships` (POST) | `ADMIN` Only | Return 401 Unauthorized | Return 403 Forbidden |
| `/api/v1/recommendations` | Anonymous, Student | Allowed (public guest query or saved student profile) | Allowed |
| `/api/v1/applications` | `STUDENT`, `ADMIN` | Return 401 Unauthorized | Return 403 Forbidden |
| `/api/v1/admin/*` | `ADMIN` Only | Return 401 Unauthorized | Return 403 Forbidden |

---

## 5. Segment Error Handling, Loading & Streaming

To avoid full-page whiteouts during network requests, each segment implements Next.js standard boundaries:

1. **`loading.tsx`:** Displays a skeleton UI while server data loads, enabling React Suspense streaming.
2. **`error.tsx`:** Catches uncaught runtime errors in that route segment without crashing the entire app layout, offering a "Try Again" recovery action.
3. **`not-found.tsx`:** Renders contextual 404 messages if a requested resource (e.g., an internship ID) does not exist in the database.
