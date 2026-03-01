Why run a local static server?

Some browsers restrict fetch() and other features when opening files via file://. The project uses runtime includes (Assets/js/includes.js) and Chart.js from a CDN. Running a tiny local static server ensures predictable behavior and enables features like fetch(), module loading, and CDN access.

Quick ways to serve the project (Windows / PowerShell):

Option A — Python (recommended if installed)

1. Open PowerShell in the project folder (the folder that contains index.html).
2. Run:

```powershell
python -m http.server 8000
```

3. Open http://localhost:8000 in your browser.

Option B — Node (if you have Node.js)

1. Open PowerShell in the project folder.
2. Install http-server once (optional):

```powershell
npm install -g http-server
```

3. Start server:

```powershell
http-server -p 8000
```

Or run without global install using npx:

```powershell
npx http-server -p 8000
```

4. Open http://localhost:8000 in your browser.

Option C — Built-in PowerShell (simple, no dependencies)

This uses .NET's simple file server (PowerShell 7+ recommended):

```powershell
# For PowerShell 7+
Start-Process -NoNewWindow -FilePath "dotnet" -ArgumentList "serve", "--urls", "http://localhost:8000"
```

Notes:
- If you want the server to serve from a different port, change 8000 to your preferred port.
- If you need to support fully offline usage (no CDN), consider copying vendor files (Chart.js) into `Assets/vendor/` and update pages to load the local copy instead of CDN.

If you'd like, I can:
- Add a lightweight npm package.json with a "serve" script.
- Vendor a local copy of Chart.js to `Assets/vendor/chart.min.js` and update pages to prefer the local file.
- Create a PowerShell helper script that tries Python or Node automatically.

Tell me which of these you'd like me to add and I'll implement it now.