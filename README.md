# Software Factory

Human-supervised multi-agent software engineering for Codex CLI.

## Install

```sh
npx skills add overbit/software-factory --skill software-factory -a codex -g -y
python3 ~/.agents/skills/software-factory/scripts/install_codex.py --scope user --agents-only
```

Restart Codex and invoke `$software-factory Implement <feature or issue>`.

The second command registers the ten native Codex agents; the skills CLI installs the skill itself. See [installation](skills/software-factory/references/installation.md) for project installation, model configuration, and verification.
