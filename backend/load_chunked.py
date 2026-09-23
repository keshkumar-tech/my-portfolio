"""
Load a Django dumpdata JSON file into the database in small chunks.

Why this exists: the Neon *pooler* endpoint drops a long-running connection when
one transaction tries to INSERT ~50k rows at once ("loaddata" then hangs with no
error and nothing committed). This script splits the dump by model, then writes
each model in batches and commits per batch, so no single transaction is long.

Usage:
    python load_chunked.py data_backup.json                 # everything
    python load_chunked.py data_backup.json core.project core.skill
    python load_chunked.py data_backup.json --skip core.note core.notefolder
"""
import json
import sys

import django

django.setup()

from django.db import transaction  # noqa: E402
from django.core.serializers import deserialize  # noqa: E402
from django.apps import apps  # noqa: E402

BATCH = 200  # rows committed per transaction — small enough for the pooler


def chunks(seq, size):
    for i in range(0, len(seq), size):
        yield seq[i:i + size]


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    flags = [a for a in sys.argv[1:] if a.startswith("--")]

    if not args:
        print("usage: python load_chunked.py <dump.json> [model ...] [--skip model ...]")
        sys.exit(1)

    path, wanted = args[0], args[1:]
    skip = []
    if "--skip" in flags:
        skip = sys.argv[sys.argv.index("--skip") + 1:]
        wanted = [w for w in wanted if w not in skip]

    print(f"reading {path} ...")
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)

    # Group by model, preserving file order inside each model.
    by_model = {}
    for obj in data:
        by_model.setdefault(obj.get("model", "?"), []).append(obj)

    if wanted:
        models = [m for m in wanted if m in by_model]
        missing = [m for m in wanted if m not in by_model]
        if missing:
            print(f"NOTE: not in dump -> {', '.join(missing)}")
    else:
        models = list(by_model.keys())

    grand_total = 0
    for model in models:
        objs = by_model[model]
        total = len(objs)
        if total == 0:
            continue

        # object-level deps first: a Profile needs its auth.User etc.
        print(f"\n=== {model}: {total} rows ===")
        done = 0

        # Resolve the real model class so we can delete cleanly on reload.
        try:
            app_label, model_name = model.split(".")
            model_cls = apps.get_model(app_label, model_name)
        except Exception:
            model_cls = None

        for batch in chunks(objs, BATCH):
            with transaction.atomic():
                for deserialized in deserialize("json", json.dumps(batch)):
                    try:
                        deserialized.save()
                        done += 1
                    except Exception as exc:  # noqa: BLE001
                        # Usually an IntegrityError from an already-loaded row.
                        print(f"   skip pk={deserialized.object.pk}: {exc}")
            print(f"   {done}/{total}", flush=True)
        grand_total += done

    print(f"\nDONE. objects written: {grand_total}")


if __name__ == "__main__":
    main()
