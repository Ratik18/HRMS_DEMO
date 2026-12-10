# Employee Service - RBAC and protected endpoints

Service: `hrms-employee-service` (port 8082) · Roles: `ADMIN`, `HR`, `EMPLOYEE` · Owner: Sabyasachi

## 1. How a request is checked

1. `JwtAuthenticationFilter` reads `Authorization: Bearer <token>`.
2. It validates the **signature** (HS256, same secret as the auth-service), the **expiry** and the required claims (`sub`, `exp`).
3. It reads the **`roles`** claim and creates the authorities `ROLE_ADMIN`, `ROLE_HR`, `ROLE_EMPLOYEE`. Unknown role values are ignored.
4. The authenticated user is stored in the Spring Security context. The user is identified by the **email in the token subject**.
5. `SecurityConfig` rejects any `/api/**` call whose token has no known role (403).
6. `@PreAuthorize` on each controller method applies the role rule and, for employee-owned data, the ownership rule (`AccessControlService`).

The employee-service never creates tokens. The id or email sent by the client is never trusted on its own: for own-record access the record's email must equal the email inside the verified token.

### JWT claims used

| Claim | Used for |
|---|---|
| `sub` | the user's email, matched with `employees.email` for own-profile access |
| `roles` | `["ADMIN"]`, `["HR"]` or `["EMPLOYEE"]` (a single `role` string is also accepted) |
| `exp` | required; expired tokens get 401 |
| `userId`, `employeeId`, `iat` | not used by this service yet |

## 2. Protected endpoints

Legend: **Yes** = allowed · **Own** = allowed only for the user's own record · **403** = Forbidden

| Method | Endpoint | ADMIN | HR | EMPLOYEE |
|---|---|---|---|---|
| GET | `/api/employees/me` | Yes* | Yes* | Yes |
| POST | `/api/employees` | Yes | Yes | 403 |
| GET | `/api/employees` | Yes | Yes | 403 |
| GET | `/api/employees/pagination` | Yes | Yes | 403 |
| GET | `/api/employees/department/{departmentId}` | Yes | Yes | 403 |
| GET | `/api/employees/status/{status}` | Yes | Yes | 403 |
| GET | `/api/employees/{id}` | Yes | Yes | Own |
| GET | `/api/employees/email/{email}` | Yes | Yes | Own |
| PUT | `/api/employees/{id}` | Yes | Yes | 403 |
| DELETE | `/api/employees/{id}` | Yes | Yes | 403 |
| GET, POST | `/api/departments` | Yes | Yes | 403 |
| GET, PUT, DELETE | `/api/departments/{id}` | Yes | Yes | 403 |
| GET, POST | `/api/designations` | Yes | Yes | 403 |
| GET, PUT, DELETE | `/api/designations/{id}` | Yes | Yes | 403 |
| POST | `/api/onboarding/employees/{employeeId}/tasks` | Yes | Yes | 403 |
| GET | `/api/onboarding/employees/{employeeId}/tasks` | Yes | Yes | Own |
| GET | `/api/onboarding/employees/{employeeId}/tasks/status?status=` | Yes | Yes | Own |
| GET | `/api/onboarding/tasks/{taskId}` | Yes | Yes | Own |
| PATCH | `/api/onboarding/tasks/{taskId}/status` | Yes | Yes | 403 |
| GET | `/actuator/health`, `/actuator/info` | public | public | public |

\* `/me` returns 404 when the account has no employee record (for example a pure admin account).

"Own" means: the employee record (or the onboarding task's employee) has the same email as the token subject.

## 3. Responses

| Situation | Status |
|---|---|
| No token, malformed token, wrong signature, expired token, missing `exp`/`sub` | 401 Unauthorized |
| Valid token but no known role | 403 Forbidden |
| Role not allowed for the endpoint | 403 Forbidden |
| EMPLOYEE requests another employee's record or task | 403 Forbidden (the service does not reveal whether it exists) |
| Record does not exist (ADMIN/HR) | 404 Not Found |
| Duplicate email / department / designation | 409 Conflict |
| Invalid body or enum value | 400 Bad Request |

All errors use the same JSON: `{ "timestamp", "status", "error", "message" }`.

## 4. Decisions made (confirm with the architect)

- EMPLOYEE can **read** their own profile only; they cannot update it (salary, department, status and email must stay HR-controlled).
- Department and designation endpoints are closed to EMPLOYEE, including reads.
- EMPLOYEE can view their own onboarding tasks but cannot change a task's status.
- DELETE of an employee is allowed for ADMIN and HR (matrix: "Manage employee records").
- Own-record access uses the token email. If the auth-service later adds a verified `employeeId` claim, `AccessControlService` is the single place to switch to it.
- A token without a role claim is rejected (403), even for own-profile calls.

## 5. How to test all three roles

Prerequisites: Postgres up, employee-service running on 8082. Postman or any REST client.

1. Generate tokens (Python 3 only), filling the Postman environment:
   `python docs/tools/generate_test_tokens.py --update-env docs/postman/Employee-Service-RBAC.postman_environment.json`
   This signs tokens with the secret in `application.yml`, so it works even before the auth-service issues roles. When the auth-service issues role claims, you can use its real tokens instead.
2. In Postman import `docs/postman/Employee-Service-RBAC.postman_collection.json` and the environment file, select the environment.
3. Run the collection (Runner) in order: `00 Setup`, `01 Authentication`, `02 EMPLOYEE`, `03 HR`, `04 ADMIN`, `05 Cleanup`. Each request has a test for its expected status.
4. If `00 Setup` returns 409, the employee with that email already exists. Delete it or generate tokens with another `--employee-email`.

### Result sheet (fill in after the run)

| Scenario | Expected | Actual | Pass/Fail |
|---|---|---|---|
| No token / malformed token | 401 | | |
| Invalid signature / expired token | 401 | | |
| Token without role | 403 | | |
| EMPLOYEE on ADMIN/HR-only endpoint | 403 | | |
| EMPLOYEE reads own profile (`/me`, `/{id}`, `/email/{email}`) | 200 | | |
| EMPLOYEE reads another employee | 403 | | |
| EMPLOYEE reads own / another's onboarding tasks | 200 / 403 | | |
| EMPLOYEE changes a task status | 403 | | |
| HR full flow (departments, designations, employees, onboarding) | 200/201/204 | | |
| ADMIN full flow | 200/201/204 | | |
| ADMIN/HR reads a missing employee | 404 | | |
| Duplicate employee email | 409 | | |

## 6. Known limitations

- Roles are read from the `roles` claim. Until the auth-service issues it, real login tokens have no role and every `/api/**` call returns 403. Use the generated test tokens meanwhile.
- The controllers still bind JPA entities from the request body (mass assignment) and return entities. Switching to the existing request/response DTOs would be the next hardening step.
- Rules use `@PreAuthorize`, which needs the compiler flag `-parameters` for `#id`; Spring Boot's parent POM already sets it.
