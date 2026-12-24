# Домашняя работа 3: воспроизводимый локальный помощник

Задание: [../README.md](../README.md). Объяснение и выводы: [REPORT.md](REPORT.md).

## Запуск в WSL / Linux

Из корня репозитория:

```bash
cd practices/practice_03/homework
make test
```

Нужны Python 3.10+, make, запущенный **локальный** Ollama. В выполненном
эксперименте использованы Python 3.14.4, Ollama 0.34.4, OpenCode 2.6.7.
Версия Windows OpenCode не используется: файлы и Ollama находятся в WSL.

Установка отдельного Linux OpenCode (не заменяет существующий клиент):

```bash
mkdir -p "$HOME/.local/share/itmo-practice3/bin"
curl -fL https://opencode.ai/files/bin/2.6.7/opencode-linux-x64.tar.gz \
  -o "$HOME/.local/share/itmo-practice3/opencode.tar.gz"
tar -xzf "$HOME/.local/share/itmo-practice3/opencode.tar.gz" \
  -C "$HOME/.local/share/itmo-practice3/bin"
export OPENCODE="$HOME/.local/share/itmo-practice3/bin/opencode"
"$OPENCODE" --version
```

На другой архитектуре нужен соответствующий бинарник с
[официальной страницы](https://opencode.ai/docs/).

Если Ollama ещё не запущен, в отдельном терминале: `ollama serve`.
Уже работающий сервер второй раз запускать не нужно.

```bash
ollama pull qwen3.5:2b
make setup
make run
make demo PROMPT='Что будет при повторной подписке с пробелами вокруг имени?'
```

В нашем окружении базовая модель уже была установлена; повторное скачивание
не выполнялось. `make setup` создаёт **новое** имя `itmo-practice3`, не меняя
имеющиеся `itmo-agent` и `itmo-local`.

## Артефакты

- `demo_b/`: восстановленный учебный проект Notify Mini и пять тестов.
- `Modelfile`: фиксированная базовая модель, контекст и параметры генерации.
- `opencode.json`: V2-конфигурация локального провайдера и двух read-only агентов.
- `QUESTIONS.md`: пять вопросов; №4 — без ответа в коде, №5 — ложная предпосылка.
- `gold.json`: эталоны, подготовленные до тестирования, только для рабочего агента.
- `scripts/run.py`: реальные отдельные `opencode run --standalone`.
- `results/<UTC timestamp>/environment.json`, `answers.json`: параметры и ответы.
- `results/20261224T001951464878Z/evaluation.json`: завершённое сравнение A/B;
  выбран B, 17,5/20 по локальной шкале против 10,5/20 у A.
- `results/<UTC timestamp>/raw/`: исходные JSONL/stderr, локальные, исключены из git.
- `results/LATEST`: последний **завершённый** запуск (в том числе demo).

При полном прогоне десять отдельных сессий выполняются последовательно,
чтобы не конкурировать за RAM. Таймаут — 300 секунд на вопрос по умолчанию;
для медленного CPU можно запустить `python3 scripts/run.py --timeout 420`.
Любой сбой/таймаут/пустой ответ делает команду неуспешной, но не удаляет уже
сохранённые результаты. Повторный запуск создаёт новый каталог и ничего
не подменяет. `make test` проверяет код и runner, а **не** качество модели.
В выполненном полном прогоне `make run`/runner возвращает 1 из-за двух
неуспешных A-сессий; это честно сохранённый результат, не причина удалять
логи или выдавать провал за успех. Demo использует выбранный B.

## Что показывать на защите

1. `make test` и `ollama list`.
2. Modelfile и `opencode.json`: одинаковая модель, различаются system prompts.
3. Таблицу сравнения из REPORT.md и реальные `answers.json`.
4. `make demo PROMPT='свой новый вопрос'`, дождаться ответа на CPU.
5. Объяснить: эталоны не попадают в контекст; модель может ошибаться даже
   с доступом к исходникам; локальная обработка не означает быстроту.

PR нужно создать внутри своего форка (`Practice_3` → `main`).
Изменения зафиксированы в ветке `Practice_3`; PR автоматически не публикуется. Перед публикацией
проверьте, что не добавлены API-ключи из корневого `opencode.json`.
