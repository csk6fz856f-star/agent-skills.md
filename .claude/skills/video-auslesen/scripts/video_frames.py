#!/usr/bin/env python3
"""Zerlegt ein beliebiges Video in nummerierte Einzelbilder und einen Kontaktabzug.

Nutzung:
    python3 -I video_frames.py <link-oder-datei> <ausgabeordner> [--max 12] [--scene 0.30] [--audio]

Quellen:
    - TikTok (vm.tiktok.com, tiktok.com/@…)  → nutzt den Skill tiktok-bilder (inkl. Foto-Karussells)
    - Instagram, YouTube/Shorts, Pinterest, X, Vimeo u. v. m. → yt-dlp
    - Lokale Datei (.mp4, .mov, .webm …) oder Bildordner/Bilder (.jpg, .png, .webp)

Ergebnis im Ausgabeordner (gleiches Format wie tiktok-bilder):
    meta.json, frames/NN.jpg (720 px), sheet.jpg (nummerierter Kontaktabzug)
    mit --audio zusätzlich audio.m4a (für eine spätere Transkription)

Benötigt: ffmpeg, ffprobe; für Web-Links yt-dlp (pip install yt-dlp).
Netz: Der Host der Plattform und ihr Medien-CDN müssen in der Umgebung freigegeben sein.
"""
import argparse
import datetime
import glob
import importlib.util
import json
import os
import re
import shutil
import subprocess
import sys
from urllib.parse import urlparse

HERE = os.path.dirname(os.path.abspath(__file__))
TIKTOK = os.path.join(HERE, "..", "..", "tiktok-bilder", "scripts", "tiktok_frames.py")
VIDEO_EXT = {".mp4", ".mov", ".m4v", ".webm", ".mkv", ".avi"}
IMAGE_EXT = {".jpg", ".jpeg", ".png", ".webp"}


def load_tiktok_module():
    """Bild-Funktionen (Szenenschnitt, Karussell, Kontaktabzug) aus tiktok-bilder wiederverwenden."""
    spec = importlib.util.spec_from_file_location("tiktok_frames", os.path.abspath(TIKTOK))
    mod = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(mod)
    return mod


def platform_of(src):
    if os.path.exists(src):
        return "datei"
    host = (urlparse(src).hostname or "").lower()
    for name, pat in [("tiktok", r"tiktok\.com$"), ("instagram", r"instagram\.com$|instagr\.am$"),
                      ("youtube", r"youtube\.com$|youtu\.be$"), ("pinterest", r"pinterest\.|pin\.it$"),
                      ("x", r"(^|\.)x\.com$|twitter\.com$"), ("vimeo", r"vimeo\.com$")]:
        if re.search(pat, host):
            return name
    return "web"


def from_ytdlp(src, work, platform):
    if not shutil.which("yt-dlp"):
        raise SystemExit("FEHLER: yt-dlp fehlt. Installieren: pip install yt-dlp")
    media = os.path.join(work, "media")
    os.makedirs(media, exist_ok=True)
    r = subprocess.run(["yt-dlp", "--no-playlist", "--no-progress", "-f", "mp4/best[height<=1080]/best",
                        "--write-info-json", "-o", os.path.join(media, "%(id)s.%(ext)s"), src],
                       capture_output=True, text=True)
    if r.returncode != 0:
        err = (r.stderr or r.stdout).strip().splitlines()[-3:]
        hint = ""
        if any(k in " ".join(err) for k in ("403", "Tunnel", "resolve", "Connection", "proxy")):
            hint = " → Host der Plattform/CDN in der Umgebung freigeben."
        if any(k in " ".join(err).lower() for k in ("login", "cookies", "private")):
            hint = " → Inhalt verlangt Anmeldung; Screenshot oder Datei hochladen ist die Alternative."
        raise SystemExit("FEHLER: Download fehlgeschlagen: " + " | ".join(err) + hint)
    info_file = next(iter(glob.glob(os.path.join(media, "*.info.json"))), None)
    info = json.load(open(info_file)) if info_file else {}
    files = [f for f in glob.glob(os.path.join(media, "*")) if not f.endswith(".json")]
    views, saves = info.get("view_count") or 0, info.get("save_count") or 0
    meta = {
        "link": src, "platform": platform, "url": info.get("webpage_url") or src,
        "author": info.get("uploader_id") or info.get("uploader") or info.get("channel"),
        "desc": info.get("description") or info.get("title"),
        "hashtags": info.get("tags") or [],
        "date": (datetime.datetime.strptime(info["upload_date"], "%Y%m%d").date().isoformat()
                 if info.get("upload_date") else None),
        "views": views, "likes": info.get("like_count"), "saves": saves or None,
        "save_rate_pct": round(saves / views * 100, 2) if views and saves else None,
        "type": "video", "duration_s": info.get("duration"), "id": info.get("id"),
    }
    return meta, files


