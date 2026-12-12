#!/usr/bin/env bash
set -euo pipefail

: "${FIREBASE_PROJECT_ID:?Set FIREBASE_PROJECT_ID}"
: "${FIRESTORE_BACKUP_BUCKET:?Set FIRESTORE_BACKUP_BUCKET to a Google Cloud Storage bucket name}"

if ! command -v gcloud >/dev/null 2>&1; then
  echo "gcloud CLI is required for Firestore exports." >&2
  exit 1
fi

timestamp="$(date -u +%Y%m%dT%H%M%SZ)"
prefix="${FIRESTORE_BACKUP_PREFIX:-firestore-backups}"
backup_uri="gs://${FIRESTORE_BACKUP_BUCKET}/${prefix}/${timestamp}"

gcloud firestore export "$backup_uri" \
  --project="$FIREBASE_PROJECT_ID" \
  --database="(default)"

printf 'Firestore export completed: %s\n' "$backup_uri"
