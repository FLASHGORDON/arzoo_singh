#!/usr/bin/env python3
"""
Pull Arzoo's Instagram media into the website.

  * hero reel/video  -> media/hero.mp4  (+ media/hero-poster.jpg)
  * gallery photos   -> images/look-1.jpg ... images/look-9.jpg
  * profile picture  -> images/arzoo.jpg   (auto mode only, if no portrait exists yet)
  * summary          -> media/instagram.json

Instagram hides media from logged-out visitors, so this uses YOUR saved login.

One-time setup:
    pip3 install instaloader
    instaloader --login YOUR_INSTAGRAM_USERNAME

MODE 1 — links (most reliable). Open her profile in the Instagram app, find the reel
with the most views (shown on the Reels tab) and the photos you love, copy their links:
    python3 tools/fetch_instagram.py YOUR_USERNAME \\
        --hero https://www.instagram.com/reel/XXXXXXXXX/ \\
        --photos https://www.instagram.com/p/AAAA/ https://www.instagram.com/p/BBBB/ ...

MODE 2 — automatic. Scans her profile, picks the most-viewed video and most-liked photos:
    python3 tools/fetch_instagram.py YOUR_USERNAME --auto
"""
import argparse
import json
import pathlib
import re
import sys
import time
import urllib.request

try:
    import instaloader
    from instaloader.exceptions import (ConnectionException, LoginRequiredException,
                                        ProfileNotExistsException, QueryReturnedNotFoundException)
except ImportError:
    sys.exit("Please run:  pip3 install instaloader")

PROFILE = "makeupartist_aarzoo"
MAX_POSTS = 200
N_PHOTOS = 9

ROOT = pathlib.Path(__file__).resolve().parent.parent
MEDIA, IMAGES = ROOT / "media", ROOT / "images"

BLOCKED_HELP = """
Instagram is refusing the request. This is a temporary block or rate limit, NOT a missing profile
(instaloader reports Instagram's 404/401 as "does not exist").

What helps:
  1. Wait 30–60 minutes without running instaloader, then try again.
  2. Refresh your login:   instaloader --login {user}
     Or reuse the login from a browser where you're signed in to Instagram:
         pip3 install browser_cookie3
         instaloader --load-cookies chrome      (or firefox / safari)
  3. Switch networks (e.g. phone hotspot) if your Wi-Fi IP has been flagged.
  4. Use link mode (--hero / --photos). It makes far fewer requests than --auto.
"""


def save(url: str, dest: pathlib.Path) -> None:
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
    with urllib.request.urlopen(req, timeout=60) as r, open(dest, "wb") as f:
        f.write(r.read())
    print(f"  saved {dest.relative_to(ROOT)}")


def shortcode(link: str) -> str:
    m = re.search(r"instagram\.com/(?:[^/]+/)?(?:p|reel|reels|tv)/([A-Za-z0-9_-]+)", link)
    return m.group(1) if m else link.strip("/ ")


def views(post) -> int:
    for attr in ("video_play_count", "video_view_count"):
        try:
            v = getattr(post, attr)
            if v:
                return int(v)
        except Exception:
            pass
    return 0


def first_image_url(post) -> str:
    if post.typename == "GraphSidecar":
        for node in post.get_sidecar_nodes():
            if not node.is_video:
                return node.display_url
    return post.url


def save_hero(post, summary) -> None:
    if not post.is_video:
        print(f"  ! {post.shortcode} is not a video; skipping as hero")
        return
    save(post.video_url, MEDIA / "hero.mp4")
    save(post.url, MEDIA / "hero-poster.jpg")
    summary["hero"] = {"shortcode": post.shortcode, "views": views(post), "caption": post.caption}


def save_photos(posts, summary) -> None:
    for n, post in enumerate(posts[:N_PHOTOS], 1):
        save(first_image_url(post), IMAGES / f"look-{n}.jpg")
        summary["photos"].append({"file": f"images/look-{n}.jpg", "shortcode": post.shortcode,
                                  "likes": post.likes, "caption": post.caption})


def run_links(L, args, summary) -> None:
    if args.hero:
        print("Hero video:")
        save_hero(instaloader.Post.from_shortcode(L.context, shortcode(args.hero)), summary)
    if args.photos:
        print("Gallery photos:")
        posts = []
        for link in args.photos:
            posts.append(instaloader.Post.from_shortcode(L.context, shortcode(link)))
            time.sleep(1.5)
        save_photos(posts, summary)


def run_auto(L, summary) -> None:
    profile = instaloader.Profile.from_username(L.context, PROFILE)
    print(f"Reading @{PROFILE} ({profile.mediacount} posts)…")
    videos, photos = [], []
    for i, post in enumerate(profile.get_posts()):
        if i >= MAX_POSTS:
            break
        (videos if post.is_video else photos).append(post)
        if i and i % 25 == 0:
            print(f"  …{i} posts scanned")
            time.sleep(3)
    if videos:
        top = max(videos, key=views)
        print(f"\nMost-viewed video: https://www.instagram.com/p/{top.shortcode}/  ({views(top):,} views)")
        save_hero(top, summary)
    print(f"\nTop {N_PHOTOS} photos by likes:")
    save_photos(sorted(photos, key=lambda p: p.likes, reverse=True), summary)
    portrait = IMAGES / "arzoo.jpg"
    if not portrait.exists():
        save(profile.profile_pic_url, portrait)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("login_user", help="your Instagram username (the one you ran `instaloader --login` with)")
    ap.add_argument("--hero", help="link to the reel to use as the opening video")
    ap.add_argument("--photos", nargs="+", help="links to posts to use as gallery photos (up to 9)")
    ap.add_argument("--auto", action="store_true", help="scan her profile and pick automatically")
    args = ap.parse_args()
    if not (args.auto or args.hero or args.photos):
        ap.error("give --hero/--photos links, or --auto")

    MEDIA.mkdir(exist_ok=True)
    IMAGES.mkdir(exist_ok=True)

    # max_connection_attempts=1: when Instagram blocks us, stop instead of hammering it with retries
    L = instaloader.Instaloader(quiet=True, max_connection_attempts=1,
                                download_comments=False, save_metadata=False)
    try:
        L.load_session_from_file(args.login_user)
    except FileNotFoundError:
        sys.exit(f"No saved session. Run first:  instaloader --login {args.login_user}")

    try:
        who = L.test_login()
    except ConnectionException:
        who = None
    if not who:
        sys.exit("Your saved Instagram login isn't being accepted right now.\n"
                 + BLOCKED_HELP.format(user=args.login_user))
    print(f"Logged in as {who}")

    summary = {"profile": PROFILE, "hero": None, "photos": []}
    try:
        run_auto(L, summary) if args.auto else run_links(L, args, summary)
    except (ProfileNotExistsException, QueryReturnedNotFoundException, LoginRequiredException, ConnectionException) as e:
        print(f"\nStopped: {e}")
        sys.exit(BLOCKED_HELP.format(user=args.login_user))
    finally:
        if summary["hero"] or summary["photos"]:
            (MEDIA / "instagram.json").write_text(json.dumps(summary, indent=2, ensure_ascii=False))

    print("\nDone. Open index.html to see it.")


if __name__ == "__main__":
    main()
