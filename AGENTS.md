# AGENTS.md

Краткие правила для AI-ассистентов и участников проекта **dsh-1c-bsl-preview** —
клиентского плагина DeepSeek Harness для подсветки и поиска кода 1С в боковой
панели предпросмотра документа.

## Границы

- Только клиент DSH: хостовой половины нет (`index.js` — пустой `apply`). Не
  добавляйте HTTP-маршруты, сетевые запросы, файловые операции хоста, телеметрию
  и новые runtime-зависимости.
- React берётся из таблицы модулей DSH (`require('react')`); не устанавливайте
  React и не импортируйте сторонние пакеты в `client.js`.
- Плагин **не публикуется в npm**. Раздача — GitHub
  (`dsh plugin add github:dmtr-io/dsh-1c-bsl-preview`) и `.tgz` из GitHub
  Releases. Не добавляйте npm publish workflow и не меняйте `private`/scope без
  явного решения владельца.
- `CHANGELOG.md` не ведём (удалён по решению владельца) — не создавайте его
  заново и не добавляйте ссылки на него.
- Пакет называется `dsh-1c-bsl-preview`; имя должно совпадать в `package.json`,
  `cordis.patch.yml`, `id` клиентского модуля в `client.js` и `id` рендерера
  `documentPreviews` (`dsh-1c-bsl-preview/bsl`). Тест манифеста это проверяет.
- `engines.dsh` — `^0.4.0-rc.1`. Меняйте диапазон только после проверки API
  против установленной версии DSH (`@deepseek-ai/dsh-client-ui-sidebar-documentpreview`).

## Где что лежит

- `client.js` — клиентский модуль: словари `zh`/`en`/`ru`, токенизатор BSL,
  поиск, рендерер `documentPreviews` и тело слота `sidebar.right.tab.document`.
  Чистые помощники (`tokenizeBsl`, `findMatches`, `extensionOf` и др.) отдаются
  в `__test` для Node-тестов; лоадер DSH лишние экспорты игнорирует.
- `index.js` — пустая хостовая половина бандла (`export function apply() {}`).
- `cordis.patch.yml` — строка плагина `bsl-preview`.
- `locale/*.json` — метаданные плагина для менеджера плагинов (title, description, detail).
- `docs/DETAIL.md`, `docs/DETAIL.en.md` — страница описания плагина;
  `docs/images/preview.png` — скриншот/превью 16:9 для README и DETAIL.
- `test/` — Node-тесты без зависимостей (`bsl-preview.test.mjs`, `manifest.test.mjs`).
- `.github/` — CI (`workflows/ci.yml`), релиз по тегу `v*` (`workflows/release.yml`),
  шаблоны issue и pull request.
- `README.md`, `README.en.md`, `CONTRIBUTING.md`, `CONTRIBUTING.en.md`, `SECURITY.md`,
  `CODE_OF_CONDUCT.md`, `docs/code-of-conduct.ru.md` — документация репозитория.

## Контракт рендерера DSH

- Регистрация: `ctx.effect(() => ctx.documentPreviews.register({ id, extensions: ['bsl', 'os'], priority: 'extension', title: () => t('title'), loading: 'text-pages', wrap: true, sourceLines: true }))`.
- Тело: `ctx.slots.inject('sidebar.right.tab.document', () => ctx.slots.register({ name: 'sidebar.right.tab.document', key: ID, locale: NS }, BslPreviewBody))`.
- Для перехода к строке строки разметки несут `data-textpreview-line` (1-based), а скроллер передаётся в `scrollportRef`.
- Содержимое файла — только текстовые узлы React; не используйте `innerHTML`/
  `dangerouslySetInnerHTML` и не добавляйте `documentPreviews`-ключи вне `bsl`/`os`.
- Поиск экранирует запрос (`escapeRegExp`) и не выполняет пользовательские регулярные
  выражения; лимит совпадений — `MATCH_LIMIT`.

## Проверки

```bash
npm run check   # node --check client.js index.js
npm test        # тесты токенизатора, поиска и манифеста
```

- Сборки и зависимостей нет; `npm install` не нужен.
- Тесты запускаются напрямую (`node test/...`), а не через `node --test`: в
  ограниченной песочнице Windows дочерний `spawn` тест-раннера даёт EPERM.
  Не меняйте скрипт `test` на `node --test`, если не проверяли в своей среде.
- Новое поведение токенизатора/поиска — тест в `test/bsl-preview.test.mjs`.
- Новые поля манифеста, локалей, документации и файлы репозитория — проверка в
  `test/manifest.test.mjs`.
- Тесты и примеры только на синтетических данных: никаких реальных исходников 1С,
  персональных данных, ключей и логов сессий.

## Изменение поведения

- Тексты интерфейса добавляйте во все три словаря (`zh`, `en`, `ru`) в `client.js`;
  ключи должны совпадать. Метаданные плагина — в `locale/ru.json`, `locale/en.json`,
  `locale/zh.json`.
- При изменении возможностей или ограничений обновляйте `README.md`,
  `README.en.md`, `docs/DETAIL.md` и `docs/DETAIL.en.md` (ru и en вместе).
- Превью `docs/images/preview.png`: реальный скриншот UI в пропорции 16:9, без
  реальных исходников 1С, персональных данных, ключей и логов; ссылка должна
  остаться в README и в обоих DETAIL-документах. При изменении интерфейса
  переснимайте скриншот и обновляйте alt-текст.
- Иконка `icon.svg` — оригинальная, без сторонних брендов, без текста/скриптов/
  внешних ресурсов; размер до 256 КиБ.
- Не удаляйте и не переименовывайте файлы без просьбы владельца; версия пакета
  меняется в `package.json` вместе с тегом `v<версия>` для релиза.

## Безопасность и git

- Уязвимости — через GitHub Security Advisories (см. `SECURITY.md`), не в публичный
  issue. В `SECURITY.md` описан охват; при добавлении сетевых или файловых
  возможностей обновите его.
- Не коммитьте секреты, локальные пути, логи и реальные данные; проверяйте `git diff`
  перед коммитом.
- Публикация — от аккаунта `dmtr-io`; перед commit/push используйте принятый в
  рабочей среде preflight и не переписывайте чужую историю.

## Стиль

- Минимальный дифф, комментарии только про неочевидные ограничения.
- Разметка и цвета — токенами DSH (`--dsw-*`, `--shiki-token-*`), без собственной
  темы и без копирования стилей штатных рендереров.
- Клавиатура: `Ctrl+F`/`⌘F`, `Enter`/`Shift+Enter`, `Esc` — сохраняйте существующие
  сочетания и `aria-*`/`role` атрибуты при правках.
- Лицензия — MIT, автор — `dmtr-io`.