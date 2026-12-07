# Share and run on another Windows PC

Share the entire `biai-crm` folder, or extract `BIAI-CRM-Portable.zip`. Copying just the workflow JSON does not include the dashboard. This package includes source files, workflow exports, sample data, documentation, a Docker Compose setup, and a snapshot of the 20 supplied fictional enquiries. It does not include your n8n account password, Ollama login, Google Sheets OAuth credentials, or a Gemini API key.

## First-time setup

1. Install **Docker Desktop** from https://www.docker.com/products/docker-desktop/ and **Ollama** from https://ollama.com/download/windows. Start both apps. Docker must be running Linux containers. A separate Node.js installation is not needed for this Docker setup.
2. Open the Ollama app and sign in to your own Ollama account for cloud access. Open PowerShell and register the same model:

   ```powershell
   ollama pull gemma4:31b-cloud
   ollama run gemma4:31b-cloud "Reply with only OK"
   ```

   Cloud inference needs internet access and available account quota. No 31B model download or large local GPU is required for this cloud model. If `ollama` is not found, restart PowerShell after installation.

3. Extract the package into a normal folder. Open PowerShell **in that folder** (the folder containing `compose.yaml`). Make sure no other app/container is using ports 5678 or 8787. Run:

   ```powershell
   docker compose up -d
   ```

4. Open http://localhost:5678 and create the new PC's local n8n owner account. Wait until the n8n editor is available.
5. In the same PowerShell window, install the workflows with the included fictional sample snapshot:

   ```powershell
   .\Install-Workflows.ps1 -WithSampleData
   ```

   To begin with an empty CRM instead, omit `-WithSampleData`. Later, the dashboard's **Load all 20 samples with AI** button can populate it through your own Ollama account. If Windows blocks this downloaded script, run the equivalent commands below rather than changing your machine-wide execution policy.

6. Wait for n8n to restart, then open http://localhost:8787. With the sample snapshot, expect **20 enquiries and 19 contacts**. Select a sample and click **Extract & draft reply** to test your new PC's Ollama connection. The snapshot already contains saved drafts; previewing a new draft tests the live model.
7. Google Sheets remains optional: add your own OAuth credential and spreadsheet ID using README.md. Gemini remains preconfigured, disconnected and credential-free. To switch providers, follow the README instructions.

## Equivalent manual installation commands

Run only once, after creating the owner account in the fresh instance:

```powershell
docker compose exec -T n8n n8n import:credentials --input=/project/ollama-connection.json
docker compose exec -T n8n n8n import:workflow --input=/project/biai-crm.with-sample-data.workflow.json
docker compose exec -T n8n n8n import:workflow --input=/project/google-sheets-sync.workflow.json
docker compose exec -T n8n n8n publish:workflow --id=BIAICRMTask1Demo
docker compose restart n8n
```

For an empty CRM, substitute `/project/biai-crm.workflow.json` in the second command. Do not import both main workflow files: they use the same ID and the later import replaces the earlier one.

## Subsequent runs

Start Docker Desktop and Ollama, then run `docker compose up -d` from the extracted folder. Open http://localhost:8787. To stop, use `docker compose stop`. Saved CRM state lives in the named Docker volume `biai-crm-demo_n8n_data` and survives container restarts. Do not use `docker compose down -v`: that removes the data volume. Keep the extracted folder in place because the containers read the dashboard files from it. Keep its directory name/location stable, and do not rerun imports over a populated CRM.

Both published ports are restricted to localhost in this Compose setup. These are local links: sending someone `localhost:8787` alone will not let them access your PC. They need to run this package on their PC. Remote hosting is separate work and requires authentication and proper storage.

## What the snapshot transfers

`biai-crm.with-sample-data.workflow.json` contains the 20 provided fictional enquiries, 19 contact histories and their saved Bengali/English drafts. The regular workflow export starts empty. This snapshot is not a live sync with your original PC: later edits are independent on each machine. Export JSON on the dashboard provides a readable backup, but this prototype has no dashboard JSON-restore button. A later migration of live CRM state should use a fresh n8n workflow export with static data preserved.

## Troubleshooting

- **Port already allocated:** stop the other container/app on that port before starting this package. Its dashboard and workflow URLs expect 5678 and 8787.
- **Dashboard opens but requests fail:** check `docker compose logs --tail 50 n8n` and confirm the main workflow is published.
- **Ollama connection refused:** start Ollama on Windows. The n8n connection must use `http://host.docker.internal:11434`, not the container's localhost. Docker Desktop supplies that hostname. This guide targets Windows Docker Desktop; Linux needs additional host networking/Ollama configuration.
- **Cloud authentication/quota error:** sign in to Ollama on the new PC and confirm the model test succeeds.
- **Credential missing after a manual UI import:** create/select an Ollama credential on the active native node with the base URL above and an empty API key. The supplied credential import automates this keyless local connection.

## Verification scope

The workflow and native Ollama node were tested on the original PC with n8n 2.46.4. This package pins that same n8n version. The Compose configuration and scripts were checked locally, but a fresh installation on a second physical PC has not been tested. The single-operator storage limits in README.md still apply.

References: [n8n Docker installation](https://docs.n8n.io/hosting/installation/docker/), [Ollama cloud sign-in](https://docs.ollama.com/cloud).
