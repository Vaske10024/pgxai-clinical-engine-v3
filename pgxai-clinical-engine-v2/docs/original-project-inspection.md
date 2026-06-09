# Original project inspection

Uploaded ZIP: `pgx_antidepressant_expert_system_full`.

Observed stack:

- Python deterministic PGx engine in `pgx_engine/`
- FastAPI wrapper in `pgx_api/`
- CLI and Streamlit entry points
- Vite + React + TypeScript frontend demo
- Pytest tests and generated example reports

Migration decision:

- The new hackathon MVP preserves the deterministic expert-system concept and explainability conventions.
- The implementation was rebuilt as a self-contained Next.js App Router application for direct Vercel deployment.
- The new MVP uses local TypeScript data and rule files. No paid API, backend server, or external medical-decision service is required.
