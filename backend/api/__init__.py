# Marker file that makes `api/` a real Python package.
#
# Vercel's Python builder only recognises a serverless function when the file
# it is pointed at by the `functions` block in vercel.json lives inside an
# importable package. Without this file the build fails with:
#
#   The pattern "api/index.py" defined in `functions` doesn't match any
#   Serverless Functions inside the `api` directory.
#
# Keep it empty — the WSGI callable itself lives in `index.py`.
