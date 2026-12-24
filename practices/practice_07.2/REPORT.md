# Отчёт по Практике 7.2: поддержка пользователя с помощью AI-инструментов

## Ссылки и артефакты

- **Тестовый репозиторий и Issues:** https://github.com/Zhenka07/sample-python-project/issues
  - Issue #6 (*App crashes with 500 error on /export/*) → `bug` + комментарий
  - Issue #7 (*How to run project locally?*) → `task` + комментарий
  - Issue #8 (*Add pagination to /export/ endpoint*) → `feature-request` + комментарий
  - Issue #9 (*Иногда не работает*) → `needs-triage` без комментария (`confidence < 0.8`)
- **Экспортированные сценарии n8n:**
  - [`Practice 7.2 - GitHub Issues Triage.json`](./Practice%207.2%20-%20GitHub%20Issues%20Triage.json) — Workflow 1 (обработка открытых Issues)
  - [`Practice 7.2 - Issue Classifier Sub-workflow.json`](./Practice%207.2%20-%20Issue%20Classifier%20Sub-workflow.json) — Sub-workflow классификатора
  - [`Practice 7.2 - Weekly GitHub Stats.json`](./Practice%207.2%20-%20Weekly%20GitHub%20Stats.json) — сценарий еженедельной статистики

## Что реализовано

### Часть 1. Классификация GitHub Issues и Sub-workflow
1. **Sub-workflow классификатора (`Practice 7.2 - Issue Classifier Sub-workflow`):**
   - `Subworkflow Trigger` (`Execute Workflow Trigger`) принимает `title` и `body`.
   - `Classify Issue LLM` (`Basic LLM Chain` + `Structured Output Parser` на `deepseek/deepseek-v4.1-flash-1017`, `temperature: 0.1`) возвращает `type` (`bug` | `task` | `feature` | `unknown`) и `confidence`.
2. **Workflow 1 (`Practice 7.2 - GitHub Issues Triage`):**
   - `Issue Trigger` (`issues`) → `Is Issue Opened?` (`action == "opened"`) → `Normalize Issue` → `Skip Processed Issue` (`rowNotExists` в Data Table `processed_issues` по `issue_id`).
   - Ветка `Greet First-Time Contributor` проверяет `author_association == "NONE"`.
   - Ветка `Classify And Triage Issue` вызывает Sub-workflow через `Execute Sub-workflow` (`Classify Issue (Sub-workflow)`).
   - `Is Confidence >= 0.8?` отправляет расплывчатые/низкоуверенные Issues в `needs-triage` без комментария (`Has Comment?` → `false`), а уверенные — через `Route Issue Type` (`Switch`) к простановке лейблов (`bug`, `task`, `feature-request`) и шаблонному комментарию, затем сохраняет запись в `processed_issues`.

### Часть 2 и задание «со звёздочкой». Еженедельная статистика и AI-аннотация
1. **Сбор данных за неделю (`Fetch Weekly GitHub Data`):**
   - `Schedule Trigger` настроен на cron `0 9 * * MON` (`Europe/Moscow`).
   - Выполняются 4 параллельных запроса к GitHub API: созданные за 7 дней Issues, закрытые за 7 дней Issues, активные за неделю PR и коммиты, после чего ответы собираются в `Merge All Stats`.
2. **Группировка, история и Δ (`Aggregate And Persist Stats`):**
   - `Fetch Previous Week` читает прошлую неделю (`2026-W51`) из Data Table `weekly_stats`.
   - `Group Weekly Stats` (`Code`) группирует Issues по типу и по автору и вычисляет `Δ` к прошлой неделе.
   - `Save Weekly Stats` сохраняет текущую неделю (`2026-W52`) в `weekly_stats` (`upsert` по `week_key`).
3. **AI-комментарий и HTML-отчёт (`Generate And Send Report`):**
   - `Generate AI Weekly Comment` (`Basic LLM Chain`) формирует блок «AI-комментарий недели» по метрикам и `Δ`.
   - `Build HTML Email` (`Code`) собирает HTML-таблицы и AI-блок; отправка выполняется по HTTPS API (`https://api.resend.com/emails`) на `ev.tol1801@gmail.com` (вместо SMTP из-за блокировки портов `465/587` на VPS).

## Подтверждения запусков

- Полученное HTML-письмо с таблицами статистики, `Δ` и блоком «AI-комментарий недели»:
  ![HTML email report](./image.png)
- Executions `GitHub Issues Triage`:
  ![Workflow 1 executions](./image%20copy.png)
- Executions `Issue Classifier Sub-workflow`:
  ![Sub-workflow executions](./image%20copy%202.png)
- Executions `Weekly GitHub Stats` (успешный запуск `#33`):
  ![Weekly stats execution](./image%20copy%203.png)
- Data Table `weekly_stats` за две недели (`2026-W51` и `2026-W52`):
  ![Data Table weekly_stats](./image%20copy%204.png)
