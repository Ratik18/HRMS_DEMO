#!/usr/bin/env python3
"""
Generate test JWTs (ADMIN, HR, EMPLOYEE + bad ones) for the employee-service RBAC tests.

DEV / TEST ONLY. It signs tokens with the shared secret from application.yml, exactly like the
auth-service does, so you can test the employee-service without depending on the auth-service.
Never use this against a real environment.

Usage (needs only Python 3, no extra packages):
    python generate_test_tokens.py --employee-email rbac.employee@linfoi.test
    python generate_test_tokens.py --update-env ../postman/Employee-Service-RBAC.postman_environment.json

The employee email must be the email of an employee record in the employee-service database
(the Postman "00 Setup" folder creates that record for you).
"""
import argparse
import base64
import hashlib
import hmac
import json
import re
import sys
import time
from pathlib import Path


def b64url(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).rstrip(b"=").decode()


def key_bytes(secret: str) -> bytes:
    """Same rule as JwtAuthenticationFilter.decodeSecret(): Base64 secret, else plain text."""
    try:
        decoded = base64.b64decode(secret, validate=True)
        if len(decoded) >= 32:
            return decoded
    except Exception:
        pass
    return secret.encode("utf-8")


def make_token(key: bytes, claims: dict) -> str:
    header = {"alg": "HS256", "typ": "JWT"}
    signing_input = (
        b64url(json.dumps(header, separators=(",", ":")).encode())
        + "."
        + b64url(json.dumps(claims, separators=(",", ":")).encode())
    )
    signature = hmac.new(key, signing_input.encode(), hashlib.sha256).digest()
    return signing_input + "." + b64url(signature)


def read_secret(explicit):
    if explicit:
        return explicit
    yml = Path(__file__).resolve().parents[2] / "src" / "main" / "resources" / "application.yml"
    match = re.search(r'secret:\s*"([^"]+)"', yml.read_text(encoding="utf-8"))
    if not match:
        sys.exit("Could not find security.jwt.secret in application.yml - pass --secret")
    return match.group(1)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--secret", help="JWT secret (default: read from application.yml)")
    parser.add_argument("--admin-email", default="rbac.admin@linfoi.test")
    parser.add_argument("--hr-email", default="rbac.hr@linfoi.test")
    parser.add_argument("--employee-email", default="rbac.employee@linfoi.test")
    parser.add_argument("--hours", type=float, default=24, help="token lifetime in hours (default 24)")
    parser.add_argument("--update-env", help="Postman environment JSON file to fill with the tokens")
    args = parser.parse_args()

    key = key_bytes(read_secret(args.secret))
    now = int(time.time())
    exp = now + int(args.hours * 3600)

    def claims(email, user_id, roles, expires=exp):
        data = {"sub": email, "userId": user_id, "iat": now, "exp": expires}
        if roles is not None:
            data["roles"] = roles
        return data

    tokens = {
        "adminToken": make_token(key, claims(args.admin_email, 1, ["ADMIN"])),
        "hrToken": make_token(key, claims(args.hr_email, 2, ["HR"])),
        "employeeToken": make_token(key, claims(args.employee_email, 3, ["EMPLOYEE"])),
        # valid signature but already expired -> expect 401
        "expiredToken": make_token(key, claims(args.admin_email, 1, ["ADMIN"], expires=now - 3600)),
        # signed with a DIFFERENT key -> expect 401
        "badSignatureToken": make_token(b"this-is-not-the-real-secret-key-0123456789", claims(args.admin_email, 1, ["ADMIN"])),
        # valid token but NO role -> expect 403
        "noRoleToken": make_token(key, claims(args.employee_email, 3, None)),
    }

    for name, token in tokens.items():
        print(f"{name}={token}\n")

    if args.update_env:
        path = Path(args.update_env)
        env = json.loads(path.read_text(encoding="utf-8"))
        values = {v["key"]: v for v in env["values"]}
        for name, token in tokens.items():
            if name in values:
                values[name]["value"] = token
        if "employeeEmail" in values:
            values["employeeEmail"]["value"] = args.employee_email
        path.write_text(json.dumps(env, indent=2), encoding="utf-8")
        print(f"Updated {path}")


if __name__ == "__main__":
    main()
