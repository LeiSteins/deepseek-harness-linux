import { expect, it, vi } from 'vitest'
import { checkLinuxReleaseUpdate } from '../src/linux-release-update.ts'

const repository = 'test-owner/test-linux-build'
const updateConfig = 'provider: github\nowner: test-owner\nrepo: test-linux-build\n'
const signal = new AbortController().signal
const mirror = 'https://mirror.example/'
const releasesApi = `https://api.github.com/repos/${repository}/releases?per_page=100&page=1`

function downloadUrl(version: string, suffix: string): string {
  return `https://github.com/${repository}/releases/download/dsh-v${version}/DeepSeek-Harness-for-Linux-${version}-${suffix}`
}

function release(version: string, draft = false) {
  return {
    draft, tag_name: `dsh-v${version}`,
    prerelease: version.includes('-'),
    assets: [
      `DeepSeek-Harness-for-Linux-${version}-amd64.deb`, `DeepSeek-Harness-for-Linux-${version}-amd64.rpm`,
      `DeepSeek-Harness-for-Linux-${version}-amd64.AppImage`, 'SHA256SUMS',
    ].map(name => ({ name, state: 'uploaded', size: 1 })),
  }
}

it.each([
  ['deb', 'amd64.deb'], ['rpm', 'amd64.rpm'], ['appimage', 'amd64.AppImage'],
])('recommends the %s package for the newest complete preview across pages', async (type, suffix) => {
  const incomplete = release('0.2.4-rc.1')
  incomplete.assets[0]!.state = 'open'
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json([release('0.2.3-alpha.9'), release('1.0.0', true), incomplete], {
      headers: { Link: '<https://unexpected.example/page>; rel="next"' },
    }))
    .mockResolvedValueOnce(Response.json([{ ...release('0.2.3-alpha.10'), prerelease: false }, release('0.2.2-rc.6')]))
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', type, request, signal)).resolves.toEqual({
    kind: 'available',
    version: '0.2.3-alpha.10',
    url: downloadUrl('0.2.3-alpha.10', suffix),
    installer: `DeepSeek-Harness-for-Linux-0.2.3-alpha.10-${suffix}`,
  })
  expect(request.mock.calls.map(([url]) => url)).toEqual([1, 2].map(page =>
    `https://api.github.com/repos/${repository}/releases?per_page=100&page=${page}`))
  expect(request.mock.calls[0]?.[1]).toMatchObject({ credentials: 'omit', redirect: 'error' })
})

it.each([
  ['deb', 'arm64.deb'], ['rpm', 'arm64.rpm'], ['appimage', 'arm64.AppImage'], ['pacman', 'arm64.pkg.tar.zst'],
])('returns the ARM64 %s installer and skips a newer amd64-only release', async (type, suffix) => {
  const version = '0.2.3-alpha.2-2'
  const compatible = release(version)
  for (const armSuffix of ['arm64.deb', 'arm64.rpm', 'arm64.AppImage', 'arm64.pkg.tar.zst']) {
    compatible.assets.push({ name: `DeepSeek-Harness-for-Linux-${version}-${armSuffix}`, state: 'uploaded', size: 1 })
  }
  const unsupported = release('0.2.3-alpha.2-3')
  const request = async () => Response.json([compatible, unsupported])
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2-1', 'arm64', type, request, signal)).resolves.toEqual({
    kind: 'available', version, url: downloadUrl(version, suffix), installer: `DeepSeek-Harness-for-Linux-${version}-${suffix}`,
  })
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2-1', 'arm64', type,
    async () => Response.json([unsupported]), signal)).resolves.toEqual({ kind: 'incomplete' })
})