def from_file(src, platform):
    if os.path.isdir(src):
        files = sorted(f for f in glob.glob(os.path.join(src, "*")) if os.path.splitext(f)[1].lower() in IMAGE_EXT)
        kind = "photo"
    else:
        ext = os.path.splitext(src)[1].lower()
        files, kind = [src], ("photo" if ext in IMAGE_EXT else "video")
        if ext not in IMAGE_EXT | VIDEO_EXT:
            raise SystemExit(f"FEHLER: Dateityp {ext} wird nicht unterstützt.")
    meta = {"link": os.path.abspath(src), "platform": platform, "url": None,
            "author": None, "desc": os.path.basename(src.rstrip("/")), "hashtags": [],
            "date": datetime.date.today().isoformat(), "views": None, "likes": None,
            "saves": None, "save_rate_pct": None, "type": kind, "id": None}
    return meta, files


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("src", help="Link oder lokale Datei/Ordner")
    ap.add_argument("out")
    ap.add_argument("--max", type=int, default=12)
    ap.add_argument("--scene", type=float, default=0.30)
    ap.add_argument("--audio", action="store_true", help="Tonspur als audio.m4a mit ablegen")
    ap.add_argument("--keep-work", action="store_true")
    a = ap.parse_args()
    platform = platform_of(a.src)

    if platform == "tiktok":
        args = [sys.executable, "-I", os.path.abspath(TIKTOK), a.src, a.out, "--max", str(a.max),
                "--scene", str(a.scene)] + (["--keep-work"] if a.keep_work else [])
        sys.exit(subprocess.call(args))

    tk = load_tiktok_module()
    out = os.path.abspath(a.out)
    work, frames = os.path.join(out, ".work"), os.path.join(out, "frames")
    shutil.rmtree(frames, ignore_errors=True)
    os.makedirs(frames, exist_ok=True)
    os.makedirs(work, exist_ok=True)

    meta, files = from_file(a.src, platform) if platform == "datei" else from_ytdlp(a.src, work, platform)
    if not files:
        raise SystemExit("FEHLER: Keine Mediendatei erhalten.")
    videos = [f for f in files if os.path.splitext(f)[1].lower() in VIDEO_EXT]
    if videos:
        dur, got = tk.video_frames(videos[0], frames, a.max, a.scene)
        meta["duration_s"] = round(dur, 1)
        if a.audio:
            tk.run(["ffmpeg", "-loglevel", "error", "-y", "-i", videos[0], "-vn", "-c:a", "aac",
                    os.path.join(out, "audio.m4a")], check=False)
    else:
        meta["type"] = "photo"
        got = tk.photo_frames(files, frames)
    final, sheet = tk.finalize(got, frames, out) if got else ([], None)
    meta.update({"frames": len(final), "errors": []})
    json.dump(meta, open(os.path.join(out, "meta.json"), "w"), ensure_ascii=False, indent=2)
    if not a.keep_work:
        shutil.rmtree(work, ignore_errors=True)

    print(json.dumps({k: meta.get(k) for k in ("platform", "url", "author", "date", "type", "views",
                                               "likes", "saves", "save_rate_pct", "frames")}, ensure_ascii=False))
    print("Beschreibung:", (meta.get("desc") or "")[:300])
    if sheet:
        print("Kontaktabzug:", sheet)
        print("Einzelbilder:", frames)
    if not final:
        sys.exit(2)


if __name__ == "__main__":
    main()
