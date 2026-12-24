@echo off
cd /d "%~dp0"
where uv >nul 2>nul
if errorlevel 1 goto standard
if not exist .venv\Scripts\python.exe uv venv .venv --python 3.14
uv pip install --python .venv\Scripts\python.exe -r requirements.txt || goto failed
goto launch
:standard
if not exist .venv\Scripts\python.exe python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt || goto failed
:launch
echo Open http://127.0.0.1:8743 when ready
.venv\Scripts\python.exe -m uvicorn app:app --port 8743
:failed
pause
