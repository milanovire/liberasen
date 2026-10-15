# Liberasen

## Project Description

**Liberasen** is a travel booking platform that makes planning your next journey simple and convenient. Discover hotels, explore destinations, compare available rooms, and book accommodation that suits your needs.

With interactive maps powered by OpenStreetMap, you can explore hotel locations and nearby attractions to make more informed travel decisions. Manage your reservations and orders, keep track of booking statuses, and receive notifications to stay updated throughout the process.

Whether you're planning a weekend getaway, a business trip, or a longer vacation, Liberasen brings essential travel services together in one place, helping you spend less time organizing and more time looking forward to your next adventure.
## Key Features
- **Authentication and Authorization** — user registration, login, JWT-based authentication, and token refresh.
- **User Profile Management** — retrieve and update personal profile information.
- **Role-Based Access Control** — support for `USER`, `MANAGER`, `TRAVEL_AGENT`, and `ADMIN` roles.
- **User Administration** — retrieve users, update roles, and manage account statuses.
- **Travel Agent Management** — register clients and retrieve client lists associated with a travel agent.
- **User Statistics** — retrieve user counts by role and general administrative statistics.
- **Secure REST API** — protected endpoints with access restrictions based on user roles.

## Tech Stack

**Backend**
- Java 21
- Spring Boot
- Spring Security
- Spring Data JPA
- JWT
- Lombok

**Database**
- PostgreSQL 17.4

**Infrastructure and Tools**
- Docker
- Gradle

**Integration**
- REST API

## Architecture

User Service is an independent backend microservice within the Liberasen platform. It exposes REST endpoints for authentication and user management, persists user data in PostgreSQL, and enforces authorization rules using Spring Security.


## API Endpoints

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/auth/register` | Register a new user |
| `POST` | `/api/auth/login` | Authenticate a user |
| `POST` | `/api/auth/refresh` | Refresh authentication tokens |

### User Management

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/users/profile` | Retrieve the current user's profile |
| `PUT` | `/api/users/profile` | Update the current user's profile |
| `GET` | `/api/users/{id}` | Retrieve a user by ID (`ADMIN`/`MANAGER`) |
| `GET` | `/api/users` | Retrieve all users (`ADMIN`/`MANAGER`) |
| `GET` | `/api/users/role/{role}` | Retrieve users by role (`ADMIN`/`MANAGER`) |
| `GET` | `/api/users/email/{email}` | Retrieve a user by email |
| `PUT` | `/api/users/{id}/role` | Update a user's role (`ADMIN`) |
| `PUT` | `/api/users/{id}/status` | Update a user's status (`ADMIN`) |

### Travel Agent

| Method | Endpoint | Description |
|---|---|---|
| `POST` | `/api/users/travel-agent/register-client` | Register a client with a travel agent |
| `GET` | `/api/users/travel-agent/{travelAgentId}/clients` | Retrieve a travel agent's clients |

### Statistics

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/users/stats/count-by-role/{role}` | Retrieve user counts by role (`ADMIN`) |
| `GET` | `/api/users/admin/stats` | Retrieve general user statistics (`ADMIN`) |

## User Roles

- **USER** — manages their own profile and uses the platform as a customer.
- **MANAGER** — has access to user information and management operations permitted to managers.
- **TRAVEL_AGENT** — registers clients and accesses information about their associated clients.
- **ADMIN** — manages user roles and account statuses and accesses administrative statistics.