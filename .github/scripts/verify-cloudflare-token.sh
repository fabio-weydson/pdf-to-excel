#!/usr/bin/env bash
# Checks that CLOUDFLARE_API_TOKEN can reach the resources a deploy needs, and
# prints only the result and Cloudflare's error messages (never the token).
#
# Usage: verify-cloudflare-token.sh "Label=api/path" ...
#   e.g. "Pages project=accounts/$CLOUDFLARE_ACCOUNT_ID/pages/projects/my-site"
# Prefix a path with "POST " to send it as a POST with an empty-safe JSON body
# from $VERIFY_POST_BODY (used for D1's "SELECT 1"). A GET only proves read
# access; deploys also need write access, so check a harmless write endpoint too
# (e.g. the Pages upload-token, whose result is never printed).
set -uo pipefail

api="https://api.cloudflare.com/client/v4"
auth=(-H "Authorization: Bearer ${CLOUDFLARE_API_TOKEN}")

summary() {
  jq -r '"\(.success) | \((.errors // []) | map("\(.code) \(.message)") | join("; "))"' 2>/dev/null \
    || echo "false | unexpected response"
}

# User tokens and account-owned tokens are verified on different endpoints.
token=$(curl -s "${auth[@]}" "$api/user/tokens/verify" \
  | jq -r 'if .success then "user token, status=\(.result.status)" else empty end' 2>/dev/null)
if [ -z "$token" ]; then
  token=$(curl -s "${auth[@]}" "$api/accounts/${CLOUDFLARE_ACCOUNT_ID}/tokens/verify" \
    | jq -r 'if .success then "account token, status=\(.result.status)" else "not recognized" end' 2>/dev/null)
fi
echo "Token: ${token:-not recognized}"

failed=0
for pair in "$@"; do
  label=${pair%%=*}
  path=${pair#*=}
  if [[ $path == "POST "* ]]; then
    result=$(curl -s "${auth[@]}" -X POST -H "Content-Type: application/json" \
      -d "${VERIFY_POST_BODY:-{\}}" "$api/${path#POST }" | summary)
  else
    result=$(curl -s "${auth[@]}" "$api/$path" | summary)
  fi
  echo "$label: $result"
  if [[ $result != true* ]]; then
    echo "::error::Cloudflare token cannot access ${label} (${result}). Check its permissions and that its Account Resources include account ${CLOUDFLARE_ACCOUNT_ID}."
    failed=1
  fi
done
exit $failed
