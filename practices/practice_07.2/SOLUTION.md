# Практика 7.2 — Автотриаж GitHub Issues и еженедельная сводка в n8n

## Ссылки и артефакты

- **Тестовый репозиторий (Issues всех типов):** https://github.com/GooseBananovy/n8n-review-lab/issues
  - `bug`: `#7`, `#11`
  - `feature`: `#8`, `#13`
  - `task`: `#9`, `#12`
  - `needs-triage` (без комментария, `confidence < 0.8`): `#6`, `#10`
- **JSON-экспорты сценариев n8n:**
  - [`workflows/7.2-classifier-subworkflow.json`](workflows/7.2-classifier-subworkflow.json) — переиспользуемый Sub-workflow классификатора (`title`, `body` → `{ type, confidence }`)
  - [`workflows/7.2-wf1-issue-triage.json`](workflows/7.2-wf1-issue-triage.json) — триаж новых Issues (`action == opened`, порог `0.8`, Switch по типам, эскалация в `needs-triage` без комментария)
  - [`workflows/7.2-weekly-issue-stats.json`](workflows/7.2-weekly-issue-stats.json) — еженедельный отчёт (`0 9 * * MON`, 4 запроса к GitHub Search API, группировка в Code node, Data Table `weekly_issue_stats`, дельта Δ, AI-комментарий недели, HTML-письмо через SMTP)

## Подтверждения запусков (`evidence/`)

- [`7.2-vps-wf1-triage.png`](evidence/7.2-vps-wf1-triage.png) — живой прогон триажа новых Issues (`WF1` + вызов Sub-workflow).
- [`7.2-vps-weekly-stats-run.png`](evidence/7.2-vps-weekly-stats-run.png) — полный прогон еженедельного отчёта (4 запроса → группировка → Δ → AI-комментарий → запись в Data Table → отправка HTML-письма).
- [`7.2-c6-email-outlook.webp`](evidence/7.2-c6-email-outlook.webp) — полученное HTML-письмо со сводкой, Δ и AI-комментарием недели.
- [`7.2-c7-data-table-weekly_issue_stats.jpg`](evidence/7.2-c7-data-table-weekly_issue_stats.jpg) — содержимое Data Table `weekly_issue_stats` за две недели.
