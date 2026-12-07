# Filter paths and reserve Supabase ports in Stories workflow

- **Who:** Alef Keuffer.
- **Tools:** T3 Code (Antigravity / Gemini 4 Neon).
- **Outcome:** Updated [`.github/workflows/stories.yml`](../../../../.github/workflows/stories.yml) to filter `push` triggers by app paths and reserve Supabase's ports (`54320-54329`) before checkout, matching [`e2e.yml`](../../../../.github/workflows/e2e.yml) and [`screenshots.yml`](../../../../.github/workflows/screenshots.yml).
- **Delegated:** Investigated the failed Stories workflow run on commit [`3d68dd47`](https://github.com/MESW-LES-2627/les-project-group-8/commit/3d68dd474027824166f45db00c02badc22ff59f7) via `gh`, identified the ephemeral port `54322` collision and the missing `paths:` filter and port-reservation step compared to the other workflows, applied both changes, validated the YAML, and opened the PR against `staging`.
- **How we checked:** Validated `.github/workflows/stories.yml` with Ruby's YAML parser and checked links in this entry.
