# V0.4 — steering stability

Base: e967473eac1be2dabfc55cf2f3b86235120080b5.

The existing assisted two-wheel runtime now limits steering by speed and available lateral grip, shares tire traction between braking and cornering, rate-limits steering and lean, and models progressive slip without a steering-only crash. The recoverable corridor is widened from 13 to 24 m; obstacle impacts and outer-boundary crashes are retained. The portable physics-provider implementation is tested independently but is not the active Nexus Physics composition. Cannon-es 0.20.0 candidate remains staged outside this commit: registry DNS failure prevented solver qualification. No backend switch, new dependency, upstream engine edit, or workflow change.

Validation: 44/44 local regression tests, including 60 steering/grip/speed combinations and deterministic complete summit descent. See evidence/steering-v04-tests.txt. Browser playthrough and physical VR remain unverified. No claim of measured geography or rigid-body solver qualification.
