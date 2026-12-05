# Amref Asset Management System

A full-stack internal tool for tracking company assets — adding, assigning, and returning equipment — built as part of the Amref Health Africa Attachee Developer Program.

## Tech Stack

- **Frontend:** React (Vite)
- **Backend:** .NET 8 Web API
- **Database:** MSSQL (SQL Server / SQL Server Express)
- **Auth:** JWT (JSON Web Tokens), roles: `Admin` and `Staff`

## Features

- Secure login with JWT authentication; passwords hashed, never stored in plain text
- Role-based access: Admins manage users, assets, categories, departments, and assignments; Staff can view assets/categories/departments and see their own assignment history
- Asset inventory with categories, serial numbers, and status tracking (Available / Assigned / Under Maintenance / Retired)
- Assign and return assets, with checks preventing an asset from being assigned twice or to something already unavailable
- Input validation on both frontend and backend (required fields, length limits, password strength, valid email format)
- Clean error handling — no raw stack traces or database errors are ever shown to the user

## Project Structure
Asset-Management-System/
├── backend/
│ ├── AssetManagement.API/ — Web API project (controllers, Program.cs, appsettings)
│ └── AssetManagement.Core/ — Models, DTOs, services, EF Core DbContext
└── frontend/
└── src/
├── pages/ — One component per route (Assets, Users, Departments, etc.)
├── components/ — Shared UI (Sidebar, Header, form pieces)
├── services/ — API call wrappers (one file per backend resource)
└── context/ — AuthContext (login state, JWT decoding)
## Prerequisites

- .NET 8 SDK
- Node.js
- SQL Server or SQL Server Express
- A code editor (VS Code / Visual Studio)

## Setup — Backend

1. Navigate to the backend project:
cd backend/AssetManagement.API

2. Update the connection string in `appsettings.Development.json` to match your local SQL Server instance:
```json
   "ConnectionStrings": {
     "DefaultConnection": "Server=localhost\\SQLEXPRESS;Database=AssetManagementDb;Trusted_Connection=True;TrustServerCertificate=True;"
   }
```
3. Apply migrations to create the database:
dotnet ef database update
4. Run the API:
dotnet run

   The API will be available at `http://localhost:5051`, with Swagger UI at `http://localhost:5051/swagger`.

## Setup — Frontend

1. Navigate to the frontend project:

cd frontend

2. Install dependencies:

npm install

3. Run the dev server:

npm run dev

   The app will be available at `http://localhost:5173`.

   > **Note:** if `npm run dev` fails with an `ENOENT` error related to a Python path, use this instead:
   > ```
   > node_modules/.bin/vite --host
   > ```

## Creating the First Admin Account

New users are created by an existing Admin (`POST /api/auth/register` requires Admin authentication) — there is no public self-registration, by design.

To bootstrap the very first Admin account on a fresh database:
1. Temporarily remove `[Authorize(Roles = "Admin")]` from the `Register` method in `AuthController.cs`
2. Restart the backend
3. Register your first Admin account via Swagger (`POST /api/auth/register`)
4. Restore `[Authorize(Roles = "Admin")]` on `Register` and restart the backend again

Once you have an Admin account, use it to create further accounts through the Users page or `POST /api/auth/register`.

## Password Requirements

Passwords must be at least 8 characters and include at least one uppercase letter, one lowercase letter, and one number.

## Roles & Permissions

| Action | Admin | Staff |
|---|---|---|
| View assets, categories, departments | ✅ | ✅ |
| Create/edit/delete assets, categories, departments | ✅ | ❌ |
| View own assignment history | ✅ | ✅ |
| View all assignments / assign assets to others | ✅ | ❌ |
| Manage users | ✅ | ❌ |

## Known Issues / Notes for the Team

- `AuthController.Register` and `UsersController.CreateUser` currently overlap in functionality (both create a user, both Admin-only) — worth consolidating in a future cleanup.
- CORS is currently configured for `http://localhost:5173` only. If your local Vite dev server picks a different port (e.g. because 5173 was already in use), update the CORS policy in `Program.cs` accordingly.

## Running Tests / Manual Verification

There is no automated test suite yet. Manual verification during development covered:
- Login/logout, JWT expiry, and tampered-token rejection
- Role-based access control across all pages and endpoints
- Input validation (empty fields, invalid formats, weak passwords)
- Foreign key constraint handling (e.g. attempting to delete a category still in use by assets)