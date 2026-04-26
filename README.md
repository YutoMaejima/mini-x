# Mini X

Supabase + 素のHTML/JS で作る、X風の超シンプルなつぶやきアプリです。

## 機能

- メールアドレス＋パスワードでサインアップ／ログイン
- 280字までの投稿
- タイムライン（全員の投稿を新しい順に表示）
- 自分の投稿の削除

## セットアップ

### 1. Supabase プロジェクトを作成

1. https://supabase.com にアクセスしてサインイン
2. **New project** で新規プロジェクトを作成（リージョンは Tokyo 推奨）
3. 作成後、左メニューの **SQL Editor** を開き、`supabase/schema.sql` の内容を貼り付けて **Run**
4. **Authentication > Providers** で **Email** を有効化
   - 開発中は **Confirm email** を OFF にすると確認メールなしでログインできて便利
5. **Project Settings > API** から以下をメモ
   - Project URL（例: `https://xxxx.supabase.co`）
   - `anon` `public` key

### 2. ローカルで動かす

```bash
cp config.example.js config.js
# config.js を開き、SUPABASE_URL と SUPABASE_ANON_KEY を実際の値に書き換える
```

ブラウザで `index.html` を開けば動きます（`config.js` は `.gitignore` 済み）。

> Tip: `python -m http.server` などのローカルサーバ経由で開くのを推奨します。

### 3. GitHub にデプロイ

#### 3-1. リポジトリを作成して push

```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
gh repo create mini-x --public --source=. --remote=origin --push
```

> `config.js` と `.env*` は `.gitignore` で除外されているので push されません。

#### 3-2. GitHub Secrets を設定

リポジトリの **Settings > Secrets and variables > Actions > New repository secret** で以下の2つを登録:

| Name                 | Value                                |
|----------------------|--------------------------------------|
| `SUPABASE_URL`       | `https://xxxx.supabase.co`           |
| `SUPABASE_ANON_KEY`  | `eyJhbGciOi...`（anon public key）   |

#### 3-3. GitHub Pages を有効化

**Settings > Pages > Build and deployment** で **Source** を **GitHub Actions** に設定。

`main` ブランチに push すると `.github/workflows/deploy.yml` が走り、ビルド時に Secrets が `config.template.js` のプレースホルダに差し込まれて `_site/config.js` として生成され、GitHub Pages にデプロイされます。

公開 URL は `https://<ユーザー名>.github.io/mini-x/` です。

## セキュリティに関する注意

- このアプリで使う `anon key` はクライアントから呼び出される前提のキーで、ブラウザ実行時には HTTP レスポンスに含まれます（公開されても直接的な脅威ではありません）。安全性は **Row Level Security (RLS)** で担保しています（`supabase/schema.sql` 参照）。
- それでも本リポジトリでは「リポジトリ本体には鍵を含めない」方針を採用し、GitHub Actions Secrets 経由でビルド時に注入する構成にしています。
- **絶対に commit しないでください**: `service_role` key、`.env`、`config.js`(実値入り)。

## ファイル構成

```
.
├── index.html              # 画面全体（認証フォーム＋タイムライン）
├── styles.css              # スタイル
├── app.js                  # ロジック
├── config.example.js       # ローカル開発用テンプレ（コピーして config.js を作る）
├── config.template.js      # CI ビルド時に置換されるテンプレ
├── .gitignore              # config.js / .env* などを除外
├── supabase/schema.sql     # posts テーブルと RLS ポリシー
└── .github/workflows/deploy.yml  # GitHub Pages 自動デプロイ
```
