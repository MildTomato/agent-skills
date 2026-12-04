# Agent Skills

A collection of skills for AI coding agents. Skills are packaged instructions
and scripts that extend agent capabilities.

Skills follow the [Agent Skills](https://agentskills.io/) format.

## Available Skills

### ascii-diagrams-with-figma-motion

Explain concepts through sparse ASCII diagrams, charts, trees, timelines,
and stepped Figma motion, grounded in the bundled Figma examples. Preserve
their precise monospace geometry,
quiet structure, restrained accents, and visible state changes across new
subjects and brands. Includes Figma page, section, and frame naming.
Produces reusable diagram assets with internal labels; a parent skill handles
slide or page layout, titles, and surrounding presentation copy.

**Workflow:** Show a text preview in chat, build editable Figma stills, and
animate after the user approves the direction. Includes full Figma property
readouts and PNG references that can be inspected without access to the source
Figma file.

### cli-guidelines

Design and build well-crafted command-line interfaces following modern best
practices. Based on the [Command Line Interface Guidelines](https://clig.dev/).
Focused, actionable rules prioritized by impact.

**Use when:**

- Creating CLI tools or adding commands/subcommands
- Implementing help text and error handling
- Parsing arguments and flags
- Designing interactive prompts
- Improving CLI UX and output formatting
- Reviewing or refactoring CLI code

**Categories covered:**

- **The Basics** (CRITICAL) - Argument parsing, exit codes, stdout/stderr
- **AI Agent Integration** (CRITICAL) - JSON output, structured errors, --yes flag
- **Help & Documentation** (CRITICAL) - Concise help, examples, suggestions
- **Output Formatting** (HIGH) - TTY detection, JSON/plain output, paging
- **Error Handling** (HIGH) - Human-friendly errors, signal-to-noise
- **Arguments & Flags** (HIGH) - Prefer flags, standard names, secrets
- **Interactivity** (HIGH) - TTY checks, --no-input, password handling
- **Signals & Control** (HIGH) - Ctrl-C handling, crash-only design
- **Robustness** (MEDIUM-HIGH) - Progress, validation, timeouts, idempotency
- **Subcommands** (MEDIUM-HIGH) - Consistency, verbs, no catch-alls
- **Configuration** (MEDIUM) - Precedence, XDG spec
- **Future-proofing** (MEDIUM) - Additive changes, deprecation
- **Naming & Distribution** (LOW-MEDIUM) - Simple names, single binary

### docs-writer

Standards for writing, reviewing, and editing documentation. Covers voice and
tone, language and grammar, formatting, structure, and verification.

**Use when:**

- Writing or editing documentation
- Working with `.md` or `.mdx` files
- Reviewing docs for style and consistency

**Phases covered:**

- **Documentation standards** - Voice, tone, grammar, formatting, structure
- **Preparation** - Clarify, investigate, audit, plan
- **Execution** - Gaps, structure, tone, clarity, consistency
- **Verification** - Accuracy, self-review, link checks

### feature-video-scenes

Build animated, screen-recordable marketing video scenes for a Supabase Studio
feature. Starts from the launch post, confirms the story beats, renders the
feature's real components with fake data in a dev-only scene route, and times
everything to a beat grid with synthesised clicks and a music edit. Ends with a
1080p60 MP4 export.

**Use when:**

- Making a launch video, demo, promo or clip for a Studio feature
- Showing a feature's real components in the browser for marketing

**Covers:**

- **Story** - Beats from the launch post, very little on-screen text
- **Scene** - Real components, fake data, 16:9 dark stage, keyboard controls
- **Motion and type** - Centre-line type, stepped decodes, select then open then
  zoom
- **Sound** - Synthesised key clicks, music edited to land on downbeats
- **Export** - Headless capture lined up with an offline-rendered mix

### supabase-environments

**Internal Supabase development guide** for implementing the Supabase CLI
environments system with three-environment model, variable resolution, pull/push
workflows, secret handling, branch overrides, and local file conventions.

_Note: This skill is for Supabase internal development use._

**Use when:**

- Implementing `env` CLI commands (pull, push, list, set, unset, create, delete,
  seed)
- Building variable resolution logic for local or deployed contexts
- Handling secret variables with write-only access patterns
- Implementing branch-to-environment mapping and overrides
- Designing pull/push workflows with diff display
- Managing local `.env` and `.env.local` file structure
- Building bulk upsert API endpoints for environment variables
- Creating interactive seed workflows for environment setup
- Transitioning from local-first to remote-first development mode

**Categories covered:**

- **Core Model** (CRITICAL) - Three default environments, flat structure,
  development local-only
- **Security** (CRITICAL) - Sensitive fields, write-only secrets
- **Pull Workflow** (HIGH) - Full replacement, branch override resolution
- **Push Workflow** (HIGH) - Diff display, base values only, bulk upsert
- **Variable System** (HIGH) - Canonical names, env() syntax
- **Local Files** (HIGH) - Two files only, resolution order
- **Branch Overrides** (MEDIUM) - Per-variable, per-branch
- **Environment CRUD** (MEDIUM) - Seed workflow, consistent verbs
- **Transition** (MEDIUM) - Local-first to remote-first

## Installation

```bash
# Install a specific skill
npx skills add MildTomato/agent-skills --skill ascii-diagrams-with-figma-motion
npx skills add MildTomato/agent-skills --skill cli-guidelines
npx skills add MildTomato/agent-skills --skill docs-writer
npx skills add MildTomato/agent-skills --skill feature-video-scenes
npx skills add MildTomato/agent-skills --skill supabase-environments

# Install all skills
npx skills add MildTomato/agent-skills
```

## Usage

Skills are automatically available once installed. The agent uses them when
relevant tasks are detected.

**Examples:**

```
Create a CLI tool with proper help text and error handling
```

```
Review this documentation for style and consistency
```

## Skill Structure

Each skill contains:

- `SKILL.md` - Instructions for the agent (required)
- `metadata.json` - Version and metadata (required)
- `rules/` - Focused, actionable rule files (optional)
- `references/` - Background documentation (optional)
- `scripts/` - Helper scripts for automation (optional)

See [CLAUDE.md](CLAUDE.md) for detailed contribution guidelines.

## License

MIT
