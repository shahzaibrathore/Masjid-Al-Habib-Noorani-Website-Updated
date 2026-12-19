# 🕌 Masjid Al-Habib Noorani — Masjid Management System

A modern, responsive, full-stack web-based Masjid Management System designed to digitize mosque information, improve administrative workflows, organize financial records, and provide the community with easy access to important Masjid updates.

🌐 **Live Website:** https://masjid-al-habib-noorani.vercel.app

📂 **GitHub Repository:** https://github.com/shahzaibrathore/Masjid-Al-Habib-Noorani-Website-Updated

---

## 📌 1. Project Overview

Masjid Al-Habib Noorani is a web-based mosque information and management platform developed to bring important Masjid activities and administrative operations into one centralized digital system.

Traditionally, many mosque operations depend on paper records, manual calculations, physical noticeboards, and separate records maintained by administrators. These methods can make information difficult to access, update, organize, and maintain.

This project provides a centralized platform where:

- Community members can view important Masjid information.
- Visitors can check prayer timings, announcements, and activities.
- Administrators can manage Masjid-related records through an administrative portal.
- Financial information can be organized into funds, transactions, and expenses.
- Authorized administrators can manage protected information.
- Users can interact with an AI-powered assistant for general Masjid-related information.

The system combines a modern React frontend, a Node.js and Express backend, MongoDB database services, and cloud deployment through Vercel.

## 🎯 2. Project Objectives

The main objectives of this project are:

1. Digitize the Masjid's information and management processes.
2. Provide a centralized platform for public information.
3. Make prayer timings and announcements easily accessible.
4. Organize member, fund, transaction, and expense records.
5. Reduce dependency on manual paperwork and scattered records.
6. Provide an administrative interface for authorized users.
7. Protect sensitive financial and administrative information.
8. Maintain organized and consistent database records.
9. Provide a responsive interface for desktop and mobile devices.
10. Make the website accessible online without requiring the developer's personal computer to remain running.

## ❗ 3. Problems Identified and Solutions Implemented

| Problem | Solution |
|---|---|
| Masjid information was scattered across different sources. | Centralized public information website. |
| Prayer timings were not easily accessible online. | Dedicated prayer timing section. |
| Announcements depended on physical communication. | Digital announcements and activities sections. |
| Financial records were difficult to organize. | Database-backed funds, transactions, and expense records. |
| Manual record management could cause mistakes. | Structured data models and validation. |
| Administrative information required protection. | Admin authentication and protected API endpoints. |
| Browser-based storage was not suitable as the only central data store. | MongoDB Atlas integration for the primary backend data. |
| Website updates needed a centralized deployment workflow. | GitHub and Vercel integration. |
| Users needed an easier way to ask general questions. | AI-powered chat assistant integration. |
| Arabic text could display incorrectly. | Arabic text recovery and Amiri font styling. |

## ✨ 4. Main System Modules

### A. Public Website Module

This module is available to general visitors.

Features include:

- Masjid homepage.
- Masjid introduction and information.
- Prayer timings display.
- Announcements and updates.
- Activities and events information.
- Masjid history sections.
- Location and map-related information.
- Responsive website layout.
- Arabic calligraphy and Islamic design elements.

### B. Prayer Timings Module

Provides visitors with access to important prayer schedules.

The system supports displaying:

- Fajr
- Zuhr
- Asr
- Maghrib
- Isha
- Jummah timings

Prayer timing information is managed through the site's configuration and portal data.

### C. Announcements and Activities Module

Provides a centralized way to communicate Masjid-related updates.

It supports:

- Important announcements.
- Masjid activities.
- Community updates.
- Public information displayed on the homepage.

### D. Administration Module

The administrative portal provides authorized administrators with access to management functionality.

Administrative areas include:

- Dashboard and management interface.
- Member records.
- Fund records.
- Financial transactions.
- Expense records.
- Projects.
- Commitments.
- Administrative information.
- Religious staff information.
- Portal settings.
- Audit-related information.

Access to protected administrative operations is controlled through authentication and authorization checks.

### E. Member Management Module

This module organizes Masjid member records.

Member information can include:

- Member ID.
- Member name.
- Fund association.
- Phone number.
- Required contribution amount.
- Previous outstanding amount.
- Previous paid amount.
- Display and sorting order.

The system also maintains relationships between members and their associated transactions.

### F. Fund Management Module

The system organizes different Masjid funds.

Examples of fund categories include:

- Masjid Fund.
- Bazm Fund.
- Project-related funds.

Fund records provide a structured way to organize contributions and related financial information.

### G. Transaction Management Module

Maintains member-related financial transaction records.

