# Практика 7.1 — AI-ассистент для код-ревью в n8n

## Ссылки и артефакты

- **Тестовый репозиторий:** https://github.com/GooseBananovy/n8n-review-lab
- **Тестовый PR с комментариями обеих моделей:** https://github.com/GooseBananovy/n8n-review-lab/pull/1
- **JSON-экспорт сценария n8n:** [`workflows/7.1-ai-code-review.json`](workflows/7.1-ai-code-review.json)

## Что реализовано

1. **Фильтрация событий (`Route event`):** сценарий запускается только на открытие PR (`pull_request` / `opened`) и на команды `/make_ai_review` и `/make_other_ai_review` в комментариях к PR. Собственные события `labeled` и прочие действия игнорируются на первом узле.
2. **Вторая модель по `/make_other_ai_review`:** в `PR context` по команде выбирается основная или вторая модель; в теле ревью указывается модель и команда запуска.
3. **Data Table `reviewed_prs`:** после публикации ревью и лейбла `ReviewedByAI` сохраняется запись `(repo, pr_number, model, command)`.
4. **Дедупликация повторного `/make_ai_review`:** до загрузки diff и вызова модели выполняется проверка `PR not reviewed yet?` (Data Table `rowNotExists`). Для `/make_other_ai_review` ветка идёт в обход проверки.
5. **Точечные (inline) комментарии по блокам diff:** Code-узел `Split diff into hunks` разбирает unified diff на блоки изменений с номерами строк новой версии файла; агент возвращает JSON `{ line, comment }` через Structured Output Parser; `Build inline review` валидирует номера строк и публикует review с массивом inline-комментариев к конкретным строкам (`side: RIGHT`).

## Подтверждения запусков (`evidence/`)

- [`7.1-vps-exec3-main-review.png`](evidence/7.1-vps-exec3-main-review.png) — основной запуск: 4 inline-комментария в `cart/cart.py` и `cart/shipping.py`, лейбл `ReviewedByAI`, запись в `reviewed_prs`.
- [`7.1-vps-exec5-dedupe.png`](evidence/7.1-vps-exec5-dedupe.png) — повторный `/make_ai_review`: остановка на `PR not reviewed yet?` без вызова модели.
- [`7.1-vps-exec8-other-model.png`](evidence/7.1-vps-exec8-other-model.png) — запуск второй модели по `/make_other_ai_review`.
- [`7.1-vps-data-table-reviewed_prs.png`](evidence/7.1-vps-data-table-reviewed_prs.png) — содержимое Data Table `reviewed_prs`.
