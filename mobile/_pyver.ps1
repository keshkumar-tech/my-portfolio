$out = & "c:\5 my-latest-portfolio-web\backend\.venv\Scripts\python.exe" --version 2>&1
[System.IO.File]::WriteAllText("c:\5 my-latest-portfolio-web\mobile\_pyver.txt", ($out | Out-String))
