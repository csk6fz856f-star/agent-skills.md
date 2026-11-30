#!/usr/bin/env python3
"""Zerlegt einen TikTok-Post (Video oder Foto-Karussell) in einzelne Bilder.

Nutzung:
    python3 -I tiktok_frames.py <tiktok-link> <ausgabeordner> [--max 12] [--scene 0.30]

Ergebnis im Ausgabeordner:
    meta.json      Ersteller, Beschreibung, Datum, Aufrufe, Likes, Speicherungen, Speicherquote, Hashtags
    frames/NN.jpg  einzelne Bilder (720 px breit), bei Videos an Szenenwechseln geschnitten
    sheet.jpg      nummerierter Kontaktabzug aller Bilder (Nummer = Datei frames/NN.jpg)
    (Rohvideo, Seite und Cookies liegen nur temporär in <ausgabeordner>/.work und werden gelöscht,
     außer mit --keep-work)

Benötigt: curl, ffmpeg, ffprobe. Netzwerk-Freigaben: vm.tiktok.com, www.tiktok.com
und die CDN-Hosts (z. B. p16-common-sign.tiktokcdn-us.com, v16-webapp-prime.us.tiktok.com).
"""
import argparse
import datetime
import glob
import json
import math
import os
import re
import shutil
import subprocess
import sys
from urllib.parse import urlparse

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")
FONTS = ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
         "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"]


def run(cmd, check=True):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if check and r.returncode != 0:
        raise RuntimeError(f"{cmd[0]} fehlgeschlagen: {r.stderr.strip()[-400:]}")
    return r


def curl(url, out=None, cookies=None, referer=None, follow=True):
    cmd = ["curl", "-sS", "-A", UA, "-w", "%{http_code} %{redirect_url}", "--max-time", "60"]
    if follow:
        cmd.append("-L")
    if cookies:
        cmd += ["-b", cookies, "-c", cookies]
    if referer:
        cmd += ["-e", referer]
    cmd += ["-o", out or os.devnull, url]
    r = run(cmd, check=False)
    parts = (r.stdout or "000").split(" ", 1)
    return parts[0], (parts[1] if len(parts) > 1 else ""), r.stderr.strip()


def resolve(link):
    code, redirect, err = curl(link, follow=False)
    if code == "000":
        raise SystemExit(f"FEHLER: {urlparse(link).hostname} nicht erreichbar ({err}). Host in der Umgebung freigeben.")
    url = redirect or link
    m = re.search(r"tiktok\.com/(@[^/]+)/(video|photo)/(\d+)", url)
    if not m:
        raise SystemExit(f"FEHLER: Kein TikTok-Post erkannt in {url}")
    return m.group(1), m.group(2), m.group(3)


def load_item(user, pid, work):
    page, jar = os.path.join(work, "page.html"), os.path.join(work, "cookies.txt")
    # Auch Foto-Posts liefern ihre Daten nur unter /video/<id> serverseitig aus.
    code, _, err = curl(f"https://www.tiktok.com/{user}/video/{pid}", page, cookies=jar)
    if code != "200":
        raise SystemExit(f"FEHLER: Seite nicht geladen (HTTP {code}) {err}")
    html = open(page, encoding="utf-8", errors="ignore").read()
    m = re.search(r'id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>(.*?)</script>', html, re.S)
    if not m:
        raise SystemExit("FEHLER: Keine Post-Daten in der Seite (TikTok hat das Format geändert oder blockt).")
    scope = json.loads(m.group(1)).get("__DEFAULT_SCOPE__", {})
    item = scope.get("webapp.video-detail", {}).get("itemInfo", {}).get("itemStruct")
    if not item:
        raise SystemExit("FEHLER: Post nicht gefunden (gelöscht, privat oder regional gesperrt).")
    return item, jar


def meta_of(item, link, user, kind, pid):
    s = item.get("stats", {})
    views, saves = int(s.get("playCount", 0) or 0), int(s.get("collectCount", 0) or 0)
    return {
        "link": link,
        "url": f"https://www.tiktok.com/{user}/{kind}/{pid}",
        "author": item.get("author", {}).get("uniqueId"),
        "desc": item.get("desc"),
        "hashtags": [t.get("hashtagName") for t in item.get("textExtra", []) if t.get("hashtagName")],
        "date": datetime.datetime.fromtimestamp(int(item.get("createTime", 0)), datetime.timezone.utc).date().isoformat(),
        "views": views,
        "likes": int(s.get("diggCount", 0) or 0),
        "saves": saves,
        "save_rate_pct": round(saves / views * 100, 2) if views else None,
        "music": item.get("music", {}).get("title"),
        "type": "photo" if item.get("imagePost") else "video",
        "duration_s": item.get("video", {}).get("duration"),
    }


def download(item, jar, media):
    os.makedirs(media, exist_ok=True)
    errors, files = [], []
    images = item.get("imagePost", {}).get("images", [])
    if images:
        for i, img in enumerate(images, 1):
            out = os.path.join(media, f"img{i:02d}.jpg")
            hosts = []
            for u in img.get("imageURL", {}).get("urlList", []):
                code, _, _ = curl(u, out)
                hosts.append(urlparse(u).hostname)
                if code == "200":
                    files.append(out)
                    break
            else:
                errors.append(f"Bild {i}: nicht ladbar über {sorted(set(hosts))}")
        return files, errors
    v = item.get("video", {})
    out = os.path.join(media, "video.mp4")
    tried = []
    for u in (v.get("playAddr"), v.get("downloadAddr")):
        if not u:
            continue
        tried.append(urlparse(u).hostname)
        code, _, _ = curl(u, out, cookies=jar, referer="https://www.tiktok.com/")
        if code == "200" and os.path.getsize(out) > 10000:
            return [out], errors
    errors.append(f"Video nicht ladbar über {sorted(set(tried))}")
    return files, errors


