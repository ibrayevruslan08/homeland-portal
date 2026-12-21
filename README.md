# Homeland Investments · портал агента

Статический сайт (GitHub Pages): портал для агентов застройщика Homeland Investments (Северный Кипр, Искеле и Фамагуста) — Homeland Velocity, Homeland Breeze, Gold Residence, Oasis, а также Homeland Voyage и Corner Park (цены по запросу). Вход для гостей в стиле «Графит и жёлтый», внутри «Рабочий кабинет»: таблица свободных квартир, карточка квартиры и текущее КП на одном экране. Калькулятор рассрочки и расходов покупателя, КП в PDF (с логотипом Homeland или под брендом агентства), отправка в WhatsApp. Пять языков: русский, английский, турецкий, польский, немецкий. Шрифты Montserrat + Inter.

- `data.js` собирается скриптом `build/build_data.py` из `build/data.tpl.js` (тексты, планы оплаты, расходы) и `build/units.json` (юниты из прайс-листов застройщика; `build/make_units.py` читает расшифровку прайс-листов из папки `src/`, которая не попадает в репозиторий).
- `app.js` — интерфейс, `pdf.js` — КП на canvas, `style.css` — стили, `i18n.js` + `i18n/dict.js` — переводы.
- `backend/` — сервер на Google Таблице и Apps Script (аккаунты агентов, КП, статусы юнитов, админка). Инструкция: `backend/SETUP.md`.
- `tests/` — проверки на Playwright с локальной копией сервера (`tests/mock/server.js`).
