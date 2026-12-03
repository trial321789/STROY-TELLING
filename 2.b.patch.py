import os
import re
import subprocess
import sys
from datetime import datetime


# ---------- Minimal .env loader ----------
def load_env(env_path=".env"):
    if not os.path.exists(env_path):
        print(f"⚠️  Warning: {env_path} not found. Git push will fail.")
        return
    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            # strip inline comments and quotes
            value = value.split("#", 1)[0].strip().strip('"').strip("'")
            os.environ[key.strip()] = value


def run_git(args, cwd=None):
    try:
        result = subprocess.run(
            ["git"] + args, cwd=cwd,
            capture_output=True, text=True, check=False,
        )
        return result.returncode == 0, ((result.stdout or "") + (result.stderr or "")).strip()
    except FileNotFoundError:
        return False, "git is not installed or not on PATH."


def push_to_github(repo_root, changed_files, commit_message):
    user    = os.environ.get("GITHUB_USER")
    repo    = os.environ.get("GITHUB_REPO")
    branch  = os.environ.get("GITHUB_BRANCH", "main")
    token   = os.environ.get("GITHUB_TOKEN")

    # ---- diagnostics ----
    missing = [k for k, v in {
        "GITHUB_USER": user, "GITHUB_REPO": repo, "GITHUB_TOKEN": token
    }.items() if not v]
    if missing:
        print(f"❌ Missing in .env: {', '.join(missing)}")
        print("   Your .env currently has these keys:")
        with open(os.path.join(repo_root, ".env"), "r", encoding="utf-8") as f:
            for line in f:
                if "=" in line and not line.strip().startswith("#"):
                    print(f"     • {line.split('=', 1)[0].strip()}")
        return False

    repo_name = f"{user}/{repo}"
    print(f"🔎 Pushing to {repo_name} (branch: {branch})")

    ok, out = run_git(["rev-parse", "--is-inside-work-tree"], cwd=repo_root)
    if not ok or out.strip() != "true":
        print(f"❌ Not a git repository at {repo_root}. Run `git init` first.")
        return False

    # ---- remote with token auth ----
    remote_url = f"https://x-access-token:{token}@github.com/{repo_name}.git"
    run_git(["remote", "remove", "origin"], cwd=repo_root)
    ok, out = run_git(["remote", "add", "origin", remote_url], cwd=repo_root)
    if not ok:
        print(f"❌ Failed to set remote: {out}")
        return False

    # ---- ensure branch exists ----
    ok, out = run_git(["rev-parse", "--abbrev-ref", "HEAD"], cwd=repo_root)
    current_branch = out.strip()
    if not ok or current_branch in ("", "HEAD"):
        # No commits yet → create branch
        run_git(["checkout", "-B", branch], cwd=repo_root)
    elif current_branch != branch:
        print(f"ℹ️  Switching branch {current_branch} → {branch}")
        ok, out = run_git(["checkout", "-B", branch], cwd=repo_root)
        if not ok:
            print(f"❌ Could not switch to branch {branch}: {out}")
            return False

    # ---- stage ----
    ok, out = run_git(["add", "--"] + changed_files, cwd=repo_root)
    if not ok:
        print(f"❌ git add failed: {out}")
        return False

    ok, _ = run_git(["diff", "--cached", "--quiet"], cwd=repo_root)
    if ok:
        print("ℹ️  Nothing staged to commit. Skipping push.")
        return False

    ok, out = run_git(["commit", "-m", commit_message], cwd=repo_root)
    if not ok:
        print(f"❌ git commit failed: {out}")
        return False
    print(f"✅ Committed: {commit_message}")

    ok, out = run_git(["push", "-u", "origin", branch], cwd=repo_root)
    if not ok:
        print(f"❌ git push failed:\n{out}")
        return False
    print(f"🚀 Pushed to {repo_name} ({branch}).")
    return True


