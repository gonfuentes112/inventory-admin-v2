# Inventory Admin

An admin frontend for my [Inventory Management API](https://github.com/gonfuentes112/inventory-management), built with **Next.js, React, TypeScript, and Tailwind CSS**.

[Inventory Management API](https://github.com/gonfuentes112/inventory-management)用の管理画面フロントエンドです。**Next.js、React、TypeScript、Tailwind CSS**で開発しています。

> 🚧 **Work in progress.** The login flow, the product list (search, filters, sorting, pagination), product creation, and the product page (details, editing, stock changes) work. Automated tests, CI/CD, and deployment are still planned. See [Project Status](#project-status) for what is done and what is not.
>
> 🚧 **開発中です。** ログイン機能、商品一覧（検索、フィルタ、ソート、ページネーション）、商品作成、商品ページ（詳細、編集、在庫変更）は動作しています。自動テスト、CI/CD、デプロイは今後の予定です。詳細は[プロジェクトの現在の状態](#プロジェクトの現在の状態)をご覧ください。

**Languages:** [English](#english) | [日本語](#日本語)

---

<a name="english"></a>

# 🇬🇧 English

## Overview

**Inventory Admin** is the web frontend for my FastAPI inventory API. I built the backend first (JWT authentication, PostgreSQL, Redis, Docker, AWS), and this project is the second half: a real browser client for it.

I am a Python backend developer, so this project is also how I am learning the frontend side properly. The focus is on the parts that matter in a real application rather than on screens alone:

- Keeping the JWT out of JavaScript (httpOnly cookie, server-side proxy)
- Protected routes and graceful handling of an expired session
- Loading, error, and empty states
- The URL as the single source of truth for list state (filters, sorting, page)
- Validating untrusted input, even when it comes from the address bar
- Strict TypeScript

The backend is live at **http://3.27.38.78:8000/docs**. It is served over plain HTTP on a single free-tier EC2 instance, so it may occasionally be offline, and **you should never enter a real password**: register a throwaway account to try it.

<!-- Add screenshots here once they exist:
![Product list](docs/images/product-list.png)
-->

---

## Current Features

### Authentication

- Login form with clear messages for wrong credentials, rate limiting (`429`, with the retry delay), and other failures
- The JWT is stored in an **httpOnly cookie**, so page JavaScript can never read it
- A route guard redirects visitors without a session to `/login`, and logged-in users away from it
- If the token expires, the next API call returns the user to the login page with an explanatory notice
- Logout clears the cookie on the server and reloads the page, so no form data stays in the browser's memory

### Product List

- Paginated table with the total count, Previous/Next buttons, and "Page X of Y"
- **Search** by name, **category filter**, **minimum and maximum price**, and **sorting** by id, name, price, or quantity
- All of the above live in the URL, for example `/?search=lap&category_id=2&sort_by=price&sort_order=desc&page=2`, so a view can be bookmarked, shared, and refreshed, and the browser Back button works
- Typing is debounced, so a search does not send a request per keystroke
- "Low stock" badge and highlighted quantity below a threshold
- Separate empty states: no products at all, no products matching the filters (with a "Clear filters" button), and a page number that does not exist
- Prices are handled as strings, never floating-point numbers
- Dark theme using design tokens

### Create Product

- A form at `/products/new` for name, description, price, category, and quantity
- Browser validation that follows the API and database limits (name length, a price with at most two decimals, a non-negative whole quantity)
- Server errors (`422`, or `404` for a category that no longer exists) appear next to the relevant field, and other failures appear as a form message
- The submit button is disabled while saving, to prevent double submissions
- After saving, the new product's page opens, and the form is empty on the next visit

### Product Page

- Details at `/products/{id}`, opened by clicking a product's name in the list
- **Editing** of name, description, price, and category on the same page, with the same validation as the create form
- **Stock changes** by adding or removing an amount
- The API's refusals are shown to the user, for example insufficient stock or no permission to change a product
- Separate states for loading, a product that does not exist, and other failures; a malformed id shows the 404 page

### Backend Additions

Building this frontend led to one change in the API repository: a `search` parameter on `GET /products` (case-insensitive match on the product name).

---

## Technical Highlights

### 1. A Server-Side Proxy Keeps the Token Out of the Browser

```text
Browser ──► Next.js  /api/*  ──► FastAPI
              │
              ├─ reads the httpOnly cookie
              └─ adds  Authorization: Bearer <JWT>
```

The browser only ever talks to routes on the Next.js server. A route handler reads the token from the cookie and forwards the request to the API with the `Authorization` header.

This solves three problems at once:

- **XSS**: a script injected into the page cannot read an httpOnly cookie, so it cannot steal the token (it could still make requests as the user while the page is open, which is a smaller risk than stealing a reusable token)
- **Mixed content**: the page can be served over HTTPS later without the browser blocking calls to an HTTP API
- **CORS**: the browser makes same-origin requests, so no cross-origin configuration is needed

The cookie is `httpOnly`, `secure` in production, `sameSite=lax`, and lives for 30 minutes, matching the token.

Upstream failures are mapped to meaningful responses: `502` if the API is unreachable, `500` for a misconfigured server, and the API's own `401`, `404`, `422`, and `429` responses are passed through unchanged (including `Retry-After`).

---

### 2. Route Guard: Optimistic, Not Authoritative

```text
Request ──► route guard (proxy.ts)
                 │
          cookie present?
            ┌────┴────┐
           No         Yes
            │          │
            ▼          ▼
     redirect to    continue
       /login
```

The guard only checks that a cookie **exists**, which is fast and avoids a flash of protected pages. It does not verify the token. The API is the real authority: an expired or forged token is rejected with `401`, and the frontend then sends the user back to login. Security never depends on the frontend check.

---

### 3. The URL Is the Source of Truth

```text
URL ──► parseProductQuery ──► typed query ──► API request ──► table
 ▲                                  │
 └────── controls update the URL ◄──┴── fed back into the controls
```

The filter controls and the table never talk to each other. The controls write to the URL, and the table reads from it.

- **One parser for untrusted input.** Anyone can type `?sort_by=banana&page=-5&min_price=abc` into the address bar. `parseProductQuery` turns raw strings into a typed object where every field is valid or falls back to a default, so junk becomes the default view instead of an error page.
- **One writer.** A single helper updates the URL, and it removes the page number whenever a filter changes, so a user on page 5 never lands on a page that no longer exists.
- **`push` vs `replace`.** Choosing a category adds a history entry, so Back undoes it. Typing replaces the current entry, so Back does not step through every keystroke.

---

### 4. Race Conditions and Stale Responses

Changing filters quickly starts several requests, and they can finish out of order. Each fetch effect has a cleanup that marks its request as obsolete, so a slow, old response can never overwrite a newer one.

---

### 5. Money Is a String

The API serializes `Decimal` prices as strings. The frontend keeps them as strings, because converting to a JavaScript `number` would reintroduce floating-point rounding errors for money.

---

### 6. Stock Changes Are Sent as Amounts

The stock panel sends "add 5" or "remove 2", never a new total. A total calculated in the browser could be based on an outdated number and silently undo someone else's change. The API locks the product row, does the arithmetic on the current value, and rejects a removal larger than the stock. For the same reason, the edit form has no quantity field.

---

## Architecture

```text
        Browser
           │
           ▼
   Next.js (App Router)
   ├── Route guard         redirect by cookie presence
   ├── React components    list, filters, product page, forms
   └── /api route handlers login, logout, proxy
           │
           ▼
   FastAPI  ──►  PostgreSQL / Redis
```

| Part                              | Responsibility                                                                                       |
| --------------------------------- | ---------------------------------------------------------------------------------------------------- |
| `proxy.ts`                        | Route guard: redirect based on whether a session cookie exists                                       |
| `app/api/login`, `app/api/logout` | Set and clear the httpOnly cookie                                                                    |
| `app/api/[...path]`               | Proxy to the FastAPI backend, attaching the bearer token                                             |
| `lib/api.ts`                      | Browser-side fetch wrapper that sends the user to login on `401`                                     |
| `lib/productQuery.ts`             | Parse and validate the list's URL parameters, build API parameters                                   |
| `lib/urlParams.ts`                | Update URL parameters (and reset the page)                                                           |
| `lib/productForm.ts`              | Validate product forms and stock amounts, build request bodies, map API validation errors to fields  |
| `lib/useCategories.ts`            | Shared hook that loads the categories                                                                |
| `components/`                     | List, filter bar, product detail, create and edit forms, stock panel, login form, inputs and buttons |
| `types/`                          | API response types                                                                                   |

---

## Project Structure

```text
inventory-admin-v2/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── [...path]/route.ts
│   │   │   ├── login/route.ts
│   │   │   └── logout/route.ts
│   │   ├── (app)/
│   │   │   ├── products/[id]/page.tsx
│   │   │   ├── products/new/page.tsx
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── login/page.tsx
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── Button.tsx
│   │   ├── DebouncedInput.tsx
│   │   ├── EditProductForm.tsx
│   │   ├── LoginForm.tsx
│   │   ├── LogoutButton.tsx
│   │   ├── ProductDetail.tsx
│   │   ├── ProductFields.tsx
│   │   ├── ProductFilters.tsx
│   │   ├── ProductForm.tsx
│   │   ├── ProductList.tsx
│   │   └── StockPanel.tsx
│   ├── lib/
│   │   ├── api.ts
│   │   ├── productForm.ts
│   │   ├── productQuery.ts
│   │   ├── urlParams.ts
│   │   └── useCategories.ts
│   ├── types/api.ts
│   └── proxy.ts
├── next.config.ts
├── package.json
└── tsconfig.json
```

The structure changes as the project grows.

---

## Configuration

Create a `.env.local` file in the project root:

| Variable       | Description                                                                                                     |
| -------------- | --------------------------------------------------------------------------------------------------------------- |
| `API_BASE_URL` | Base URL of the FastAPI backend, for example `http://localhost:8000` or the live demo. Read on the server only. |

`.env.local` is ignored by Git. Never commit real credentials.

---

## Local Development

### Requirements

- Node.js 20+
- A running instance of the [Inventory Management API](https://github.com/gonfuentes112/inventory-management) (local, or the live demo above)

### 1. Clone the repository

```bash
git clone https://github.com/gonfuentes112/inventory-admin-v2.git
cd inventory-admin-v2
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure the API address

Create `.env.local` (see [Configuration](#configuration)).

### 4. Start the development server

```bash
npm run dev
```

The app is available at `http://localhost:3000`. Register a user through the API (`POST /users` in Swagger UI), then log in.

### Checks

```bash
npx prettier --check src
npx eslint src
npm run typecheck
npx next build
```

---

## Engineering Decisions and Trade-offs

### Proxy instead of calling the API from the browser

The proxy adds a hop and some code, in exchange for keeping the JWT unreadable by page scripts and avoiding CORS and mixed-content problems.

### URL state instead of component state

It needs a parsing and validation layer, but gives shareable links, working Back and refresh, and logic that can be unit tested without React.

### No data-fetching library yet

The first screens use plain `fetch` inside effects on purpose, to understand loading, error, and race-condition handling before replacing them with TanStack Query. The list and the product page repeat the same loading and error code, and every use of the category hook sends its own request. That step will remove both.

### Known limitations

- A rejected stock change does not refresh the quantity on screen; reloading shows the current value.
- Editing has no version check, so if two people edit the same product, the last save wins.
- The API enforces authorization. The catch-all proxy forwards any path to it, so it does not add access control of its own.
- The proxy-to-API hop currently uses plain HTTP, because the demo backend has no TLS. A production setup would use HTTPS between the two.
- Because all browser traffic reaches the API through the Next.js server, the API's per-IP login rate limit sees one client IP, so the limit is shared by every user.
- Access tokens last 30 minutes and there is no refresh token or server-side logout. The cookie lifetime is hardcoded to match the token.
- Name search uses `ILIKE '%text%'` without a trigram index, which is fine for a small catalog but would need an index at scale.
- Accessibility has been considered (labelled controls, alert roles) but not audited.

---

## Project Status

| Area                                                                                | Status     |
| ----------------------------------------------------------------------------------- | ---------- |
| Login, logout, protected routes, session expiry                                     | ✅ Done    |
| Product list: pagination, search, filters, sorting                                  | ✅ Done    |
| Create product form with validation and server error display                        | ✅ Done    |
| Product detail, edit, and stock add/remove                                          | ✅ Done    |
| TanStack Query for data fetching                                                    | ⏳ Planned |
| API types generated from the OpenAPI schema, runtime validation with Zod            | ⏳ Planned |
| Component tests (Vitest, React Testing Library) and an end-to-end test (Playwright) | ⏳ Planned |
| GitHub Actions CI and deployment                                                    | ⏳ Planned |
| Screenshots and a live demo                                                         | ⏳ Planned |

---

## How This Project Is Built

I use Claude Code as a coach and reviewer while learning this stack. I type the code myself, and I use the review to understand design decisions and catch mistakes. The decisions above, and the bugs I found and fixed along the way (for example stale text in the debounced inputs, and pagination links that dropped the active filters), are the things I have worked through and can explain.

---

<a name="日本語"></a>

# 🇯🇵 日本語

## 概要

**Inventory Admin** は、FastAPI製の在庫管理APIのためのWebフロントエンドです。先にバックエンド（JWT認証、PostgreSQL、Redis、Docker、AWS）を開発し、このプロジェクトでブラウザから使えるクライアントを作っています。

私はPythonのバックエンド開発者であり、このプロジェクトはフロントエンドを基礎から学ぶためのものでもあります。画面の数ではなく、実際のアプリケーションで重要になる次の点に重点を置いています。

- JWTをJavaScriptから読み取れないようにする（httpOnly Cookieとサーバー側プロキシ）
- 保護されたルートと、セッション期限切れ時の適切な処理
- ローディング、エラー、空状態の表示
- 一覧の状態（フィルタ、ソート、ページ）の唯一の情報源としてURLを使用
- アドレスバー由来の入力も含め、信頼できない入力の検証
- TypeScriptの厳格な型付け

バックエンドは **http://3.27.38.78:8000/docs** で公開しています。無料枠のEC2インスタンス1台でHTTP（暗号化なし）のまま稼働しているため、停止している場合があります。**実際のパスワードは絶対に入力せず**、お試し用のアカウントを登録してください。

<!-- スクリーンショットを用意したらここに追加：
![Product list](docs/images/product-list.png)
-->

---

## 現在の機能

### 認証

- ログインフォーム：認証失敗、レート制限（`429`、再試行までの時間付き）、その他のエラーを区別して表示
- JWTは**httpOnly Cookie**に保存するため、ページ上のJavaScriptからは読み取れません
- ルートガードにより、未ログインのユーザーは`/login`へ、ログイン済みのユーザーはログインページから移動します
- トークンの有効期限が切れると、次のAPI呼び出しでログインページに戻り、理由を表示します
- ログアウトはサーバー側でCookieを削除してページを再読み込みするため、入力内容がブラウザのメモリに残りません

### 商品一覧

- ページネーション付きの表（合計件数、前へ／次へ、「Page X of Y」）
- 商品名の**検索**、**カテゴリーフィルタ**、**最低・最高価格**、id・名前・価格・数量での**ソート**
- これらはすべてURLに保持されます（例：`/?search=lap&category_id=2&sort_by=price&sort_order=desc&page=2`）。そのため、表示状態をブックマーク・共有・リロードでき、ブラウザの戻るボタンも動作します
- 入力はデバウンスされるため、1文字ごとにリクエストが送られることはありません
- 在庫が基準値を下回る商品に「Low stock」バッジと数量のハイライトを表示
- 空状態を区別：商品が1件もない、フィルタに一致する商品がない（「Clear filters」ボタン付き）、存在しないページ番号
- 価格は浮動小数点数ではなく文字列として扱います
- デザイントークンによるダークテーマ

### 商品作成

- `/products/new`のフォームで、名前、説明、価格、カテゴリー、数量を入力します
- ブラウザ側の検証は、APIとデータベースの制限に合わせています（名前の長さ、小数点以下2桁までの価格、0以上の整数の数量）
- サーバーのエラー（`422`、または存在しなくなったカテゴリーの`404`）は該当する項目の横に表示し、その他の失敗はフォーム全体のメッセージとして表示します
- 二重送信を防ぐため、保存中は送信ボタンを無効にします
- 保存後は作成した商品のページを表示し、次に開いたフォームは空になっています

### 商品ページ

- 一覧の商品名をクリックすると、`/products/{id}`で詳細を表示します
- 同じページで名前、説明、価格、カテゴリーを**編集**できます（検証は作成フォームと共通です）
- 数量を指定して**在庫の追加・削除**ができます
- APIが拒否した場合は理由を表示します（在庫不足、商品を変更する権限がないなど）
- 読み込み中、商品が存在しない、その他の失敗を区別して表示し、不正な形式のidは404ページになります

### バックエンドへの追加

このフロントエンドの開発に伴い、APIリポジトリを1点変更しました。`GET /products`に`search`パラメータ（商品名の大文字小文字を区別しない一致検索）を追加しています。

---

## 技術的なポイント

### 1. サーバー側プロキシでトークンをブラウザから隠す

```text
ブラウザ ──► Next.js  /api/*  ──► FastAPI
               │
               ├─ httpOnly Cookieを読み取り
               └─ Authorization: Bearer <JWT> を付与
```

ブラウザはNext.jsサーバー上のルートとだけ通信します。ルートハンドラーがCookieからトークンを取り出し、`Authorization`ヘッダーを付けてAPIへ転送します。

これにより、3つの問題を同時に解決します。

- **XSS**：ページに挿入されたスクリプトはhttpOnly Cookieを読めないため、トークンを盗めません（ページを開いている間はユーザーとしてリクエストを送れてしまいますが、再利用できるトークンを盗まれるよりリスクは小さくなります）
- **Mixed Content**：将来ページをHTTPSで配信しても、HTTPのAPIへの呼び出しがブラウザにブロックされません
- **CORS**：ブラウザは同一オリジンへリクエストするため、クロスオリジンの設定が不要です

Cookieは`httpOnly`、本番では`secure`、`sameSite=lax`で、トークンと同じ30分間有効です。

上流のエラーも意味のあるレスポンスに変換します。APIに接続できない場合は`502`、サーバーの設定不備は`500`、APIが返す`401`、`404`、`422`、`429`はそのまま（`Retry-After`を含む）渡します。

---

### 2. ルートガード：楽観的なチェックであり、最終的な判断ではない

```text
リクエスト ──► ルートガード (proxy.ts)
                   │
            Cookieがあるか？
              ┌────┴────┐
             No         Yes
              │          │
              ▼          ▼
        /loginへ       通過
        リダイレクト
```

ガードはCookieが**存在するか**だけを確認します。高速で、保護されたページが一瞬表示されることも防げます。トークンの検証は行いません。最終的な判断はAPIが行い、期限切れや偽造されたトークンは`401`で拒否され、フロントエンドはユーザーをログインに戻します。セキュリティはフロントエンドのチェックに依存しません。

---

### 3. URLを唯一の情報源にする

```text
URL ──► parseProductQuery ──► 型付きクエリ ──► APIリクエスト ──► 表
 ▲                                  │
 └──── 操作でURLを更新 ◄─────────────┴── コントロールの表示にも反映
```

フィルタのコントロールと表は、互いに直接やり取りしません。コントロールはURLに書き込み、表はURLから読み取ります。

- **信頼できない入力のパーサーは1つだけ。** アドレスバーには`?sort_by=banana&page=-5&min_price=abc`のような値を誰でも入力できます。`parseProductQuery`は生の文字列を型付きのオブジェクトに変換し、各フィールドを有効な値かデフォルト値にします。そのため、不正な値はエラー画面ではなく通常の表示になります。
- **書き込み口も1つだけ。** URLの更新は1つのヘルパーで行い、フィルタが変わるたびにページ番号を削除します。5ページ目にいるユーザーが、存在しなくなったページに移動することはありません。
- **`push`と`replace`の使い分け。** カテゴリーの選択は履歴に追加されるため、「戻る」で元に戻せます。文字入力は現在の履歴を置き換えるため、「戻る」で1文字ずつ戻ることはありません。

---

### 4. 競合状態と古いレスポンスへの対策

フィルタを素早く変更すると複数のリクエストが送られ、完了する順序が前後することがあります。各fetchのエフェクトには、そのリクエストを無効にするクリーンアップがあり、遅れて届いた古いレスポンスが新しい結果を上書きすることはありません。

---

### 5. 金額は文字列で扱う

APIは`Decimal`型の価格を文字列として返します。フロントエンドでも文字列のまま扱います。JavaScriptの`number`に変換すると、金額で浮動小数点の丸め誤差が発生するためです。

---

### 6. 在庫の変更は増減量で送る

在庫パネルは新しい合計値ではなく、「5追加」「2削除」のような増減量を送ります。ブラウザで計算した合計値は古い数値に基づいている可能性があり、他の人の変更を気づかないうちに打ち消してしまうためです。APIは商品の行をロックして現在の値を基に計算し、在庫数を超える削除は拒否します。同じ理由で、編集フォームには数量の項目がありません。

---

## アーキテクチャ

```text
        ブラウザ
           │
           ▼
   Next.js (App Router)
   ├── ルートガード        Cookieの有無でリダイレクト
   ├── Reactコンポーネント  一覧、フィルタ、商品ページ、フォーム
   └── /api ルートハンドラー ログイン、ログアウト、プロキシ
           │
           ▼
   FastAPI  ──►  PostgreSQL / Redis
```

| 要素                              | 役割                                                                                           |
| --------------------------------- | ---------------------------------------------------------------------------------------------- |
| `proxy.ts`                        | ルートガード：セッションCookieの有無によるリダイレクト                                         |
| `app/api/login`、`app/api/logout` | httpOnly Cookieの設定と削除                                                                    |
| `app/api/[...path]`               | FastAPIバックエンドへのプロキシ（Bearerトークンを付与）                                        |
| `lib/api.ts`                      | ブラウザ側のfetchラッパー（`401`でログインへ誘導）                                             |
| `lib/productQuery.ts`             | 一覧のURLパラメータの解析・検証、APIパラメータの生成                                           |
| `lib/urlParams.ts`                | URLパラメータの更新（ページのリセットを含む）                                                  |
| `lib/productForm.ts`              | 商品フォームと在庫数量の検証、リクエスト本文の生成、APIの検証エラーを各項目へ対応付け          |
| `lib/useCategories.ts`            | カテゴリーを読み込む共有フック                                                                 |
| `components/`                     | 一覧、フィルタバー、商品詳細、作成・編集フォーム、在庫パネル、ログインフォーム、入力欄とボタン |
| `types/`                          | APIレスポンスの型                                                                              |

---

## プロジェクト構成

```text
inventory-admin-v2/
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── [...path]/route.ts
│   │   │   ├── login/route.ts
│   │   │   └── logout/route.ts
│   │   ├── (app)/
│   │   │   ├── products/[id]/page.tsx
│   │   │   ├── products/new/page.tsx
│   │   │   ├── layout.tsx
│   │   │   └── page.tsx
│   │   ├── login/page.tsx
│   │   ├── layout.tsx
│   │   └── globals.css
│   ├── components/
│   │   ├── Button.tsx
│   │   ├── DebouncedInput.tsx
│   │   ├── EditProductForm.tsx
│   │   ├── LoginForm.tsx
│   │   ├── LogoutButton.tsx
│   │   ├── ProductDetail.tsx
│   │   ├── ProductFields.tsx
│   │   ├── ProductFilters.tsx
│   │   ├── ProductForm.tsx
│   │   ├── ProductList.tsx
│   │   └── StockPanel.tsx
│   ├── lib/
│   │   ├── api.ts
│   │   ├── productForm.ts
│   │   ├── productQuery.ts
│   │   ├── urlParams.ts
│   │   └── useCategories.ts
│   ├── types/api.ts
│   └── proxy.ts
├── next.config.ts
├── package.json
└── tsconfig.json
```

構成はプロジェクトの成長に合わせて変わります。

---

## 設定

プロジェクトのルートに`.env.local`を作成してください。

| 変数           | 説明                                                                                                                |
| -------------- | ------------------------------------------------------------------------------------------------------------------- |
| `API_BASE_URL` | FastAPIバックエンドのベースURL（例：`http://localhost:8000`、または上記のライブデモ）。サーバー側でのみ使用します。 |

`.env.local`はGitの管理対象外です。実際の認証情報は絶対にコミットしないでください。

---

## ローカル環境での実行

### 必要な環境

- Node.js 20+
- 起動中の[Inventory Management API](https://github.com/gonfuentes112/inventory-management)（ローカル、または上記のライブデモ）

### 1. リポジトリをクローン

```bash
git clone https://github.com/gonfuentes112/inventory-admin-v2.git
cd inventory-admin-v2
```

### 2. 依存関係をインストール

```bash
npm install
```

### 3. APIのアドレスを設定

`.env.local`を作成します（[設定](#設定)を参照）。

### 4. 開発サーバーを起動

```bash
npm run dev
```

アプリは`http://localhost:3000`で利用できます。APIでユーザーを登録し（Swagger UIの`POST /users`）、ログインしてください。

### チェック

```bash
npx prettier --check src
npx eslint src
npm run typecheck
npx next build
```

---

## 設計上の判断とトレードオフ

### ブラウザから直接ではなくプロキシ経由でAPIを呼ぶ

プロキシによって経路とコードは増えますが、その代わりにJWTをページのスクリプトから読めないようにでき、CORSやMixed Contentの問題も避けられます。

### コンポーネントの状態ではなくURLで状態を管理

解析と検証のレイヤーが必要になりますが、共有できるリンク、動作する戻る・リロード、Reactなしでテストできるロジックが得られます。

### データ取得ライブラリは未導入

最初の画面では、ローディング、エラー、競合状態の処理を理解するために、あえてエフェクト内で素の`fetch`を使っています。一覧と商品ページには同じローディング・エラー処理が重複しており、カテゴリーのフックは使う場所ごとにリクエストを送ります。TanStack Queryの導入時に、この2点を解消する予定です。

### 既知の制限

- 在庫の変更が拒否されても画面の数量は更新されません。再読み込みすると現在の値が表示されます。
- 編集にはバージョン確認がないため、2人が同じ商品を編集した場合は後の保存が優先されます。
- 認可はAPI側で行います。キャッチオールのプロキシは任意のパスをAPIに転送するだけで、独自のアクセス制御は追加していません。
- プロキシからAPIへの通信は、デモのバックエンドにTLSがないため、現在はHTTPです。本番運用では両者の間もHTTPSにします。
- ブラウザからの通信はすべてNext.jsサーバー経由でAPIに届くため、APIのIPごとのログインレート制限では全ユーザーが同じクライアントIPに見え、制限が全員で共有されます。
- アクセストークンの有効期間は30分で、リフレッシュトークンやサーバー側のログアウトはありません。Cookieの有効期間はトークンに合わせて固定値にしています。
- 名前検索は、トライグラムインデックスなしの`ILIKE '%text%'`です。小規模なカタログでは問題ありませんが、規模が大きくなるとインデックスが必要です。
- アクセシビリティ（ラベル付きのコントロール、alertロール）は考慮していますが、監査は行っていません。

---

## プロジェクトの現在の状態

| 領域                                                                           | 状態    |
| ------------------------------------------------------------------------------ | ------- |
| ログイン、ログアウト、保護されたルート、セッション期限切れ                     | ✅ 完了 |
| 商品一覧：ページネーション、検索、フィルタ、ソート                             | ✅ 完了 |
| 検証とサーバーエラー表示を備えた商品作成フォーム                               | ✅ 完了 |
| 商品詳細、編集、在庫の追加・削除                                               | ✅ 完了 |
| データ取得にTanStack Queryを導入                                               | ⏳ 予定 |
| OpenAPIスキーマからのAPI型生成、Zodによる実行時検証                            | ⏳ 予定 |
| コンポーネントテスト（Vitest、React Testing Library）とE2Eテスト（Playwright） | ⏳ 予定 |
| GitHub ActionsによるCIとデプロイ                                               | ⏳ 予定 |
| スクリーンショットとライブデモ                                                 | ⏳ 予定 |

---

## このプロジェクトの進め方

この技術スタックを学ぶ過程で、Claude Codeをコーチ兼レビュアーとして使っています。Claude Codeは設計上の判断を説明し、コードの骨組みと一部のコードを提示し、私のコードをレビューし、このREADMEの作成も支援しています。コードのアプリへの組み込み、チェックの実行、ブラウザでの動作確認は自分で行っています。開発中に修正したバグには、デバウンス入力に古い文字列が残る問題や、ページネーションのリンクがフィルタを引き継がない問題があります。

---

**Repository:** https://github.com/gonfuentes112/inventory-admin-v2
