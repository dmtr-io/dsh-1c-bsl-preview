# Политика безопасности

## Поддерживаемые версии

| Версия | Поддерживается |
|---|---|
| 1.x | да |

## Как сообщить об уязвимости

**Не открывайте публичный issue** для проблемы безопасности.

Используйте приватный отчёт GitHub: репозиторий → **Security** →
**Report a vulnerability**. Если это недоступно — свяжитесь с мейнтейнером
через профиль в репозитории.

В отчёте укажите:

- версию плагина, DSH и ОС;
- шаги воспроизведения или минимальный synthetic-фрагмент;
- последствия: что раскрывается или ломается;
- логи без секретов и персональных данных.

Гарантированного срока ответа нет: проект ведёт один мейнтейнер. Bug bounty нет.

## Что входит в охват

- обход рендеринга кода: внедрение HTML/скриптов через содержимое файла;
- обход escape-логики поиска (регулярные выражения не должны выполняться из запроса);
- копирование не того текста или утечка содержимого за пределы предпросмотра;
- проблемы, вызванные манифестом или id модуля, приводящие к подмене плагина.

## Что не входит

- неточности подсветки на экзотических конструкциях 1С;
- производительность на больших файлах без потери данных;
- уязвимости самого DSH и его штатных рендереров — сообщайте в их репозитории.

## Модель безопасности

- Плагин клиентский: не создаёт хостовых маршрутов, не обращается в сеть и не
  отправляет данные за пределы уже открытого DSH файла.
- Содержимое файла рендерится текстовыми узлами React без `innerHTML`.
- Поиск экранирует запрос и не выполняет пользовательские регулярные выражения.
- Состояние поиска и подсветки живёт только в браузере и не сохраняется на диск.
- Телеметрии нет.

## Отказ от ответственности

Проект распространяется **«как есть» (AS IS)**, без явных или подразумеваемых
гарантий. Вы используете его на свой страх и риск. В пределах, допускаемых
применимым правом, автор не несёт ответственности за любые убытки, потерю
данных или нарушения требований, связанные с использованием плагина.

---

## English summary

Supported: 1.x. Report vulnerabilities privately via GitHub Security Advisories
(repository → Security → Report a vulnerability); do not open a public issue.
In scope: HTML/script injection through rendered file content, search escape
bypasses, wrong copied text or content leaking outside the preview, and
manifest/module-id spoofing. Out of scope: highlighting inaccuracies, large-file
performance without data loss, and vulnerabilities in DSH itself.

The plugin is client-only: it opens no Host routes, makes no network requests,
renders file content as React text nodes without `innerHTML`, escapes the search
query, keeps state in the browser, and has no telemetry. The project is provided
**AS IS**, without warranties, and you use it at your own risk.
