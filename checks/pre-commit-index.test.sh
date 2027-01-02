#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)"
test_root="$(mktemp -d)"
trap 'rm -rf -- "${test_root}"' EXIT
test_repo="${test_root}/repo"
hook_log="${test_root}/hook.log"

git init --quiet "${test_repo}"
mkdir "${test_repo}/client"
cat > "${test_repo}/client/package.json" <<'JSON'
{
  "scripts": {
    "format:check": "node --check example.js",
    "lint": "node --check example.js"
  }
}
JSON

run_hook() {
  (cd -- "${test_repo}" && bash "${repo_root}/.githooks/pre-commit")
}

example="${test_repo}/client/example.js"
printf 'const value = ;\n' > "${example}"
git -C "${test_repo}" add -- client
printf 'const value = 1;\n' > "${example}"

if run_hook > "${hook_log}" 2>&1; then
  cat "${hook_log}" >&2
  echo "FAIL: the hook accepted invalid staged contents." >&2
  exit 1
fi
if ! grep -Fq 'SyntaxError' "${hook_log}"; then
  cat "${hook_log}" >&2
  echo "FAIL: the gate did not report the staged source error." >&2
  exit 1
fi
echo "PASS: invalid staged contents fail when the working copy is valid."

git -C "${test_repo}" add -- client/example.js
printf 'const value = ;\n' > "${example}"

if ! run_hook > "${hook_log}" 2>&1; then
  cat "${hook_log}" >&2
  echo "FAIL: the hook rejected valid staged contents." >&2
  exit 1
fi
if ! grep -Fq 'Running client: npm run lint' "${hook_log}"; then
  cat "${hook_log}" >&2
  echo "FAIL: the hook did not run the workspace gates." >&2
  exit 1
fi
echo "PASS: valid staged contents pass when the working copy is invalid."
