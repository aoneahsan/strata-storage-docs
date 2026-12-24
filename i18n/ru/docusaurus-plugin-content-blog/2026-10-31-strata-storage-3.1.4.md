---
slug: strata-storage-3-1-4
title: "Strata Storage 3.1.4"
date: 2026-10-31T23:42:51+05:00
description: "Strata Storage 3.1.4 добавляет имена адаптеров Firebase в StorageType: { storage: 'firestore' } и { storage: 'realtime' } проходят проверку без приведения."
---

Версия 3.1.4 исправляет имена TypeScript для необязательных адаптеров Firebase. Зарегистрировав адаптер Firestore или Realtime Database, можно выбрать `{ storage: 'firestore' }` или `{ storage: 'realtime' }` без приведения типа.

<!-- truncate -->

Во время выполнения адаптеры работали и раньше. Этот релиз добавляет их имена в `StorageType` и обновляет сведения о релизах в README; поведение во время выполнения не меняется. Зарегистрируйте необязательный адаптер Firebase, прежде чем его выбирать, и проверьте путь, которым пользуется ваше приложение.

Обновление:

```bash
yarn add strata-storage@3.1.4
```

Точная запись о релизе — в [полной истории изменений](/reference/changelog).

Как зарегистрировать адаптеры Firestore и Realtime Database, прежде чем их выбирать, показано в [руководстве по Firebase](/guides/platforms/firebase).
