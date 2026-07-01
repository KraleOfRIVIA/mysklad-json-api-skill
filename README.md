# moysklad-remap-api

Локальный skill для работы с документацией MoySklad JSON API / Remap 1.2.

## Что внутри

- `SKILL.md` - инструкции для агента.
- `references/quick-reference.md` - краткая навигация по общим правилам API.
- `references/api-index.md` - индекс разделов документации.
- `references/raw/` - исходные Markdown-разделы официальной документации.
- `scripts/update_docs.mjs` - обновление локальной копии документации.

## Как обновить документацию

```bash
node scripts/update_docs.mjs
```

Скрипт скачивает актуальные chunks с `https://dev.moysklad.ru/doc/api/remap/1.2/` и пересобирает `references/`.

## Как использовать

Вызывай скилл как `$moysklad-remap-api` для задач по интеграции с MoySklad API: эндпоинты, payload, фильтры, пагинация, `meta`, документы, справочники, отчеты, ошибки и лимиты.
