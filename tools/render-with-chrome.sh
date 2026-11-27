#!/usr/bin/env bash
# Render gig images with headless Chrome. No server needed.
#   design/<seller>/<gig>/gig-N.html  ->  export/<seller>/<gig>-N.png  (1280x769)
# The easiest way is still `npm start` and the web page.
#
# Usage (Git Bash), from the project root:
#   bash tools/render-with-chrome.sh                                                # every gig in design/
#   bash tools/render-with-chrome.sh design/saria/ai-agentic-voice-docs             # one gig folder
#   bash tools/render-with-chrome.sh design/saria/ai-agentic-voice-docs/gig-1.html  # one file
#
# Same thing as PowerShell commands (one file). Chrome doesn't create folders,
# so the first line makes the export folder:
#   New-Item -ItemType Directory -Force "J:\fiverr-gigs\export\saria" | Out-Null
#   & "C:\Program Files\Google\Chrome\Application\chrome.exe" --headless=new --disable-gpu --hide-scrollbars --window-size=1280,769 "--screenshot=J:\fiverr-gigs\export\saria\ai-agentic-voice-docs-1.png" "file:///J:/fiverr-gigs/design/saria/ai-agentic-voice-docs/gig-1.html" 2>$null | Out-Null
#
# In-browser alternative (HTML -> SVG -> Canvas -> PNG): open tools/html-to-image/index.html.

set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"   # project root
DESIGN="$ROOT/design"                      # gig folders: listings + HTML/CSS designs
EXPORT="$ROOT/export"                      # rendered PNGs
WIDTH=1280
HEIGHT=769

# Print the path of Chrome, or Edge when Chrome isn't installed.
find_browser() {
  local candidate
  for candidate in \
    "/c/Program Files/Google/Chrome/Application/chrome.exe" \
    "/c/Program Files (x86)/Google/Chrome/Application/chrome.exe" \
    "/c/Program Files (x86)/Microsoft/Edge/Application/msedge.exe" \
    "/c/Program Files/Microsoft/Edge/Application/msedge.exe"; do
    if [ -f "$candidate" ]; then echo "$candidate"; return 0; fi
  done
  return 1
}

# Print the HTML files to render, one per line. No arguments = every gig.
# Paths can start at the project root (design/saria/...) or inside design/ (saria/...).
list_html_files() {
  if [ $# -eq 0 ]; then
    printf '%s\n' "$DESIGN"/*/*/gig-*.html
    return
  fi
  local arg target
  for arg in "$@"; do
    target="$arg"
    [ -e "$target" ] || target="$ROOT/$arg"
    [ -e "$target" ] || target="$DESIGN/$arg"
    if [ -d "$target" ]; then
      printf '%s\n' "$target"/gig-*.html
    else
      printf '%s\n' "$target"
    fi
  done
}

# True when $1 (an absolute path) is an .html design directly inside design/<seller>/<gig>/.
# The .md listings live in the same folders, so the extension matters.
is_design() {
  case "$1" in *.html | *.htm) ;; *) return 1 ;; esac
  [ "$(dirname "$(dirname "$(dirname "$1")")")" = "$DESIGN" ]
}

# Print where a design's PNG goes (one folder per seller, named after the gig folder):
#   <root>/design/<seller>/<gig>/gig-1.html -> <root>/export/<seller>/<gig>-1.png
png_path_for() {
  local html="$1" gig_dir gig seller name
  gig_dir="$(dirname "$html")"
  gig="$(basename "$gig_dir")"
  seller="$(basename "$(dirname "$gig_dir")")"
  name="$(basename "${html%.*}")"   # gig-1
  echo "$EXPORT/$seller/$gig-${name#gig-}.png"
}

# Screenshot one design (absolute path) to its PNG in export/.
render_file() {
  local browser="$1" html="$2"
  local png win_png url
  png="$(png_path_for "$html")"
  mkdir -p "$(dirname "$png")"         # Chrome won't create the folder itself
  win_png="$(cygpath -w "$png")"       # J:\...\export\<seller>\<gig>-1.png
  url="file:///$(cygpath -m "$html")"  # file:///J:/.../design/<seller>/<gig>/gig-1.html

  "$browser" --headless=new --disable-gpu --hide-scrollbars \
    --window-size="$WIDTH,$HEIGHT" \
    --screenshot="$win_png" "$url" </dev/null >/dev/null 2>&1

  echo "✓ $win_png"
}

main() {
  local browser html count=0
  browser="$(find_browser)" || { echo "Chrome or Edge not found." >&2; exit 1; }

  while IFS= read -r html; do
    if [ ! -f "$html" ]; then
      echo "skip (not found): $html" >&2
      continue
    fi
    html="$(cd "$(dirname "$html")" && pwd)/$(basename "$html")"   # make it absolute
    if ! is_design "$html"; then
      echo "skip (not an .html design in design/<seller>/<gig>/): $html" >&2
      continue
    fi
    render_file "$browser" "$html"
    count=$((count + 1))
  done < <(list_html_files "$@")

  echo "Rendered $count image(s)."
}

main "$@"
