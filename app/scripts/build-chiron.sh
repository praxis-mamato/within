#!/usr/bin/env bash
# Regenerates src/astro/chiron.data.ts: Chiron's heliocentric J2000 ecliptic x/y/z every 40 days (TT),
# from Swiss Ephemeris (https://github.com/aloistr/swisseph, seas_18.se1). Needs git, make, a C compiler, python3.
set -euo pipefail
work=$(mktemp -d)
git clone -q --depth 1 https://github.com/aloistr/swisseph.git "$work/swe"
make -s -C "$work/swe" swetest >/dev/null
"$work/swe/swetest" -edir"$work/swe/ephe" -bj2414940.5 -pD -hel -j2000 -true -fX -n2005 -s40 -head > "$work/chiron.txt"
python3 -I - "$work/chiron.txt" "$(dirname "$0")/../src/astro/chiron.data.ts" <<'PY'
import base64, struct, sys
rows = [list(map(float, l.split())) for l in open(sys.argv[1]) if l.strip()]
b = base64.b64encode(b''.join(struct.pack('<3f', *r) for r in rows)).decode()
lines = [b[i:i + 120] for i in range(0, len(b), 120)]
with open(sys.argv[2], 'w') as f:
    f.write("""/**
 * Chiron's heliocentric position, J2000 ecliptic x/y/z in AU, every 40 days (TT) from JD 2414940.5
 * (Oct 1899) through 2119. Little-endian float32 triples, base64. Generated from Swiss Ephemeris
 * (seas_18.se1, built on JPL data) with app/scripts/build-chiron.sh; Swiss Ephemeris itself is not shipped.
 */
export const CHIRON_START_JD = 2414940.5;
export const CHIRON_STEP_DAYS = 40;
export const CHIRON_COUNT = %d;
export const CHIRON_XYZ_B64 =
""" % len(rows))
    f.write('  ' + ' +\n  '.join("'%s'" % l for l in lines) + ';\n')
PY
rm -rf "$work"
