# Generic Drools Rule Management Platform

A reusable UI-driven rule engine service for multiple applications and business scenarios.

## Stack
- Next.js 15 + TypeScript
- Spring Boot 3.5 + Kotlin 2.2 + Java 21 + Gradle
- Drools 10.1
- MongoDB 8

## Fastest run with Docker
```bash
docker compose up --build
```
Open http://localhost:3000.

## Local run
1. Start MongoDB: `docker compose up -d mongodb`
2. Backend: `cd backend && gradle clean bootRun`
3. Frontend: `cd frontend && npm install && npm run dev`

## Generic flow
1. Enter an application key, rule key, conditions, and actions in the UI.
2. The UI sends JSON to `POST /api/rules`.
3. Kotlin validates the configuration and generates DRL dynamically.
4. Drools compiles the DRL before it is saved.
5. MongoDB stores immutable versions. Submitting the same application key + rule key creates a new active version and deactivates the old one.
6. Any application calls `POST /api/evaluations/{applicationKey}` with arbitrary JSON input.
7. Drools loads only that application's active rules and returns outputs and matched rule names.

## Example scenarios
- Loan: age >= 21 and income >= 30000 => eligibility = ELIGIBLE
- Support: severity == CRITICAL => queue = P1
- Insurance: claimAmount > 100000 => review = MANUAL
- E-commerce: customerType == VIP => discount = 15

## APIs
- `GET /api/rules?applicationKey=loan-app`
- `POST /api/rules`
- `PATCH /api/rules/{id}/status?active=false`
- `POST /api/evaluations/{applicationKey}`
- `GET /api/executions?applicationKey=loan-app`
- `GET /actuator/health`

See `samples/` for request examples.
