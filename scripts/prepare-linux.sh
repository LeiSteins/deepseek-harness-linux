#!/usr/bin/env bash
set -euo pipefail
source "$(dirname -- "${BASH_SOURCE[0]}")/release-common.sh"

if [[ $# != 3 || ( $1 != --check && $1 != --apply ) ]]; then
  echo '用法: scripts/prepare-linux.sh --check|--apply <上游源码目录> <上游发布标签>' >&2
  exit 2
fi
repo=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd -P)
mode=$1
tag=$3
upstream_version=$(version_from_tag "$tag")
series=${upstream_version%%-*}
cd -- "$2"
if [[ -n $(git status --porcelain) ]]; then
  echo '请使用干净的上游检出目录。构建会在该目录应用 Linux 补丁。' >&2
  exit 1
fi
if [[ $(jq -r .version package.json) != "$upstream_version" || $(jq -r .version apps/desktop/package.json) != "$upstream_version" ]]; then
  echo "上游 package.json 的版本须与 $tag 一致。" >&2
  exit 1
fi

# Assemble the entire change in a private index before touching the worktree.
stage=$(mktemp -d)
trap 'rm -rf -- "$stage"' EXIT
export GIT_INDEX_FILE="$stage/index"
git read-tree HEAD
patches=(
  0001-linux-build-runtime.patch
  0002-linux-tray.patch
  0003-linux-caption.patch
  0004-linux-branding.patch
  0005-linux-release-update.patch
  0006-linux-welcome-window.patch
  0007-linux-host-environment.patch
)
for patch in "${patches[@]}"; do
  # Starting with 0.4.0 the upstream renderer owns Linux caption controls.
  if [[ $series == 0.4.0 && ( $patch == 0003-linux-caption.patch || $patch == 0006-linux-welcome-window.patch ) ]]; then
    continue
  fi
  path="$repo/patches/$patch"
  for group in "$tag" "series/$series"; do
    if [[ -f "$repo/patches/$group/$patch" ]]; then
      path="$repo/patches/$group/$patch"
      break
    fi
  done
  echo "[$tag] ${path#"$repo/"}"
  if ! git apply --cached "$path"; then
    echo "Linux 补丁 $patch 需要同步至 $tag。" >&2
    exit 1
  fi
done

add_resource() {
  local source=$1 target=$2 blob
  if [[ -e "$target" || -L "$target" ]] || git ls-files --error-unmatch -- "$target" >/dev/null 2>&1; then
    echo "Linux 新增文件与上游或补丁冲突: $target" >&2
    exit 1
  fi
  blob=$(git hash-object -w -- "$source")
  git update-index --add --cacheinfo "100644,$blob,$target"
}

# List inputs explicitly so missing files fail preflight and local extras stay out.
overlay=(
  apps/desktop/cli/dsh-linux
  apps/desktop/src/linux-release-update.ts
  apps/desktop/tests/linux-release-update.spec.ts
  apps/desktop-host/src/node-environment.ts
)
if [[ $series != 0.4.0 ]]; then
  overlay+=(apps/desktop/src/caption-controls.ts apps/desktop/tests/caption-controls.client.spec.ts)
fi
for file in "${overlay[@]}"; do
  add_resource "$repo/overlay/$file" "$file"
done
add_resource "$repo/packaging/electron-builder-linux.config.mjs" apps/desktop/electron-builder-linux.config.mjs
add_resource "$repo/packaging/smoke-linux.mts" apps/desktop/scripts/smoke-linux.mts

git diff --cached --binary --no-renames --no-ext-diff --no-textconv --no-color \
  --src-prefix=a/ --dst-prefix=b/ HEAD > "$stage/linux.patch"
git apply "$mode" "$stage/linux.patch"
