# Persistent SVG exports

This folder receives explicitly saved live views and readable guide SVGs. A save replaces the same named file atomically; different surfaces and layouts remain separate. Export files are evidence snapshots, not authoritative wiring data. Do not treat them as verified installation instructions.

## Use

From `cabinet-studio/`:

```sh
python3 scripts/serve.py
```

Open http://127.0.0.1:8765/index.html, then Exports → Current view SVG → Save to evidence/outputs. For a live view, the filename is `cabinet-<surface>-<recorded|planned>.svg`. Readable guide filenames omit the `cabinet-` prefix, keeping them distinct. A successful response reports the exact path and bytes. Save changes only the snapshot, not project JSON; commit the output in your Git client when desired.

To use a supported desktop browser without a server, select **Choose Studio folder & save**, grant write access to the actual cabinet-studio folder, then subsequent saves in that session reuse the selected output directory.

Working Copy's internal iOS preview may support neither filesystem picker nor download/share. Copy entire file is a fallback but clipboard size restrictions may still apply. For reliable iPhone saves, open the optional server in Safari on the same trusted LAN. On your Mac, bind its specific LAN IPv4 address explicitly:

```sh
python3 scripts/serve.py --bind YOUR_MAC_LAN_IPV4 --allow-lan
```

Use the address and temporary username/password printed in the terminal. HTTP is unencrypted; use only a trusted private network, never expose this server to the internet, and stop it after use. It does not push Git changes automatically. Existing Working Copy local edits do not automatically migrate to a new browser origin; import the latest project JSON first if available.

For already-committed, repository-baseline diagrams, see [wiring guides](../../docs/wiring-guides/README.md). These are not live editor snapshots.