it.each([
  { arch: 'x64', canonical: 'amd64', legacy: 'x86_64' },
  { arch: 'arm64', canonical: 'arm64', legacy: 'aarch64' },
])('prefers $canonical filenames and still accepts $legacy filenames', async ({ arch, canonical, legacy }) => {
  const version = '0.2.3-alpha.10'
  const compatible = release(version)
  compatible.assets = ['deb', 'AppImage'].map(ext => ({ name: `DeepSeek-Harness-for-Linux-${version}-${canonical}.${ext}`, state: 'uploaded', size: 1 }))
    .concat(['rpm', 'pkg.tar.zst'].map(ext => ({ name: `DeepSeek-Harness-for-Linux-${version}-${legacy}.${ext}`, state: 'uploaded', size: 1 })))
    .concat({ name: 'SHA256SUMS', state: 'uploaded', size: 1 })
  const request = async () => Response.json([compatible])
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', arch, 'pacman', request, signal)).resolves.toMatchObject({
    kind: 'available', url: downloadUrl(version, `${legacy}.pkg.tar.zst`),
  })
  const installer = `DeepSeek-Harness-for-Linux-${version}-${canonical}.pkg.tar.zst`
  compatible.assets.push({ name: installer, state: 'uploaded', size: 1 })
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', arch, 'pacman', request, signal)).resolves.toMatchObject({
    kind: 'available', installer, url: downloadUrl(version, `${canonical}.pkg.tar.zst`),
  })
})

it('uses the old release prefix when necessary and prefers the new one when both exist', async () => {
  const version = '0.3.0-rc.2-1'
  const previous = release(version)
  for (const asset of previous.assets) asset.name = asset.name.replace('DeepSeek-Harness-for-Linux-', 'dsh-linux-')
  const check = () => checkLinuxReleaseUpdate(updateConfig, '0.3.0-rc.1-1', 'x64', 'deb',
    async () => Response.json([previous]), signal)
  const installer = `dsh-linux-${version}-amd64.deb`
  await expect(check()).resolves.toMatchObject({
    kind: 'available', installer, url: `https://github.com/${repository}/releases/download/dsh-v${version}/${installer}`,
  })
  previous.assets.push(...release(version).assets)
  await expect(check()).resolves.toMatchObject({ kind: 'available', url: downloadUrl(version, 'amd64.deb') })
})

it('accepts a full release after its preview and opens the page for an unpacked build', async () => {
  const request = async () => Response.json([release('0.2.3-rc.1'), release('0.2.3')])
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-rc.1', 'x64', undefined, request, signal)).resolves.toEqual({
    kind: 'available', version: '0.2.3', url: `https://github.com/${repository}/releases/tag/dsh-v0.2.3`,
  })
})

it('treats the same version and later-published older branches as current', async () => {
  const request = async () => Response.json([release('0.2.2-rc.6'), release('0.2.3-alpha.2'), release('0.2.3-01')])
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'deb', request, signal)).resolves.toEqual({ kind: 'current' })
})

it.each([
  ['0.2.3-alpha.2', ['0.2.3-alpha.2-9', '0.2.3-alpha.2-10', '0.2.3-alpha.2-01'], '0.2.3-alpha.2-10'],
  ['0.2.3-alpha.2-9', ['0.2.3-alpha.2-10', '0.2.3-alpha.3-1'], '0.2.3-alpha.3-1'],
  ['0.2.3-rc.1-3', ['0.2.3-rc.1-10', '0.2.3-1'], '0.2.3-1'],
  ['0.2.3', ['0.2.3-rc.1-10', '0.2.3-2'], '0.2.3-2'],
])('compares upstream versions before Linux revisions when updating %s', async (current, versions, version) => {
  const request = async () => Response.json(versions.map(candidate => release(candidate)))
  await expect(checkLinuxReleaseUpdate(updateConfig, current, 'x64', 'deb', request, signal)).resolves.toEqual({
    kind: 'available', version, url: downloadUrl(version, 'amd64.deb'), installer: `DeepSeek-Harness-for-Linux-${version}-amd64.deb`,
  })
})

