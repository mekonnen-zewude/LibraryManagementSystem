# Debre Berhan University Library Management System (DBU-LMS)

A modern, fully functional Library Management System for **Debre Berhan University (DBU)**, built with **HTML5, CSS3 and Vanilla JavaScript** only (no frameworks). All data is persisted in the browser's **LocalStorage**.

## How to Run

Just open `index.html` in any modern browser. No build step or server needed.

> Tip: If your browser blocks LocalStorage for `file://` pages, serve the folder with any static server, e.g. `npx serve library-management-system`.

## Demo Accounts

| Role | Username | Password |
|------|----------|----------|
| Administrator | `admin` | `admin123` |
| Librarian | `jdoe` | `pass123` |
| Librarian | `mgray` | `pass123` |
| Librarian | `akhan` | `pass123` |

You can also log in with the account email (e.g. `admin@dbu.edu.et`).

## Features

### Administrator
- Dashboard with live statistics (computed from stored data, not hardcoded)
- Book management: add, edit, delete, search, category filter, details, availability
- Student management: register, edit, delete, search, per-student borrowing history
- Librarian management: add staff (auto-creates a login), edit, delete
- Reports: date-filtered activity, top borrowers, category breakdown, fines, printable
- Settings: library info, borrowing duration, daily fine, max books/student, password change, data export/reset

### Librarian
- View and register books, search catalog
- Issue books (availability, per-student limits and duplicate check enforced)
- Record returns with automatic overdue days and fine calculation
- View borrowing history and overdue list

### System
- Role-based access control (unauthorized pages redirect)
- Automatic availability updates on issue/return
- Overdue and fine calculations driven by Settings
- Confirmations before all destructive actions
- Fully responsive (desktop, tablet, mobile) with off-canvas sidebar
- Toast notifications, modal forms, form validation

## Included Sample Data
- 20 books across 10 categories
- 10 students
- 3 librarians
- 10 borrowing records (6 active - 2 overdue, 4 returned, some with fines)

## Design

Navy blue, white and gold university theme (DBU colors). A placeholder logo is
provided at `assets/images/dbu-logo.svg` - replace it with the official
Debre Berhan University logo if available.

## Structure

```
library-management-system/
|- index.html            # Landing page
|- login.html            # Login (role select, show/hide password)
|- pages/                # dashboard, books, students, librarians,
|                        # borrowing, returns, overdue, reports, settings
|- css/
|  |- style.css          # Design tokens, components, login/landing, DBU theme
|  |- dashboard.css      # Shell, sidebar, cards, tables, charts, DBU accents
|  |- responsive.css     # Breakpoints
|- js/
|  |- storage.js         # LocalStorage layer + seed data + DBU migration
|  |- auth.js            # Session, login, role guard
|  |- app.js             # Shared layout, modals, toasts, helpers
|  |- login-page.js      # Login page behaviour
|  |- <page>.js          # One controller per page
|- assets/images, assets/icons
|- README.md
```

## Tech Notes
- Data is seeded on first load; the demo data can be restored anytime from Settings -> Reset Data.
- A one-time migration updates browser data from the previous (GVU) branding to DBU.
- Fines: `$dailyFine x overdue days` (default $0.50/day).
- Availability = `book.quantity - active borrowings`, recomputed live.
