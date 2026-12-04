import { execFileSync } from 'node:child_process'
import path from 'node:path'
import { exit, stderr, stdout } from 'node:process'

// Raster images tracked on main at 791f586b0e2f2bb1b338bb82bf1c5fe51cfdfd90.
// That tree had no png, jpg, jpeg, gif, webp, heic, bmp, tiff, or tif files,
// so this allowlist is empty. Add a repo-relative path only for an image that
// is clearly synthetic (a made-up test tile, an app icon, or generated docs art).
// Personal photos, screenshots, and anything that is not clearly synthetic stay off.
const ALLOWED_IMAGES = []

// `.tif` is the other common filename for a TIFF image.
const IMAGE_EXTENSIONS = new Set([
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.heic',
  '.bmp',
  '.tiff',
  '.tif',
])

function git(args, cwd) {
  try {
    return execFileSync('git', args, { cwd, encoding: 'utf8' })
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error)
    stderr.write(`image-guard: git ${args.join(' ')} failed\n${detail}\n`)
    exit(1)
  }
}

function trackedFiles() {
  const root = git(['rev-parse', '--show-toplevel']).trim()
  const output = git(['ls-files', '-z'], root)
  return output.split('\0').filter((entry) => entry.length > 0)
}

const allowed = new Set(ALLOWED_IMAGES)
const offenders = []

for (const file of trackedFiles()) {
  const normalized = file.replaceAll('\\', '/')
  const extension = path.posix.extname(normalized).toLowerCase()
  if (!IMAGE_EXTENSIONS.has(extension) || allowed.has(normalized)) {
    continue
  }
  offenders.push(normalized)
}

offenders.sort()

if (offenders.length === 0) {
  stdout.write('image-guard: no tracked images outside the allowlist\n')
  exit(0)
}

const noun = offenders.length === 1 ? 'file' : 'files'
stderr.write(
  `image-guard: ${offenders.length} tracked image ${noun} outside the allowlist\n`,
)
for (const file of offenders) {
  stderr.write(`  ${file}\n`)
}
stderr.write('Personal photos and screenshots must not be committed.\n')
exit(1)
