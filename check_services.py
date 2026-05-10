#!/usr/bin/env python3
"""
Check the local stack without Docker:
- AI service on http://localhost:8000
- Backend and PostgreSQL through http://localhost:8080/api/health
"""
import sys
import time

import requests


def check_service(url, name, max_retries=5):
    for attempt in range(max_retries):
        try:
            response = requests.get(url, timeout=3)
            response.raise_for_status()
            detail = ""
            try:
                payload = response.json()
                if isinstance(payload, dict):
                    detail = f" - {payload}"
            except ValueError:
                pass
            print(f"OK {name}: {url}{detail}")
            return True
        except Exception as exc:
            print(f"Attempt {attempt + 1}/{max_retries}: {name} not ready ({exc})")
            time.sleep(2)

    print(f"ERROR {name}: {url}")
    return False


if __name__ == "__main__":
    print("=" * 50)
    print("Checking local services")
    print("=" * 50)

    all_ok = True
    all_ok &= check_service("http://localhost:8000/", "AI service")
    all_ok &= check_service("http://localhost:8080/api/health", "Backend + database")

    print("=" * 50)
    if all_ok:
        print("All local services are ready.")
        sys.exit(0)

    print("Some services are not ready.")
    sys.exit(1)
