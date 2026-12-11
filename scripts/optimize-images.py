#!/usr/bin/env python3
"""Batch image optimizer for scripts/sync-posts.mjs.

Reads a JSON array of tasks from stdin:
  [{"src": "/abs/in.png", "dst": "/abs/out.webp", "removeSrc": false}, ...]

Converts PNG/JPG/JPEG/GIF/WebP into web-optimized WebP (including animated WebP
for GIFs), using incremental mtime caching so repeated runs are near-instant.
"""
import json
import os
import shutil
import sys
from PIL import Image, ImageOps, ImageSequence

MAX_STATIC_WIDTH = 1600
MAX_GIF_WIDTH = 960
MAX_HUGE_GIF_WIDTH = 720
HUGE_GIF_BYTES = 4 * 1024 * 1024


def optimize_one(src: str, dst: str, remove_src: bool = False):
    os.makedirs(os.path.dirname(dst), exist_ok=True)
    src_stat = os.stat(src)
    src_bytes = src_stat.st_size

    # Skip if dst is already up-to-date and non-empty
    if os.path.abspath(src) != os.path.abspath(dst) and os.path.exists(dst):
        dst_stat = os.stat(dst)
        if dst_stat.st_size > 0 and dst_stat.st_mtime >= src_stat.st_mtime:
            if remove_src and os.path.exists(src):
                os.remove(src)
            return "skipped", src_bytes, dst_stat.st_size

    ext = os.path.splitext(src)[1].lower()
    if ext == ".svg":
        if os.path.abspath(src) != os.path.abspath(dst):
            shutil.copy2(src, dst)
        out_bytes = os.path.getsize(dst)
        if remove_src and os.path.abspath(src) != os.path.abspath(dst) and os.path.exists(src):
            os.remove(src)
        return "processed", src_bytes, out_bytes

    tmp_dst = f"{dst}.tmp.webp"
    try:
        with Image.open(src) as im:
            is_anim = bool(getattr(im, "is_animated", False)) and getattr(im, "n_frames", 1) > 1
            if is_anim:
                n_frames = getattr(im, "n_frames", 1)
                huge = src_bytes > HUGE_GIF_BYTES
                step = 2 if (huge and n_frames > 80) else 1
                max_w = MAX_HUGE_GIF_WIDTH if huge else MAX_GIF_WIDTH
                quality = 72 if huge else 76

                frames = []
                durations = []
                for idx, frame in enumerate(ImageSequence.Iterator(im)):
                    if idx % step != 0:
                        continue
                    dur = int(frame.info.get("duration", 80) or 80) * step
                    rgba = frame.convert("RGBA")
                    if rgba.width > max_w:
                        new_h = max(1, int(round(rgba.height * max_w / rgba.width)))
                        rgba = rgba.resize((max_w, new_h), Image.Resampling.LANCZOS)
                    frames.append(rgba)
                    durations.append(max(40, dur))

                if not frames:
                    raise ValueError("Animated image had 0 frames")

                frames[0].save(
                    tmp_dst,
                    format="WEBP",
                    save_all=True,
                    append_images=frames[1:],
                    duration=durations,
                    loop=0,
                    quality=quality,
                    method=4,
                )
            else:
                img = ImageOps.exif_transpose(im)
                has_alpha = img.mode in ("RGBA", "LA") or (
                    img.mode == "P" and "transparency" in img.info
                )
                img = img.convert("RGBA" if has_alpha else "RGB")
                if img.width > MAX_STATIC_WIDTH:
                    new_h = max(1, int(round(img.height * MAX_STATIC_WIDTH / img.width)))
                    img = img.resize((MAX_STATIC_WIDTH, new_h), Image.Resampling.LANCZOS)
                img.save(tmp_dst, format="WEBP", quality=82, method=4)

        # If source was already a smaller webp and not resized, keep original
        tmp_bytes = os.path.getsize(tmp_dst)
        if ext == ".webp" and tmp_bytes >= src_bytes and os.path.abspath(src) != os.path.abspath(dst):
            os.remove(tmp_dst)
            shutil.copy2(src, dst)
        else:
            os.replace(tmp_dst, dst)

        # Preserve mtime >= src mtime for clean incremental caching
        os.utime(dst, None)
        out_bytes = os.path.getsize(dst)

        if remove_src and os.path.abspath(src) != os.path.abspath(dst) and os.path.exists(src):
            os.remove(src)

        return "processed", src_bytes, out_bytes
    except Exception:
        if os.path.exists(tmp_dst):
            os.remove(tmp_dst)
        raise


def main():
    raw = sys.stdin.read().strip()
    tasks = json.loads(raw) if raw else []
    stats = {
        "processed": 0,
        "skipped": 0,
        "failed": 0,
        "bytesIn": 0,
        "bytesOut": 0,
        "errors": [],
    }
    for task in tasks:
        src = task["src"]
        dst = task["dst"]
        remove_src = bool(task.get("removeSrc", False))
        try:
            status, b_in, b_out = optimize_one(src, dst, remove_src)
            stats[status] += 1
            stats["bytesIn"] += b_in
            stats["bytesOut"] += b_out
        except Exception as exc:
            stats["failed"] += 1
            stats["errors"].append(f"{src} -> {dst}: {exc}")

    print(json.dumps(stats, ensure_ascii=False))
    if stats["failed"] > 0:
        sys.exit(1)


if __name__ == "__main__":
    main()
