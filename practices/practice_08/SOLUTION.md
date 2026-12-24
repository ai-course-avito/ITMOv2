# Практика 8 — Веб-интерфейс AI Issue Triage Portal

## Ссылки и артефакты

- **Основной репозиторий с живой интеграцией (n8n + GitHub Issues):** https://github.com/GooseBananovy/n8n-review-lab
- **Исходный код фронтенда и тестов:** [`frontend/`](frontend/)
- **Интерактивный макет (6 состояний + Desktop / Mobile 390px):** [`mockup/prototype.html`](mockup/prototype.html)
- **JSON-экспорт API-сценария n8n:** [`workflows/8.0-web-triage-api.json`](workflows/8.0-web-triage-api.json)

## Архитектура и библиотека компонентов

- **Стек:** React 19 + TypeScript + Vite 6 + **Material UI (MUI v7)** (`@mui/material`, `@mui/icons-material`).
- **Единая тема:** [`frontend/src/theme.ts`](frontend/src/theme.ts) — единая палитра, типографика, сетка отступов (`8px`), скругления (`12px`), семантические стили бейджей типов (`bug`, `feature`, `task`, `needs-triage`) и глобальный `:focus-visible` (`3px solid #2563eb`).
- **Связь с живым сервисом:** браузер обращается к `/api/issues` (`GET`) и `/api/triage` (`POST`), а Vite dev-proxy ([`frontend/vite.config.ts`](frontend/vite.config.ts)) пересылает запросы на n8n webhook (`N8N_WEBHOOK_BASE` из локального `.env.local`, исключённого из Git). Сценарий `8.0 Web Triage API` вызывает переиспользуемый `7.2 Issue classifier`, применяет порог `confidence >= 0.8` (`needs-triage` при низкой уверенности) и создаёт реальный GitHub Issue.

## Использование AI и ручные правки

- **Базовый AI-прототип:** двухколоночная компоновка (форма слева, лента Issues с фильтрами справа), палитра Indigo/Slate, скелетоны загрузки, диалог деталей.
- **Правки после ревью и живой проверки:**
  1. Добавлен янтарный бейдж `needs-triage` и вывод `confidence` под логику порога `0.8`.
  2. Вынесена клиентская валидация до отправки и добавлена синхронная защита от повторной отправки (`submittingRef` + блокировка полей/кнопки).
  3. Усилен видимый `:focus-visible` и проверено полное прохождение сценария с клавиатуры (`Tab` / `Enter` / `Escape`).
  4. На ширине `390px` исправлено сжатие кнопки «Обновить» (`flexWrap="wrap"` и `flexShrink: 0, whiteSpace: 'nowrap'` в `IssueList.tsx`).
  5. Зафиксирован `server.host = '127.0.0.1'` в `vite.config.ts` и добавлен inline SVG favicon.

## Установка, запуск и тесты

```bash
cd frontend
npm install
cp .env.example .env.local   # указать N8N_WEBHOOK_BASE без коммита в Git
npm run dev                  # http://127.0.0.1:5173/
npm run build                # tsc -b && vite build
npm test                     # Vitest + React Testing Library (8/8 passed)
```

### Результаты клиентских тестов и мутационная проверка

В [`frontend/src/App.test.tsx`](frontend/src/App.test.tsx) проходят **8/8 тестов**:
1. Загрузка (`Skeleton`), список обращений и фильтрация по типам (`Tabs`).
2. Пустое состояние при `{ items: [] }`.
3. Ошибка загрузки списка и восстановление по кнопке «Повторить».
4. Открытие и закрытие диалога деталей (кнопкой и по `Escape`).
5. Клиентская валидация без отправки HTTP-запроса.
6. Защита от повторной отправки при двойном клике и повторном `Enter`.
7. Сохранение введённых данных при ошибке отправки и повторная попытка.
8. Сквозной клиентский сценарий от ввода с клавиатуры до новой карточки и диалога деталей.

**Мутационная проверка:** при временном отключении `submittingRef` в `IssueForm.tsx` тест защиты от повторной отправки упал (`expected length 1, got 3`); после возврата защиты все 8/8 тестов снова прошли.

## Скриншоты (`evidence/`)

- [`8.0-n8n-api-workflow.png`](evidence/8.0-n8n-api-workflow.png) — опубликованный сценарий `8.0 Web Triage API` в n8n.
- [`8.1-mockup-prototype.png`](evidence/8.1-mockup-prototype.png) — интерактивный макет.
- [`8.2-live-app-desktop.png`](evidence/8.2-live-app-desktop.png) — живой интерфейс (desktop).
- [`8.3-live-app-validation.png`](evidence/8.3-live-app-validation.png) — валидация обязательного заголовка.
- [`8.4-live-app-created.png`](evidence/8.4-live-app-created.png) — успешное создание реального Issue `#13` (`feature`, `0.95`).
- [`8.5-live-app-dialog.png`](evidence/8.5-live-app-dialog.png) — диалог деталей заявки со ссылкой на GitHub.
- [`8.6-live-app-mobile-390px.png`](evidence/8.6-live-app-mobile-390px.png) — мобильный вид `390px` без горизонтальной прокрутки.
