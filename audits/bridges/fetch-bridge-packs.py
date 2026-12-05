#!/usr/bin/env python3
"""Read-only, rate-limited pack mirror. State and complete bodies stay local."""
import argparse
import csv
import email.utils
import json
from pathlib import Path
import re
import sqlite3
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

ORIGIN = "https://app.mapkoon.com/tessynav-roads/p/"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("keys", type=Path)
parser.add_argument("checkpoint", type=Path)
parser.add_argument("--batch", type=int, default=250)
parser.add_argument("--pause", type=float, default=2.0)
parser.add_argument("--interval", type=float, default=0.35)
args = parser.parse_args()
if args.batch < 1 or args.interval < 0.25 or args.pause < 0:
    parser.error("batch must be positive and interval must be at least 0.25 s")

with args.keys.open() as source:
    keys = sorted({record["pack"] for record in csv.DictReader(source)})
if any(not re.fullmatch(r"-?\d+_-?\d+", key) for key in keys):
    parser.error("invalid pack key")
args.checkpoint.parent.mkdir(parents=True, exist_ok=True)
with sqlite3.connect(args.checkpoint) as state:
    state.execute("CREATE TABLE IF NOT EXISTS packs (key TEXT PRIMARY KEY, status INTEGER, body BLOB)")
    done = {key for key, in state.execute("SELECT key FROM packs")}
    remaining = [key for key in keys if key not in done]
    if not remaining:
        print("No pending requests", flush=True)
    consecutive_failures = 0
    for count, key in enumerate(remaining, 1):
        started = time.monotonic()
        try:
            request = Request(ORIGIN + key + ".json", headers={"User-Agent": "MapKoon bridge inventory audit"})
            with urlopen(request, timeout=20) as response:
                body = response.read()
            pack = json.loads(body)
            if not isinstance(pack.get("b"), list) or not isinstance(pack.get("cb"), dict):
                raise ValueError("bridge fields missing")
            state.execute("INSERT INTO packs VALUES (?, 200, ?)", (key, body))
            consecutive_failures = 0
        except HTTPError as error:
            if error.code == 404:
                state.execute("INSERT INTO packs VALUES (?, 404, NULL)", (key,))
                consecutive_failures = 0
            elif error.code in (429, 503):
                retry = error.headers.get("Retry-After", "")
                try:
                    seconds = int(retry) if retry.isdigit() else email.utils.parsedate_to_datetime(retry).timestamp() - time.time()
                except (TypeError, ValueError):
                    seconds = 60
                state.commit()
                cooldown = max(60, int(seconds) + 1)
                print(f"HTTP {error.code} at {key}. Resume in at least {cooldown} seconds.", flush=True)
                break
            else:
                consecutive_failures += 1
                print(f"Pending {key}: HTTP {error.code}", flush=True)
        except (TimeoutError, URLError, ValueError) as error:
            consecutive_failures += 1
            print(f"Pending {key}: {error}", flush=True)
        state.commit()
        if consecutive_failures >= 3:
            print("Stopped after three consecutive failures", flush=True)
            break
        if count % args.batch == 0:
            print(f"{len(done) + count}/{len(keys)} requests attempted including checkpoint", flush=True)
            time.sleep(args.pause)
        time.sleep(max(0, args.interval - (time.monotonic() - started)))
    print(dict(state.execute("SELECT status,count(*) FROM packs GROUP BY status")), flush=True)