Transaction information includes:

- Transaction ID.
- Member ID.
- Amount.
- Month key.
- Payment date.

Transactions are associated with members and funds to maintain organized financial records.

### H. Expense Management Module

Provides functionality for organizing Masjid expenses.

Expense records include:

- Expense ID.
- Fund ID.
- Expense name.
- Amount.
- Date.
- Details.
- Month key.

Administrative expense operations are connected to backend APIs and database validation.

### I. Projects and Commitments Module

Supports the organization of Masjid-related projects and financial commitments.

These records help administrators maintain information about ongoing initiatives and their associated financial activities.

### J. AI Chat Assistant Module

The website includes an AI-powered chat interface.

Technology used:

- Google Gemini API.
- Google GenAI SDK.
- React-based chat interface.
- Backend API integration.

The assistant is intended to help visitors understand general Masjid information and answer relevant questions using available public information.

Private administrative and financial records must not be exposed through public AI responses.

---

## 🏗️ 5. System Architecture

The application follows a frontend-backend-database architecture.

```text
                 USERS
                   |
                   v
             WEB BROWSER
                   |
                   v
       REACT + TYPESCRIPT FRONTEND
                   |
                   v
             BACKEND APIs
                   |
          +--------+--------+
          |                 |
          v                 v
     AUTHENTICATION      AI SERVICE
          |
          v
       NODE.JS
       EXPRESS
          |
          v
     MONGODB DRIVER
          |
          v
     MONGODB ATLAS
          |
          v
    MASJID DATABASE
```

### Frontend

The frontend is responsible for:

- Displaying the website.
- Managing page navigation.
- Rendering React components.
- Handling forms and user interactions.
- Displaying public and administrative interfaces.
- Communicating with backend APIs.

### Backend

The backend is responsible for:

- Handling API requests.
- Processing authentication.
- Validating incoming data.
- Performing database operations.
- Managing administrator sessions.
- Protecting sensitive operations.
- Connecting AI functionality with the application.

### Database

MongoDB Atlas stores structured application data in collections.

The backend communicates with MongoDB through the official MongoDB Node.js driver.

## 🛠️ 6. Technologies and Tools Used

### Frontend Technologies

| Technology | Purpose |
|---|---|
| HTML5 | Website structure |
| CSS3 | Styling and layouts |
| JavaScript | Programming logic |
| React.js | Component-based user interface |
| TypeScript | Type safety and application logic |
| Vite | Frontend development and production build |
| Tailwind CSS | Utility-based styling |
| Lucide React | Interface icons |
| GSAP | Animation functionality |
| Motion | UI animations |
| Three.js | 3D graphics capabilities |

### Backend Technologies

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend web server and routing |
| TypeScript | Backend development |
| REST APIs | Communication between frontend and backend |
| MongoDB Node.js Driver | Database connectivity |
| Vercel Functions | Production API hosting |

### Database Technologies

| Technology | Purpose |
|---|---|
| MongoDB | NoSQL database |
| MongoDB Atlas | Cloud database hosting |
| MongoDB Collections | Organized application records |
| MongoDB Transactions | Atomic multi-document operations where supported |

### Security Technologies

| Technology | Purpose |
|---|---|
| Argon2id | Secure password hashing |
| Express Session | Session management |
| Connect-Mongo | MongoDB-backed Express sessions |
| HTTP-only Cookies | Protect session cookies from JavaScript access |
| Helmet | HTTP security headers |
| Express Rate Limit | Request rate limiting |
| SameSite Cookie Policy | Helps protect against cross-site request forgery |
| HMAC | Hash-based message authentication for security-related records |

### Development and Deployment Tools

| Tool | Purpose |
|---|---|
| Visual Studio Code | Code editing |
| PowerShell | Development commands |
| Node.js | Runtime environment |
| npm | Package management |
| Git | Version control |
| GitHub | Source code hosting |
| Vercel | Website hosting and deployment |
| MongoDB Atlas | Cloud database management |
| Chrome | Website testing and debugging |

## 🗄️ 7. Database Design

The primary database is MongoDB Atlas.

**Database name:** `masjid_al_habib`

MongoDB is a NoSQL document-oriented database. Application information is organized into collections containing JSON-like BSON documents.

### Main Database Collections

| Collection | Purpose |
|---|---|
| `members` | Masjid member records |
| `transactions` | Member payment records |
| `funds` | Different Masjid funds |
| `expenses` | Masjid expense records |
| `other_fund_entries` | Additional fund entries |
| `commitments` | Financial commitments |
| `projects` | Masjid projects |
| `administrators` | Administrative information |
| `religious_staff` | Religious staff information |
| `admin_users` | Administrator login accounts |
| `admin_auth_sessions` | Authentication-related session records |
| `audit_logs` | Administrative activity records |
| `portal_settings` | Configurable website and portal information |

