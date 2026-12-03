
from pathlib import Path
from datetime import datetime

# Project folder (same folder where backup.py is placed)
PROJECT = Path(__file__).parent.resolve()

# Backup output
OUTPUT = PROJECT / "STORY_BASE_FULL_BACKUP.txt"

# File types to include
EXTENSIONS = {
    ".html", ".css", ".js", ".mjs",
    ".py", ".json", ".md", ".txt",
    ".xml", ".yaml", ".yml", ".ts",
    ".tsx", ".jsx", ".sql", ".sh",
    ".bat", ".env"
}

# Folders to skip
EXCLUDE_DIRS = {
    ".git", "__pycache__", "node_modules",
    ".venv", "venv", "dist", "build"
}

def create_backup():

    files = sorted(
        file for file in PROJECT.rglob("*")
        if file.is_file()
        and file != OUTPUT
        and file.suffix.lower() in EXTENSIONS
        and not any(part in EXCLUDE_DIRS for part in file.parts)
    )

    with OUTPUT.open("w", encoding="utf-8") as backup:

        backup.write("STORY BASE - COMPLETE CODE BACKUP\n")
        backup.write("=" * 70 + "\n")
        backup.write(f"Backup Date: {datetime.now()}\n")
        backup.write(f"Project: {PROJECT}\n")
        backup.write(f"Total Files: {len(files)}\n")
        backup.write("=" * 70 + "\n\n")

        for file in files:

            relative_path = file.relative_to(PROJECT)

            backup.write("\n\n")
            backup.write("=" * 70 + "\n")
            backup.write(f"FILE: {relative_path}\n")
            backup.write("=" * 70 + "\n\n")

            try:
                content = file.read_text(
                    encoding="utf-8",
                    errors="replace"
                )
                backup.write(content)

            except Exception as error:
                backup.write(f"ERROR READING FILE: {error}")

            backup.write("\n\n")

    print("BACKUP COMPLETED!")
    print(f"Files backed up: {len(files)}")
    print(f"Saved to: {OUTPUT}")


if __name__ == "__main__":
    create_backup()
