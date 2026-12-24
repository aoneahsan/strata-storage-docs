---
slug: strata-storage-3-1-0
title: "Strata Storage 3.1.0"
date: 2026-09-24
description: "Strata Storage 3.1.0 میں importRawSync شامل ہوا، جو localStorage یا sessionStorage کا کسی اور کا لکھا ہوا ایک اندراج Strata کے اپنے فارمیٹ میں لیتا ہے؛ ریلیز کی درستیاں بھی ساتھ ہیں۔"
---

importRawSync کسی اور کا لکھا ہوا localStorage یا sessionStorage کا ایک اندراج اپناتا ہے؛ sessionStorage کی کیز پر پھر سے سابقہ لگتا ہے (ISSUE-13)۔

<!-- truncate -->

## جو شامل ہوا {#added}

- **`importRawSync(rawKey, key, options)`**: کسی اور کا لکھا ہوا `localStorage` / `sessionStorage` کا ایک اندراج، جسے اس کی عین اصل کی سے بتایا گیا ہو، strata کی ایک کی میں لیتا ہے اور اصل مٹا دیتا ہے۔ یہ اس ڈیٹا کی منتقلی کا راستہ ہے جو اس لائبریری نے نہیں لکھا (strata سے پہلے کا zustand اسٹور، یا سیدھا `setItem`)؛ خودکار راستے اسے جان بوجھ کر کبھی نہیں اپناتے۔ سٹرنگ جوں کی توں رہتی ہے؛ `key` پر پہلے سے ویلیو ہو تو وہی رہتی ہے اور کچھ منتقل نہیں ہوتا۔ اس کی ضرورت ZTools کے 22 zustand اسٹورز strata پر لاتے ہوئے سامنے آئی۔

## درستیاں {#fixed}

- **`sessionStorage` کی کیز پر سابقہ نہیں لگتا تھا** (ISSUE-13)۔ 3.0.0 کی ڈاکیومنٹیشن کے مطابق دونوں ویب جگہیں `strata:` کے ساتھ لکھی جاتی تھیں، مگر `SessionStorageAdapter` کا کنسٹرکٹر اپنا سابقہ ڈیفالٹ طور پر `''` رکھتا تھا اور مشترکہ ڈیفالٹ پر حاوی ہو جاتا تھا۔ اب یہ `DEFAULT_WEB_KEY_PREFIX` استعمال کرتا ہے؛ بغیر سابقے والی موجودہ ریپر کیز پڑھے جانے پر خود منتقل ہو جاتی ہیں۔

پوری تاریخ: [تبدیلیوں کا ریکارڈ](/reference/changelog)۔ انسٹال: `yarn add strata-storage@3.1.0`۔

[`importRawSync()` کے حوالے](/api/core/strata#importrawsync) میں اس کا سگنیچر، لوٹائی جانے والی ویلیو اور وہ صورتیں ہیں جن میں یہ `null` لوٹاتا ہے۔
