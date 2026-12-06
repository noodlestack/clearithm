# Clearithm Python AI Agents (`google-adk` + `langextract`)

Optional Python sidecar providing:
1. **Google ADK** multi-tool AP verification agent (`src/clearithm_agents/agent.py`)
2. **LangExtract** source-span grounded invoice extractor (`src/clearithm_agents/extractor.py`)

## Run with `uv`

```powershell
cd ai-agents
uv sync
uv run adk web src
```