### Database Relationships

The system uses IDs to associate related documents.

Example:

```text
FUNDS
  |
  | fundId
  v
MEMBERS
  |
  | memberId
  v
TRANSACTIONS

FUNDS
  |
  | fundId
  v
EXPENSES
```

This structure helps organize financial information and maintain references between related records.

## 🔐 8. Authentication and Security

Security is important because the system handles administrative and financial information.

The application includes the following security mechanisms:

### Password Hashing

Administrator passwords are hashed using Argon2id.

Passwords are not intended to be stored as plain-text credentials.

### Session Management

The backend uses session-based authentication.

Session-related features include:

- HTTP-only cookies.
- Secure cookie configuration in production.
- SameSite cookie policy.
- Session expiration.
- MongoDB-backed session storage in the Express server.
- Server-side authentication checks.

### API Protection

Protected administrative endpoints perform authentication and authorization checks.

The backend also uses request validation and same-origin checks for relevant state-changing requests.

### Security Headers and Rate Limiting

Helmet is used for HTTP security headers, and Express Rate Limit is included for request rate limiting.

### Audit Logging

Administrative actions can be recorded in audit logs to support accountability and activity tracking.

**Security principle:** Public visitors should only receive information intended for public display. Sensitive administrative and financial data must remain protected.

## 🖥️ 9. Server-Side Implementation

The project contains a Node.js and Express server in:

`server.ts`

The Express server is responsible for the local application server workflow.

Its responsibilities include:

1. Creating the Express application.
2. Loading environment configuration.
3. Connecting to MongoDB Atlas.
4. Initializing session storage.
5. Configuring security middleware.
6. Handling server-side routes and requests.
7. Integrating the Vite development server.
8. Connecting backend functionality with the frontend.

### Important Backend Directories

```text
api/
|
|-- auth/
|   |-- login.ts
|   |-- logout.ts
|   |-- me.ts
|
|-- admin/
|   |-- data.ts
|   |-- members.ts
|   |-- expenses.ts
|   |-- audit.ts
|
|-- public/
|   |-- site-data.ts
|
|-- ai/
    |-- chat.ts
```

These API handlers provide backend functionality for authentication, administration, public information, and AI integration.

### API Overview

| API Endpoint | Purpose |
|---|---|
| `/api/auth/login` | Administrator login |
| `/api/auth/logout` | Administrator logout |
| `/api/auth/me` | Check current authentication |
| `/api/admin/data` | Administrative data access |
| `/api/admin/members` | Member management |
| `/api/admin/expenses` | Expense management |
| `/api/admin/audit` | Audit-related operations |
| `/api/public/site-data` | Public website data |
| `/api/ai/chat` | AI chat requests |

The exact supported HTTP methods and permissions depend on each API handler.

## ☁️ 10. Hosting and Deployment

The application uses GitHub and Vercel for source control and cloud deployment.

### Deployment Workflow

```text
Developer
    |
    v
Local Development
    |
    v
Git Commit
    |
    v
GitHub Repository
    |
    v
Push to main Branch
    |
    v
Vercel Deployment
    |
    v
Production Website
```

### Hosting Components

**GitHub**
- Stores source code.
- Maintains commit history.
- Tracks project changes.

**Vercel**
- Hosts the production website.
- Builds the frontend application.
- Supports serverless API functions.
- Provides deployment URLs.

**MongoDB Atlas**
- Hosts the cloud database.
- Stores application records.
- Allows the deployed backend to access database information.

### Live Deployment

https://masjid-al-habib-noorani.vercel.app

The production deployment is managed through Vercel.

The local Express server and Vercel production API deployment are separate execution environments. The production API handlers are located in the `api/` directory.

## 📁 11. Project Structure

```text
Masjid-Al-Habib-Noorani/
|
|-- api/
|   |-- auth/
|   |-- admin/
|   |-- public/
|   |-- ai/
|   |-- _lib/
|
|-- public/
|   |-- site-data.json
|
|-- scripts/
|   |-- mongodb-config.mjs
|   |-- database and maintenance scripts
|
|-- src/
|   |-- components/
|   |-- App.tsx
|   |-- main.tsx
|   |-- index.css
|   |-- data.ts
|   |-- types.ts
|
|-- index.html
|-- server.ts
|-- package.json
|-- package-lock.json
|-- tsconfig.json
|-- vite.config.ts
|-- vercel.json
|-- .env.example
|-- .gitignore
```