it('keeps a numbered installation current when only the legacy or earlier revisions exist', async () => {
  const request = async () => Response.json([release('0.2.3'), release('0.2.3-1'), release('0.2.3-2')])
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-2', 'x64', 'deb', request, signal)).resolves.toEqual({ kind: 'current' })
})

it('reports a higher release with a missing checksum as incomplete', async () => {
  const incomplete = release('0.2.3-alpha.10')
  incomplete.assets = incomplete.assets.filter(asset => asset.name !== 'SHA256SUMS')
  const request = async () => Response.json([incomplete, release('0.2.3-alpha.2')])
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'deb', request, signal)).resolves.toEqual({ kind: 'incomplete' })
})

it('requires and recommends the pacman installer for an Arch installation', async () => {
  const newer = release('0.2.3-rc.1')
  const arch = release('0.2.3-alpha.10')
  const installer = 'DeepSeek-Harness-for-Linux-0.2.3-alpha.10-amd64.pkg.tar.zst'
  arch.assets.push({ name: installer, state: 'uploaded', size: 1 })
  const request = async () => Response.json([newer, arch])
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'pacman', request, signal)).resolves.toEqual({
    kind: 'available', version: '0.2.3-alpha.10', installer,
    url: downloadUrl('0.2.3-alpha.10', 'amd64.pkg.tar.zst'),
  })
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'pacman',
    async () => Response.json([newer]), signal)).resolves.toEqual({ kind: 'incomplete' })
})

it('reports rate limiting or an invalid response instead of claiming to be current', async () => {
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'deb', async () => new Response(null, { status: 403 }), signal))
    .resolves.toEqual({ kind: 'service-error' })
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'deb', async () => Response.json({ releases: [] }), signal))
    .resolves.toEqual({ kind: 'service-error' })
})

it('distinguishes a network failure from user cancellation', async () => {
  const request = vi.fn().mockRejectedValue(new Error('offline'))
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'deb', request, signal)).resolves.toEqual({ kind: 'network-error' })
  const controller = new AbortController()
  controller.abort()
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'deb', request, controller.signal)).rejects.toMatchObject({ name: 'AbortError' })
})

it('rejects an invalid packaged update source before requesting a release', async () => {
  const request = vi.fn()
  await expect(checkLinuxReleaseUpdate(updateConfig + 'host: example.net\n', '0.2.3-alpha.2', 'x64', 'deb', request, signal))
    .rejects.toThrow('Linux app-update.yml must configure a public GitHub repository')
  expect(request).not.toHaveBeenCalled()
})

it('uses the configured HTTPS mirror for release metadata and the matching installer', async () => {
  const version = '0.2.3-alpha.10'
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json([release(version)]))
    .mockResolvedValueOnce(new Response(null, { headers: { 'Content-Length': '1' } }))
  const url = downloadUrl(version, 'amd64.deb')
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'deb', request, signal, mirror.slice(0, -1)))
    .resolves.toEqual({ kind: 'available', version, url, mirrorUrl: mirror + url, installer: `DeepSeek-Harness-for-Linux-${version}-amd64.deb` })
  expect(request).toHaveBeenCalledTimes(2)
  expect(request).toHaveBeenNthCalledWith(1, mirror + releasesApi, expect.objectContaining({ credentials: 'omit' }))
  expect(request).toHaveBeenNthCalledWith(2, mirror + url, expect.objectContaining({ method: 'HEAD', credentials: 'omit' }))
})

