# Security Specification — Daily Expenses

## 1. Zero Sensitive Data Principle
The Daily Expenses application strictly adheres to the principle of **data minimization**:
- **NEVER ACCESSED OR STORED**: UPI PINs, banking passwords, CVVs, card numbers, OTPs, personal SMS conversations.
- Only transaction amounts, date/time, merchant names, and UPI reference IDs are extracted.

---

## 2. Authentication & Authorization
- **Passwords**: Hashed using `bcrypt` with salt rounds = 10. Passwords are never stored or logged in plaintext.
- **JWT Tokens**: Signed using 256-bit secret keys (`JWT_SECRET`) with configurable expiration (default `7d`).
- **Protected Endpoints**: All API routes require `Authorization: Bearer <token>` header verification.

---

## 3. Threat Mitigations
- **Rate Limiting**: Sliding window rate limiting applied across `/api` routes (default 300 requests per 15 minutes per IP).
- **SQL Injection**: All database queries use parameterized SQL statements.
- **XSS Protection**: React automatic JSX escaping prevents cross-site scripting.
- **Audit Logging**: Sensitive operations (login, registration, budget update, expense deletion) are logged to audit trail (`audit_logs`) without credential payload.
