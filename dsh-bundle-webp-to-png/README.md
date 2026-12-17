# dsh-bundle-webp-to-png

Windows desktop-profile adaptation of
[MrGnUm/dsh-image-webp-to-png](https://github.com/MrGnUm/dsh-image-webp-to-png) (MIT).

License: the upstream declares `"license": "MIT"` in its package.json; it ships no LICENSE file and names
no copyright holder. This adaptation is offered under the same MIT terms on that basis.

DSH re-encodes a request image that has alpha and exceeds the route's per-image cap
(~786 KB by default) to WebP. llama.cpp cannot decode WebP and answers
`400 Failed to load image or audio file`, which then fails every later request in the
session. This bundle wraps `attachments.readImageRequest` and turns WebP results into
PNG (when it fits the cap) or JPEG on white (85/70/55). It is fail-open.

Changes from upstream: `sharp` is resolved from the DSH desktop install on Windows, and
the output respects `target.maxImageBytes`.

Installed in `~/.dsh/profiles/desktop` with
`dsh plugin --profile desktop add link:<this folder>` plus an entry in
`dsh.profile.bundles`. Loads on the next DSH start.

Disable: remove `@local/dsh-bundle-webp-to-png` from `dsh.profile.bundles`, or set
`config: { enabled: false }` on id `image-webp-to-png` in the profile's `cordis.patch.yml`.
Uninstall: `dsh plugin --profile desktop remove @local/dsh-bundle-webp-to-png` and drop
the bundles entry.
