import hashlib
from pathlib import Path
from PIL import Image

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def file_md5(path: Path) -> str:
  h = hashlib.md5()
  with open(path, "rb") as f:
    for chunk in iter(lambda: f.read(8192), b""):
      h.update(chunk)
  return h.hexdigest()


def inspect_and_clean_dataset(data_dir="data/dataset", remove_duplicates=False):
  base_path = Path(data_dir)
  corrupted_files = []
  non_image_files = []
  seen_hashes = {}
  duplicates = []
  cross_split_dups = []
  removed_count = 0
  split_counts = {}

  for split in ["train", "valid", "test"]:
    split_path = base_path / split
    if not split_path.exists():
      print(f"[WARNING] Missing split folder: {split_path}")
      continue

    count = 0
    for file_path in sorted(split_path.rglob("*")):
      if not file_path.is_file():
        continue

      ext = file_path.suffix.lower()
      if ext not in IMAGE_EXTENSIONS:
        non_image_files.append(file_path)
        continue

      try:
        with Image.open(file_path) as img:
          img.verify()
        with Image.open(file_path) as img:
          img.load()
        count += 1

        img_hash = file_md5(file_path)
        if img_hash in seen_hashes:
          orig_path, orig_split = seen_hashes[img_hash]
          duplicates.append((file_path, orig_path))
          if orig_split != split:
            cross_split_dups.append((file_path, orig_path))

          if remove_duplicates:
            file_path.unlink(missing_ok=True)
            removed_count += 1
        else:
          seen_hashes[img_hash] = (file_path, split)

      except Exception as e:
        corrupted_files.append((file_path, str(e)))

    split_counts[split] = count

  print("=== Dataset Inspection Report ===")
  for split, cnt in split_counts.items():
    print(f"{split}: {cnt} valid images")
  print(f"Non-image files: {len(non_image_files)}")
  print(f"Corrupted images: {len(corrupted_files)}")
  print(f"Total exact duplicates: {len(duplicates)}")
  print(f"Cross-split duplicates (train vs valid/test): {len(cross_split_dups)}")
  if remove_duplicates:
    print(f"Removed duplicate files: {removed_count}")

  print("\n--- First 5 duplicate pairs (Duplicate <== Original) ---")
  for dup, orig in duplicates[:5]:
    print(f"  [DUP]  {dup}")
    print(f"  [ORIG] {orig}")
    print("-" * 40)


if __name__ == "__main__":
  inspect_and_clean_dataset(data_dir="data/dataset", remove_duplicates=False)