# ---------- Patch logic (unchanged) ----------
def apply_patch(html_file, patch_file):
    if not os.path.exists(html_file):
        print(f"❌ Error: {html_file} not found.")
        return False
    if not os.path.exists(patch_file):
        print(f"❌ Error: {patch_file} not found.")
        return False

    with open(html_file, "r", encoding="utf-8") as f:
        html = f.read()
    original_html = html

    with open(patch_file, "r", encoding="utf-8") as f:
        patch_content = f.read()

    css_match = re.search(r"\[\[CSS_PATCH\]\](.*?)\[\[END\]\]", patch_content, re.DOTALL)
    if css_match:
        css_to_inject = css_match.group(1).strip()
        if css_to_inject:
            html = re.sub(
                r"/\* ✅ MOBILE APP LAYOUT \*/.*?#walletNav \{ display: flex !important; flex-wrap: wrap; gap: 6px; padding: 0; margin-bottom: 0; border-bottom: none; \}",
                "", html, flags=re.DOTALL,
            )
            if "</style>" in html:
                html = html.replace("</style>", css_to_inject + "\n    </style>")
                print("✅ Injected CSS.")

    for block in re.findall(r"\[\[FIND_REPLACE\]\](.*?)\[\[END\]\]", patch_content, re.DOTALL):
        s = re.search(r"---SEARCH---(.*?)---REPLACE---", block, re.DOTALL)
        r = re.search(r"---REPLACE---(.*?)$", block, re.DOTALL)
        if s and r:
            search_str, replace_str = s.group(1).strip(), r.group(1).strip()
            if search_str and search_str in html:
                html = html.replace(search_str, replace_str)
                print("✅ Replaced HTML block.")
            else:
                print("⚠️ Could not find exact match for HTML block.")

    js_match = re.search(r"\[\[JS_PATCH\]\](.*?)\[\[END\]\]", patch_content, re.DOTALL)
    if js_match:
        js_to_inject = js_match.group(1).strip()
        if js_to_inject:
            html = re.sub(
                r"function toggleLeftDrawer\(\) \{.*?\n    \}\n    \}\n    function toggleDrillDown\(id\) \{.*?\n    \}",
                "", html, flags=re.DOTALL,
            )
            if "</script>" in html:
                html = html.replace("</script>", js_to_inject + "\n</script>")
                print("✅ Injected JavaScript.")

    if html == original_html:
        print("ℹ️  No changes detected in HTML.")
        return False

    with open(html_file, "w", encoding="utf-8") as f:
        f.write(html)
    print(f"🎉 Successfully patched {html_file}!")

    with open(patch_file, "w", encoding="utf-8") as f:
        f.write("")
    print(f"🧹 Cleared {patch_file}.")
    return True


def ask_yes_no(prompt, default="n"):
    suffix = " [Y/n] " if default.lower() == "y" else " [y/N] "
    while True:
        answer = input(prompt + suffix).strip().lower()
        if not answer:
            return default.lower() == "y"
        if answer in ("y", "yes"):
            return True
        if answer in ("n", "no"):
            return False
        print("Please answer 'y' or 'n'.")


if __name__ == "__main__":
    HERE = os.path.dirname(os.path.abspath(__file__))
    os.chdir(HERE)
    load_env(os.path.join(HERE, ".env"))

    HTML_FILE  = "index.html"
    PATCH_FILE = "patch_data.txt"

    changed = apply_patch(HTML_FILE, PATCH_FILE)

    if changed:
        print("\n📦 Patch applied to local file.")
    else:
        print("\nℹ️  No local changes were made by this patch.")

    if not ask_yes_no("\nDo you want to commit & push to GitHub now?", default="n"):
        print("⏭️  Skipped push. Exiting.")
        sys.exit(0)

    commit_msg = input(
        f"Commit message (Enter for default: 'Auto-patch {datetime.now().strftime('%Y-%m-%d %H:%M')}'): "
    ).strip()
    if not commit_msg:
        commit_msg = f"Auto-patch: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}"

    push_to_github(
        repo_root=HERE,
        changed_files=[HTML_FILE, PATCH_FILE],
        commit_message=commit_msg,
    )