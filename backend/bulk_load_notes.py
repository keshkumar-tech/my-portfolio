"""
Fast bulk loader for the big Note / NoteFolder tables.

The generic `load_chunked.py` does one round-trip per 200 rows, which over the
Neon *pooler* endpoint means hours for ~50k rows. This script instead builds a
single multi-row INSERT per batch (executemany via psycopg2/psycopg3
`execute_values`-style) with a large batch size, so we do ~20 round-trips total.

It is intentionally narrow: only the two flat Notes tables, no relations beyond
the FK `note.folder_id -> notefolder.id`.

Usage:
    python bulk_load_notes.py data_backup.json
"""
import json
import sys

import django

django.setup()

from django.db import connection  # noqa: E402

BATCH = 2000


def rows_from(objs, fields):
    """dumpdata object -> tuple in `fields` order.

    Each entry in `fields` is (source_key, column_name). The source is read
    from the object's top-level "pk" for the id column and from "fields" for
    everything else. A ForeignKey is a bare pk in dumpdata but a `*_id`
    column in Postgres, hence the explicit column mapping.
    """
    out = []
    for obj in objs:
        f = obj.get("fields", {})
        row = []
        for key, col in fields:
            if col == "id":
                row.append(obj.get("pk"))
            else:
                row.append(f.get(key))
        out.append(tuple(row))
    return out


def insert_many(table, fields, rows):
    cols = ", ".join(f'"{c}"' for c in fields)
    placeholders = "(" + ", ".join(["%s"] * len(fields)) + ")"
    sql = f'INSERT INTO "{table}" ({cols}) VALUES %s ON CONFLICT (id) DO NOTHING'

    import psycopg2.extras as extras  # psycopg2 is already a project dependency

    with connection.cursor() as cur:
        extras.execute_values(cur, sql, rows, page_size=len(rows))


def main():
    path = sys.argv[1] if len(sys.argv) > 1 else "data_backup.json"
    with open(path, encoding="utf-8") as fh:
        data = json.load(fh)

    folders = [o for o in data if o.get("model") == "core.notefolder"]
    notes = [o for o in data if o.get("model") == "core.note"]

    # --- NoteFolder -------------------------------------------------------
    ff = [("id", "id"), ("name", "name"), ("parent", "parent_id"),
          ("created_at", "created_at")]
    cols_f = [col for _key, col in ff]
    print(f"notefolder: {len(folders)} rows")
    for i in range(0, len(folders), BATCH):
        batch = rows_from(folders[i:i + BATCH], ff)
        insert_many("core_notefolder", cols_f, batch)
        print(f"  {min(i + BATCH, len(folders))}/{len(folders)}", flush=True)

    # --- Note -------------------------------------------------------------
    nf = [("id", "id"), ("folder", "folder_id"), ("title", "title"),
          ("file", "file"), ("content", "content"), ("created_at", "created_at")]
    cols_n = [col for _key, col in nf]
    print(f"note: {len(notes)} rows")
    for i in range(0, len(notes), BATCH):
        batch = rows_from(notes[i:i + BATCH], nf)
        insert_many("core_note", cols_n, batch)
        print(f"  {min(i + BATCH, len(notes))}/{len(notes)}", flush=True)

    print("DONE. notefolder:", len(folders), "note:", len(notes))


if __name__ == "__main__":
    main()