## ⚙️ 12. Installation and Setup

### Prerequisites

Install the following:

- Node.js
- npm
- Git
- MongoDB Atlas account
- Google Gemini API access if using the AI feature

### Step 1: Clone the Repository

```bash
git clone https://github.com/shahzaibrathore/Masjid-Al-Habib-Noorani-Website-Updated.git
```

### Step 2: Open Project Directory

```bash
cd Masjid-Al-Habib-Noorani-Website-Updated
```

### Step 3: Install Dependencies

```bash
npm install
```

### Step 4: Configure Environment Variables

Create a local `.env` file using `.env.example` as the reference.

Configure the required values for:

- MongoDB connection.
- Database configuration.
- Session secret.
- Google Gemini API credentials.
- Other required application settings.

Never upload `.env` or private credentials to GitHub.

### Step 5: Start the Development Server

```bash
npm run dev
```

The project uses `server.ts` to start the local Node.js/Express server.

### Step 6: Open the Website

```text
http://localhost:3000
```

The actual port may depend on the configured environment.

## 🧪 13. Testing and Build Verification

The project uses TypeScript checking and Vite production builds.

### TypeScript Check

```bash
npm run lint
```

This executes:

```bash
tsc --noEmit
```

It checks TypeScript errors without generating JavaScript output.

### Production Build

```bash
npm run build
```

This generates the production frontend build in the `dist/` directory.

### Preview Production Build

```bash
npm run preview
```

The Vite preview server can be used to inspect the generated frontend build.

## 🔄 14. Data Management and Backup

The application includes database maintenance and backup-related workflows.

Important considerations:

- Database records are managed through backend operations.
- Related records should maintain valid references.
- Financial changes should be validated before being committed.
- Sensitive records should not be exposed through public endpoints.
- Backup and restore operations should be performed carefully.
- Administrative actions should be auditable where supported.

## 📋 15. Functional Requirements

The main functional requirements include:

1. The system shall display Masjid information.
2. The system shall display prayer timings.
3. The system shall display announcements and activities.
4. The system shall provide an administrator login.
5. The system shall allow authorized administrators to access protected management features.
6. The system shall organize member records.
7. The system shall organize fund records.
8. The system shall maintain transaction information.
9. The system shall maintain expense information.
10. The system shall provide project and commitment records.
11. The system shall provide public AI chat functionality.
12. The system shall store application data in the configured database.

## ⚡ 16. Non-Functional Requirements

### Security
Protected information must only be accessible through authorized operations.

### Performance
The website should load efficiently and provide responsive interactions.

### Usability
The interface should be understandable for general visitors and administrators.

### Reliability
Database operations should validate data and handle failures safely.

### Maintainability
The application should use organized components, APIs, and database structures.

### Scalability
The architecture should support future improvements and additional management modules.

### Accessibility
The website should remain usable on common desktop and mobile screen sizes.

## 🚀 17. Future Improvements

Potential future enhancements include:

- More comprehensive reporting and analytics.
- Advanced role-based access control.
- Complete migration of remaining legacy data workflows.
- Automated financial report generation.
- Improved automated testing.
- Enhanced audit reporting.
- Better code splitting and frontend performance optimization.
- More advanced backup and disaster recovery.
- Additional mobile-friendly administrative features.
- Expanded AI assistant capabilities with strict data-access controls.

## 📚 18. Important Technical Notes

- MongoDB Atlas is the primary target database for the migrated backend.
- The repository includes both an Express-based local server and Vercel API handlers.
- Some legacy Firebase-related configuration or files may remain from earlier development. They should not be treated as the primary current database architecture.
- The project uses TypeScript in its React frontend and backend code.
- JavaScript is the runtime language after TypeScript compilation or execution.
- The website requires network connectivity for cloud-hosted services and database access.
- Features and permissions should be verified against their individual API implementations before extending the system.

## 👨‍💻 19. Developer

**Project:** Masjid Al-Habib Noorani — Masjid Management System

**Developer:** Shahzaib Shoaib

**University:** COMSATS University Islamabad, Wah Campus

**Program:** BS Software Engineering

**GitHub:** https://github.com/shahzaibrathore

---

## ❤️ 20. Project Purpose

This project aims to use modern web technologies to support Masjid administration, improve access to religious and community information, and organize important administrative operations in a centralized digital platform.

The goal is to make Masjid information more accessible, management more organized, and administrative workflows more maintainable through technology.

**May this project be a source of benefit for the Masjid and its community.**

🕌 *Masjid Al-Habib Noorani — Connecting the Masjid with its Community.*