def video_frames(video, frames, max_n, scene):
    dur = float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                     "-of", "csv=p=0", video]).stdout.strip() or 0)
    # 1) Szenenwechsel (jeder neue Look/Schnitt) + erstes Bild
    run(["ffmpeg", "-loglevel", "error", "-y", "-i", video, "-vf",
         f"select='eq(n,0)+gt(scene,{scene})',scale=720:-2", "-fps_mode", "vfr",
         os.path.join(frames, "s%03d.jpg")], check=False)
    got = sorted(glob.glob(os.path.join(frames, "s*.jpg")))
    # 2) Zu wenige Schnitte (z. B. ein durchgehendes Video): gleichmäßig verteilen
    if len(got) < min(6, max_n):
        for f in got:
            os.remove(f)
        n = max(4, min(max_n, int(math.ceil(dur)) or 4))
        run(["ffmpeg", "-loglevel", "error", "-y", "-i", video, "-vf",
             f"fps={n}/{max(dur, 1):.3f},scale=720:-2", "-frames:v", str(n),
             os.path.join(frames, "s%03d.jpg")])
        got = sorted(glob.glob(os.path.join(frames, "s*.jpg")))
    # 3) Zu viele: gleichmäßig ausdünnen
    if len(got) > max_n:
        keep = {got[round(i * (len(got) - 1) / (max_n - 1))] for i in range(max_n)}
        for f in got:
            if f not in keep:
                os.remove(f)
        got = sorted(keep)
    return dur, got


def photo_frames(files, frames):
    got = []
    for f in files:
        w = run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries",
                 "stream=width", "-of", "csv=p=0", f], check=False).stdout.strip()
        if not w.isdigit() or int(w) < 200:  # Platzhalter/Icons überspringen
            continue
        out = os.path.join(frames, f"s{len(got) + 1:03d}.jpg")
        run(["ffmpeg", "-loglevel", "error", "-y", "-i", f, "-vf", "scale=720:-2", out])
        got.append(out)
    return got


def finalize(got, frames, out_dir):
    final = []
    for i, f in enumerate(got, 1):
        dst = os.path.join(frames, f"{i:02d}.jpg")
        os.replace(f, dst)
        final.append(dst)
    font = next((f for f in FONTS if os.path.exists(f)), None)
    tiles = []
    for i, f in enumerate(final, 1):
        t = os.path.join(frames, f".t{i:02d}.png")
        label = (f",drawbox=x=0:y=0:w=46:h=34:color=black@0.75:t=fill,"
                 f"drawtext=fontfile={font}:text='{i}':x=12:y=6:fontsize=24:fontcolor=white") if font else ""
        run(["ffmpeg", "-loglevel", "error", "-y", "-i", f, "-vf",
             "scale=300:533:force_original_aspect_ratio=decrease,pad=300:533:(ow-iw)/2:(oh-ih)/2:color=white"
             + label, t])
        tiles.append(t)
    cols = min(4, len(tiles)) or 1
    rows = math.ceil(len(tiles) / cols)
    sheet = os.path.join(out_dir, "sheet.jpg")
    run(["ffmpeg", "-loglevel", "error", "-y", "-pattern_type", "glob", "-i",
         os.path.join(frames, ".t*.png"), "-vf", f"tile={cols}x{rows}:padding=6:color=white",
         "-frames:v", "1", sheet])
    for t in tiles:
        os.remove(t)
    return final, sheet


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("link")
    ap.add_argument("out")
    ap.add_argument("--max", type=int, default=12, help="höchstens so viele Bilder (Standard 12)")
    ap.add_argument("--keep-work", action="store_true", help="Rohdateien behalten")
    ap.add_argument("--scene", type=float, default=0.30, help="Schwelle für Szenenwechsel 0–1 (Standard 0.30)")
    a = ap.parse_args()
    for tool in ("curl", "ffmpeg", "ffprobe"):
        if not shutil.which(tool):
            raise SystemExit(f"FEHLER: {tool} fehlt.")
    out = os.path.abspath(a.out)
    work = os.path.join(out, ".work")
    frames, media = os.path.join(out, "frames"), os.path.join(work, "media")
    os.makedirs(work, exist_ok=True)
    shutil.rmtree(frames, ignore_errors=True)
    os.makedirs(frames, exist_ok=True)

    user, kind, pid = resolve(a.link)
    item, jar = load_item(user, pid, work)
    meta = meta_of(item, a.link, user, kind, pid)
    files, errors = download(item, jar, media)
    if meta["type"] == "video" and files:
        dur, got = video_frames(files[0], frames, a.max, a.scene)
        meta["duration_s"] = round(dur, 1)
    else:
        got = photo_frames(files, frames)
    final, sheet = finalize(got, frames, out) if got else ([], None)
    meta.update({"frames": len(final), "errors": errors})
    json.dump(meta, open(os.path.join(out, "meta.json"), "w"), ensure_ascii=False, indent=2)

    print(json.dumps({k: meta[k] for k in ("url", "author", "date", "type", "views", "likes",
                                           "saves", "save_rate_pct", "frames")}, ensure_ascii=False))
    print("Beschreibung:", meta["desc"])
    if sheet:
        print("Kontaktabzug:", sheet)
        print("Einzelbilder:", frames)
    for e in errors:
        print("WARNUNG:", e, "→ fehlenden CDN-Host in der Umgebung freigeben.", file=sys.stderr)
    if not a.keep_work:
        shutil.rmtree(work, ignore_errors=True)
    if not final:
        sys.exit(2)


if __name__ == "__main__":
    main()