it('restarts the release lookup on GitHub after a mirror failure and uses GitHub if the mirror asset differs', async () => {
  const version = '0.2.3-alpha.10'
  const url = downloadUrl(version, 'amd64.AppImage')
  const request = vi.fn()
    .mockResolvedValueOnce(Response.json([release('0.3.0')], { headers: { Link: '<ignored>; rel="next"' } }))
    .mockResolvedValueOnce(new Response(null, { status: 502 }))
    .mockResolvedValueOnce(Response.json([release(version)]))
    .mockResolvedValueOnce(new Response(null, { headers: { 'Content-Length': '2' } }))
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'appimage', request, signal, mirror))
    .resolves.toEqual({ kind: 'available', version, url, installer: `DeepSeek-Harness-for-Linux-${version}-amd64.AppImage` })
  expect(request.mock.calls.map(([requestUrl]) => requestUrl)).toEqual([
    mirror + releasesApi, mirror + releasesApi.replace(/page=1$/u, 'page=2'), releasesApi, mirror + url,
  ])
})

it.each(['http://mirror.example/', 'https://user:password@mirror.example/', 'https://mirror.example/?url='])(
  'ignores a non-HTTPS or malformed proxy prefix (%s)',
  async mirror => {
    const request = vi.fn(async () => Response.json([]))
    await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'deb', request, signal, mirror))
      .resolves.toEqual({ kind: 'current' })
    expect(request).toHaveBeenCalledExactlyOnceWith(releasesApi, expect.objectContaining({ credentials: 'omit' }))
  },
)

it('does not contact GitHub after cancelling a mirror request', async () => {
  const controller = new AbortController()
  const request = vi.fn(async () => {
    controller.abort()
    return new Response(null, { status: 503 })
  })
  await expect(checkLinuxReleaseUpdate(updateConfig, '0.2.3-alpha.2', 'x64', 'deb', request, controller.signal, mirror))
    .rejects.toMatchObject({ name: 'AbortError' })
  expect(request).toHaveBeenCalledOnce()
})

const limited = () => new Response(null, { status: 403, headers: { 'X-RateLimit-Remaining': '0' } })
function checksums(version: string, prefix: string): string {
  return ['deb', 'rpm', 'AppImage', 'pkg.tar.zst'].map(ext =>
    `${'a'.repeat(64)}  ${prefix}-${version}-amd64.${ext}\n`).join('')
}

it.each(['DeepSeek-Harness-for-Linux', 'dsh-linux'])('checks %s assets when GitHub quota runs out', async prefix => {
  const version = '0.3.0-rc.2-1'
  const config = 'provider: github\nowner: LeiSteins\nrepo: dsh-linux-build\n'
  const request = vi.fn().mockResolvedValueOnce(limited()).mockResolvedValueOnce(new Response(checksums(version, prefix)))
  const page = 'https://github.com/LeiSteins/deepseek-harness-linux/releases'
  await expect(checkLinuxReleaseUpdate(config, '0.3.0-rc.1-1', 'x64', 'deb', request, signal)).resolves.toMatchObject({
    kind: 'available', url: `${page}/download/dsh-v${version}/${prefix}-${version}-amd64.deb`,
  })
  expect(request.mock.calls[0]?.[0]).toContain('/LeiSteins/deepseek-harness-linux/releases?')
  expect(request.mock.calls[1]).toEqual([`${page}/latest/download/SHA256SUMS`, expect.objectContaining({ credentials: 'omit' })])
})

it.each([
  [checksums('1.0.0-1', 'dsh-linux'), 'current'],
  ['<html>error</html>', 'service-error'],
  [checksums('1.0.0-1', 'dsh-linux') + checksums('1.0.0-2', 'dsh-linux'), 'service-error'],
  [checksums('0.9.0-1', 'dsh-linux'), 'service-error'],
  [checksums('1.0.0-2', 'dsh-linux').split('\n')[0]!, 'incomplete'],
])('validates the fallback manifest before reporting status %#', async (body, kind) => {
  const request = vi.fn().mockResolvedValueOnce(new Response(null, { status: 429 })).mockResolvedValueOnce(new Response(body))
  await expect(checkLinuxReleaseUpdate(updateConfig, '1.0.0-1', 'x64', 'deb', request, signal)).resolves.toEqual({ kind })
})
