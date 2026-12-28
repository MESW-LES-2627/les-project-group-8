#!/usr/bin/env bash
# The throwaway local Supabase (ADR 0005) that the e2e specs (frontend/e2e/run.sh)
# and the backend's integration tests (Backend CI, docs/testing.md) run against: ES256
# signing keys like the hosted project (ADR 0001), and every file in
# backend/migrations/ applied in sorted order, the sign-up trigger included.
# Needs Docker and the Supabase CLI. Runs from the repository root wherever it
# is called from.
#
#   scripts/local-supabase.sh start    a fresh stack, migrated; a leftover one is stopped first
#   scripts/local-supabase.sh migrate  applies the migrations again, e.g. after `supabase db reset`
#   scripts/local-supabase.sh env      prints KEY=value lines for Flask, its tests and the e2e fixtures
set -euo pipefail
export LC_ALL=C # sorts 003_ before 003a_, the order the hosted project was migrated in
cd "$(dirname "$0")/.."

signing_keys() {
	local keys=supabase/signing_keys.json
	if [ ! -s "$keys" ]; then
		echo '[]' > "$keys"
		# Removed on failure, or the next run would see a non-empty file and skip this.
		supabase gen signing-key --algorithm ES256 --append < /dev/null || { rm -f "$keys"; exit 1; }
	fi
}

# Colima's VM has its own clock. timesyncd steers it by NTP, away from the host's by up to the 100 ms Lima
# tolerates; when it runs ahead, Flask, on the host, answers 401 to a token Auth just issued (#766). So
# timesyncd is stopped until the VM restarts, the rate it left is reset (adjtimex mode 2, frequency 0), and
# Lima alone keeps the host's time. The whole second starts the VM slightly behind, which is harmless.
sync_clock() {
	local context profile
	context=$(docker context show)
	[[ $context == colima* ]] || return 0
	profile=${context#colima}
	profile=${profile#-}
	colima ssh --profile "${profile:-default}" -- sudo sh -c "
		systemctl stop systemd-timesyncd &&
		python3 -c 'import ctypes; ctypes.CDLL(None).adjtimex((ctypes.c_long * 26)(2))' &&
		date -s @$(date +%s)" < /dev/null > /dev/null
}

# Auth asks Kong for our email templates as it starts, usually before Kong listens, and then sends Supabase's
# default emails for 10 s or more (#766). Kong is up by now, so a restarted Auth gets ours.
reload_email_templates() {
	local jwks_url
	docker restart "supabase_auth_$(project_id)" > /dev/null
	jwks_url=$(print_env | sed -n 's/^JWKS_URL=//p')
	curl -fsS --retry 30 --retry-delay 1 --retry-all-errors -o /dev/null "$jwks_url"
}

project_id() { sed -n 's/^project_id = "\(.*\)"$/\1/p' supabase/config.toml; }

# psql inside the database container, so the host needs no Postgres client.
migrate() {
	local db
	db=supabase_db_$(project_id)
	for migration in backend/migrations/*.sql; do
		echo "Applying $migration"
		docker exec -i "$db" \
			psql -q -U postgres -d postgres -v ON_ERROR_STOP=1 < "$migration"
	done
}

# Unquoted values, so the lines also suit $GITHUB_ENV. Prefixed while read, because
# the CLI's API_URL is Supabase's while the frontend's is Flask's.
print_env() {
	local status
	status=$(supabase status -o env) # assigned first, so set -e stops here if it fails
	eval "$(sed 's/^/LOCAL_/' <<< "$status")"
	cat <<-EOF
		DATABASE_URL=$LOCAL_DB_URL
		JWKS_URL=$LOCAL_API_URL/auth/v1/.well-known/jwks.json
		SUPABASE_URL=$LOCAL_API_URL
		SUPABASE_PUBLISHABLE_KEY=$LOCAL_PUBLISHABLE_KEY
		SUPABASE_KEY=$LOCAL_SECRET_KEY
	EOF
}

case "${1:-}" in
	start)
		signing_keys
		# A stack left over from a killed run would already hold the migrations.
		supabase stop --no-backup > /dev/null 2>&1 || true
		sync_clock
		supabase start
		reload_email_templates
		migrate
		;;
	migrate) migrate ;;
	env) print_env ;;
	*)
		echo "usage: $0 start|migrate|env" >&2
		exit 2
		;;
esac
