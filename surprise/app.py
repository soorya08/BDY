from flask import Flask, render_template, request, redirect, url_for, flash
from werkzeug.utils import secure_filename
import os
from uuid import uuid4
from datetime import datetime
import json

app = Flask(__name__)
app.secret_key = 'dev'

# Upload configuration
UPLOAD_FOLDER = os.path.join(app.root_path, 'static', 'photos')
PHOTOS2_FOLDER = os.path.join(app.root_path, 'static', 'photos2')
ALLOWED_EXTENSIONS = {'png', 'jpg', 'jpeg', 'gif', 'svg', 'webp'}
os.makedirs(UPLOAD_FOLDER, exist_ok=True)
app.config['UPLOAD_FOLDER'] = UPLOAD_FOLDER

# Manifest file to track uploads metadata
MANIFEST_PATH = os.path.join(app.root_path, 'uploads.json')
BEAUTIFUL_MANIFEST = os.path.join(app.root_path, 'beautiful.json')


def allowed_file(filename):
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def append_manifest(entry: dict):
    try:
        if os.path.exists(MANIFEST_PATH):
            with open(MANIFEST_PATH, 'r', encoding='utf-8') as f:
                data = json.load(f)
        else:
            data = []
    except Exception:
        data = []

    data.append(entry)
    with open(MANIFEST_PATH, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def _load_json(path):
    try:
        if os.path.exists(path):
            with open(path, 'r', encoding='utf-8') as f:
                return json.load(f)
    except Exception:
        pass
    return []


def _write_json(path, data):
    with open(path, 'w', encoding='utf-8') as f:
        json.dump(data, f, ensure_ascii=False, indent=2)


def ensure_beautiful_manifest():
    if os.path.exists(BEAUTIFUL_MANIFEST):
        return
    # populate from existing uploads.json if any
    items = []
    try:
        entries = _load_json(MANIFEST_PATH)
        for e in entries:
            if e.get('collection') == 'beautiful' and e.get('filename'):
                items.append(e.get('filename'))
    except Exception:
        items = []
    # If there were no manifest entries, try seeding from static/photos2
    if not items:
        try:
            if os.path.exists(PHOTOS2_FOLDER):
                for fname in sorted(os.listdir(PHOTOS2_FOLDER), reverse=True):
                    if allowed_file(fname):
                        items.append(fname)
        except Exception:
            pass
    _write_json(BEAUTIFUL_MANIFEST, items)


def append_beautiful(filename: str):
    items = _load_json(BEAUTIFUL_MANIFEST)
    if filename not in items:
        items.append(filename)
        _write_json(BEAUTIFUL_MANIFEST, items)


def get_beautiful_latest(n=3):
    items = _load_json(BEAUTIFUL_MANIFEST)
    # return newest entries first
    return list(reversed(items))[:n]


ensure_beautiful_manifest()


def sync_photos2_into_manifest():
    """Ensure any image files present in static/photos2 are included in the beautiful manifest.

    This helps when the manifest was created earlier and doesn't include un-prefixed files
    that live in the photos2 folder (common on Windows copies).
    """
    try:
        items = _load_json(BEAUTIFUL_MANIFEST)
        changed = False
        if os.path.exists(PHOTOS2_FOLDER):
            for fname in sorted(os.listdir(PHOTOS2_FOLDER), reverse=True):
                if not allowed_file(fname):
                    continue
                if fname not in items:
                    items.append(fname)
                    changed = True
        if changed:
            _write_json(BEAUTIFUL_MANIFEST, items)
    except Exception:
        pass


sync_photos2_into_manifest()


# Note: one-off migration from `static/photos2` was previously run.
# The automatic startup migration has been removed to avoid repeated copies.


@app.route('/')
def index():
    # Provide latest 3 uploaded photos to the Surprise gallery (from beautiful manifest)
    beautiful_files = []
    try:
        for fname in get_beautiful_latest(3):
            if not allowed_file(fname):
                continue
            # prefer files in the primary uploads folder
            photos_path = os.path.join(app.config['UPLOAD_FOLDER'], fname)
            photos2_path = os.path.join(PHOTOS2_FOLDER, fname)
            if os.path.exists(photos_path):
                beautiful_files.append(f"photos/{fname}")
            elif os.path.exists(photos2_path):
                beautiful_files.append(f"photos2/{fname}")
    except Exception:
        beautiful_files = []

    return render_template('index.html', beautiful_photos=beautiful_files)


@app.route('/photos', methods=['GET', 'POST'])
def photos():
    if request.method == 'POST':
        if 'file' not in request.files:
            flash('No file part')
            return redirect(request.url)

        files = request.files.getlist('file')
        if not files or all((f.filename == '' for f in files)):
            flash('No selected file')
            return redirect(request.url)

        # Capture optional size/shape/collection choices from the form
        size = request.form.get('size') or 'medium'
        shape = request.form.get('shape') or 'rect'
        collection = request.form.get('collection') or None

        saved_any = False
        for file in files:
            if file and allowed_file(file.filename):
                original = secure_filename(file.filename)
                stamp = datetime.utcnow().strftime('%Y%m%d%H%M%S')
                unique = f"{stamp}_{uuid4().hex}_{original}"
                save_path = os.path.join(app.config['UPLOAD_FOLDER'], unique)
                file.save(save_path)

                # Append metadata to manifest for permanent record
                entry = {
                    'filename': unique,
                    'original': file.filename,
                    'uploaded_at': datetime.utcnow().isoformat() + 'Z',
                    'size': size,
                    'shape': shape
                }
                if collection:
                    entry['collection'] = collection
                # if this upload is meant for the Beautiful Moments collection,
                # add it to the dedicated manifest so the Surprise page can read it.
                try:
                    if collection == 'beautiful':
                        append_beautiful(unique)
                except Exception:
                    pass
                try:
                    append_manifest(entry)
                except Exception:
                    pass
                saved_any = True

        if saved_any:
            flash('File(s) uploaded successfully')
            # If upload was for the 'beautiful' collection, return to the main page
            if collection == 'beautiful':
                return redirect(url_for('index'))
            return redirect(url_for('photos'))
        else:
            flash('File type not allowed')
            return redirect(request.url)

    # GET — list files (show newest first)
    # Build a set of filenames that belong to the 'beautiful' collection (if manifest exists)
    beautiful_set = set()
    try:
        if os.path.exists(MANIFEST_PATH):
            with open(MANIFEST_PATH, 'r', encoding='utf-8') as f:
                data = json.load(f)
            for entry in data:
                if entry.get('collection') == 'beautiful' and entry.get('filename'):
                    beautiful_set.add(entry.get('filename'))
    except Exception:
        beautiful_set = set()

    files = []
    for fname in sorted(os.listdir(app.config['UPLOAD_FOLDER']), reverse=True):
        if not allowed_file(fname):
            continue
        # skip files that are part of the 'beautiful' collection
        if fname in beautiful_set:
            continue
        files.append(fname)
    return render_template('photos.html', files=files)


if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0')
