#!/usr/bin/env bash
set -euo pipefail

: "${FIREBASE_PROJECT_ID:?Set FIREBASE_PROJECT_ID}"
: "${FIRESTORE_BACKUP_URI:?Set FIRESTORE_BACKUP_URI to an existing gs:// export path}"

if [[ "${CONFIRM_RESTORE:-}" != "YES" ]]; then
  echo "Restore may overwrite documents with matching IDs. Set CONFIRM_RESTORE=YES to continue." >&2
  exit 1
fi

if [[ "$FIRESTORE_BACKUP_URI" != gs://* ]]; then
  echo "FIRESTORE_BACKUP_URI must start with gs://." >&2
  exit 1
fi

if ! command -v gcloud >/dev/null 2>&1; then
  echo "gcloud CLI is required for Firestore imports." >&2
  exit 1
fi

gcloud firestore import "$FIRESTORE_BACKUP_URI" \
  --project="$FIREBASE_PROJECT_ID" \
  --database="(default)"
