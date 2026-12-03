# StackNote Frontend

StackNoteのフロントエンドアプリケーションです。

## 技術スタック

| 技術           | 用途                 |
| -------------- | -------------------- |
| Node.js 24     | 開発・ビルド実行環境 |
| pnpm           | パッケージ管理       |
| React 19       | UI構築               |
| TypeScript 6   | 型安全性             |
| Vite 8         | 開発サーバー・ビルド |
| Tailwind CSS 4 | スタイリング         |
| shadcn/ui      | 共通UIコンポーネント |
| Base UI        | UIプリミティブ       |
| ESLint 10      | 静的解析             |
| Prettier 3     | コード整形           |

## 開発環境の準備

Node.jsとpnpmのバージョンは、リポジトリルートの `.nvmrc` と `.pnpm-version` に従います。

リポジトリルートで以下を実行します。

```bash
nvm use
cd frontend
pnpm install --frozen-lockfile
```

## 開発サーバーの起動

```bash
pnpm dev
```

デフォルトでは http://localhost:5173 でアクセスできます。

## 開発コマンド

| コマンド            | 説明                       |
| ------------------- | -------------------------- |
| `pnpm dev`          | 開発サーバー起動           |
| `pnpm typecheck`    | TypeScriptの型チェック     |
| `pnpm lint`         | ESLintによる静的解析       |
| `pnpm lint:fix`     | 修正可能なLintエラーの修正 |
| `pnpm format`       | Prettierによるコード整形   |
| `pnpm format:check` | コード整形状態の確認       |
| `pnpm build`        | 型チェック・本番ビルド     |
| `pnpm preview`      | ビルド成果物のプレビュー   |

## ディレクトリ構成

```text
src/
├── app/
│   └── App.tsx
├── shared/
│   ├── lib/
│   │   └── utils.ts
│   └── ui/
│       └── button.tsx
├── index.css
└── main.tsx
```

機能単位のディレクトリ構成を採用します。`features/` や `shared/api/` などは、機能実装時に追加します。

詳細は [アーキテクチャ設計書](../docs/architecture.md) を参照してください。

## UIコンポーネントの追加

shadcn/uiはBase UIとNovaプリセットを採用しています。

```bash
pnpm exec shadcn add コンポーネント名
```

共通UIコンポーネントの配置先は `src/shared/ui/` です。

追加後は生成コードを確認し、型チェック、Lint、フォーマット、ビルドを実行してください。

## コード品質

PR作成前に以下のチェックを実施します。

```bash
pnpm format
pnpm format:check
pnpm typecheck
pnpm lint
pnpm build
```

依存関係の再現性を確保するため、`pnpm-lock.yaml` はGitで管理します。
