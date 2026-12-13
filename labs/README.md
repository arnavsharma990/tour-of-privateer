# The lab

The web tour needs no setup. This lab is the optional "run it for real" path:
a small HTTP target, the demo plugin from `examples/demo-plugin`, and the
`pvtr` CLI, all in one devcontainer.

## Open the lab

- In a Codespace or a devcontainer, the container is configured by
  `.devcontainer/devcontainer.json`.
- Locally, install [Dev Containers](https://containers.dev/) and run
  **Dev Containers: Open Folder in Container** from this repository.
- Without a container, install Go 1.27+, `pvtr` v0.25.0, and continue below.

`postCreateCommand` installs the web dependencies and runs `labs/setup.sh`.

## Run it

Two terminals:

```bash
# terminal 1: a local target on http://127.0.0.1:8080
labs/start-target.sh

# terminal 2: the demo plugin against it
labs/run.sh
```

Expected: both requirements pass.

```text
DEMO-01.01: GET http://127.0.0.1:8080: Strict-Transport-Security="max-age=31536000"
DEMO-01.02: No Server header is advertised
> lab_demo-baseline: 1 Passed, 0 Warnings, 0 Failed, 1 Possible
```

The aggregate counts controls; the catalog has one control with two requirements.

The run also writes `evaluation_results/lab/lab.yaml` next to the config.

## Exercises

1. **Make HSTS fail.** Stop the target, restart it with
   `labs/start-target.sh -hsts=false`, and run `labs/run.sh` again. Which
   requirement fails, and what message does the plugin give?
2. **Make the Server header fail.** Restart with
   `labs/start-target.sh -server="lab/1.0"`. Why is `Failed` correct here
   rather than `Unknown`?
3. **Make it pass again.** Change the target's flags, not the plugin. What is
   the smallest change?
4. **Read the evidence.** Open `evaluation_results/lab/lab.yaml` and find the
   `result` and `message` for each requirement.
5. **Break the connection.** Stop the target and run the plugin. Why is the
   result `Unknown` instead of `Failed`?

## What is actually running

```text
labs/target       tiny HTTP server with -hsts and -server flags
examples/demo-plugin
                  Go plugin: data loader, typed steps, embedded catalog
pvtr              installs the plugin locally and runs it
labs/config.yml   one target, pointing at 127.0.0.1:8080
```

This is a real plugin process and a real HTTP request, not the scripted
terminal in the web tour.

## Useful commands

```bash
labs/setup.sh                 # rebuild/reinstall the plugin
labs/start-target.sh -hsts=false
labs/run.sh                   # add LOG_LEVEL=debug for more noise
pvtr list
pvtr env
```

The plugin is installed as `local/demo`. If you rebuild it, run
`labs/setup.sh` again so `pvtr` records the new binary.
