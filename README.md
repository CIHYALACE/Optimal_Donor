# Optimal Donor Platform

A full-stack community crowdfunding platform built with **Django REST Framework** and **React (Vite)** that connects donors with meaningful causes.

## Features

- **Authentication & User Profiles**
  - Email-based registration, activation, password reset, and JWT authentication with automatic token refresh & refresh-token blacklisting on logout (`/auth/logout/`)
  - Creator & donor dashboard profile (`/profile`) with KPI metrics, **My Campaigns**, **Donation History**, **Saved Causes**, inline profile/avatar settings, and account deletion
  - Role-based access control and object-level ownership permissions

- **Campaign Management**
  - Campaign studio (`/campaigns/create` & `/campaigns/:id/edit`) with live card preview, custom tags, and multi-image drag-and-drop upload + existing photo deletion
  - Discovery page (`/campaigns`) with category chips, search, tag/status filtering, sorting, and server-side pagination
  - Campaign progress updates / milestones (with optional photos), fullscreen image lightbox, bookmarks, and social sharing (Copy Link, WhatsApp, X)
  - Owner campaign cancellation (when `< 25%` funded)

- **Donation & Community System**
  - Atomic, concurrency-safe donations (`select_for_update`) with over-goal validation (refuses amounts above remaining goal), optional encouragement messages, anonymous giving, and automatic campaign completion
  - Optional **Stripe Checkout** integration (test/live mode via `.env`) with webhook & session confirmation and automatic local fallback
  - Interactive 1–5 star ratings (unique per user/campaign), comments, and campaign/comment reporting

- **In-App Moderation & Live Stats**
  - Staff moderation dashboard (`/admin-panel`) to resolve/delete reports, toggle featured campaigns, and manage categories & tags
  - Live aggregated platform statistics (`/stats/`) displayed on Home and About pages
  - OpenAPI 3 / Swagger documentation at `/api/docs/`
  - Light & Dark mode toggle with persisted theme preference and skeleton loading states

## Technology Stack

### Backend
- Django 5.1 + Django REST Framework
- SimpleJWT (with token rotation & blacklist) + Djoser
- `django-filter` + `drf-spectacular` (OpenAPI/Swagger)
- `Pillow` (server-side image validation) + `stripe` (optional Checkout)
- SQLite (local dev) / PostgreSQL (production ready)

### Frontend
- React 19 + Vite 6
- Redux Toolkit + centralized Axios client (with 401 refresh queue)
- React Router DOM 7 (with route-level lazy loading & protected routes)
- React Bootstrap 5 + custom design system (Light & Dark themes)

## Project Structure

```text
Optimal_Donor/
├── frontend/                  # React + Vite frontend
│   ├── src/
│   │   ├── api/               # Axios client & endpoint constants
│   │   ├── components/        # Layout, cards, sections, auth, UI (Theme, Feedback, Skeletons)
│   │   ├── layout/            # App router with lazy-loaded pages
│   │   ├── pages/             # Home, Explore, Details, Studio, Profile, Admin, Auth, About
│   │   ├── store/             # Redux store & slices
│   │   ├── style/             # Design tokens, light/dark themes & component styles
│   │   └── utils/             # Error formatting & media helpers
│   └── public/                # Static assets
│
└── optimalDonor/              # Django backend
    ├── core/                  # Campaigns, updates, bookmarks, donations, ratings, comments, reports, stats
    ├── users/                 # CustomUser, UserProfile, JWT logout & email templates
    └── optimalDonor/          # Settings, URLs & OpenAPI docs
```

## Getting Started

### Prerequisites
- Python 3.12+
- Node.js 18+ (npm)

### Backend Setup

```bash
cd optimalDonor
python3 -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
pip install -r Requirements.txt
cp .env.example .env      # Configure env vars (optional SMTP & Stripe keys)
python manage.py migrate
python manage.py runserver
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.example .env      # Default: VITE_API_BASE_URL=http://localhost:8000
npm run dev
```

- **Frontend:** http://localhost:5173/
- **Backend API:** http://localhost:8000/
- **API Docs (Swagger UI):** http://localhost:8000/api/docs/
- **Django Admin:** http://localhost:8000/admin/

## Testing & Verification

```bash
# Backend tests & OpenAPI schema validation
cd optimalDonor
./venv/bin/python manage.py test
./venv/bin/python manage.py spectacular --validate --file /dev/null

# Frontend lint & production build
cd frontend
npm run lint
npm run build
```

## Team Members
- Ahmed Soliman
- AbdelRahman Youssef
- Hosam Semry
- Mohamed Loay
- Amr Hosam
