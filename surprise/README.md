# Surprise — Jemima's Birthday Page

Lightweight Flask app that serves a celebratory single-page site.

Setup

1. Create a virtual environment and install dependencies:

```bash
python -m venv .venv
.venv\Scripts\activate    # Windows
pip install -r requirements.txt
```

2. Run the app:

```bash
python app.py
```

Open http://127.0.0.1:5000/ in your browser.

Files added
- `app.py` — Flask entrypoint
- `templates/base.html` — base template (styles + scripts)
- `templates/index.html` — page content
- `static/style.css` — extracted styles
- `static/main.js` — extracted JS
- `requirements.txt`, `README.md`
