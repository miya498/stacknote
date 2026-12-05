# StackNote

**学んだ技術を、自分の資産にする。**

## Overview

StackNoteは、エンジニア向けの個人専用ナレッジ管理Webアプリケーションです。

技術学習や開発を通じて得た知識を記録・分類・検索し、継続的に活用することを目的としています。

また、要件定義から設計、実装、テスト、リリース、運用までの一連の開発工程を経験し、エンジニアとしての実践力を高めることも目的としています。

## Features

### MVP

- 技術記事の作成・閲覧・編集・削除
- Markdownエディタ・プレビュー
- カテゴリ・タグによる分類
- タグ入力補完
- キーワード検索・絞り込み・ソート
- ページネーション
- 標準記事テンプレート
- 下書き保存・お気に入り
- セッション認証
- パスワード変更
- レスポンシブデザイン
- ライトモード・ダークモード

### Future Features

- 記事の自動保存
- 画像添付
- 独自テンプレート
- 記事変更履歴
- Markdownインポート・エクスポート
- 全文検索
- 学習ダッシュボード
- AIによる記事要約・タグ提案
- 意味検索・RAG

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Node.js 24, pnpm, React, TypeScript, Vite |
| UI | shadcn/ui, Tailwind CSS |
| Backend | Java 21, Spring Boot |
| ORM | Spring Data JPA, Hibernate |
| Database | PostgreSQL 18 |
| Database Migration | Flyway |
| Authentication | Spring Security (Session-based) |
| API | REST API, JSON |
| Web Server | Nginx |
| Infrastructure | Docker, Docker Compose |
| CI/CD | GitHub Actions |
| Network | Tailscale |
| Version Control | Git, GitHub |

## Architecture

フロントエンドとバックエンドの責務を分離し、バックエンドはController・Service・Repositoryの3層アーキテクチャを基本とします。

ローカル開発環境では、フロントエンドとバックエンドをホスト環境で起動し、PostgreSQLをDocker Composeで管理します。

本番環境では、自宅PC上のDocker Composeによるセルフホスティングを採用し、Tailscaleを経由した非公開アクセスを実現します。

追加の月額サービス契約費は原則0円を目標とします。

### Local Development Architecture

```text
Local Development Environment
│
├── Frontend
│   └── React / TypeScript / Vite
│
├── Backend
│   └── Spring Boot
│       ├── Spring Data JPA / Hibernate
│       ├── HikariCP
│       ├── PostgreSQL JDBC Driver
│       └── Flyway
│
└── Docker Compose
    └── PostgreSQL 18
        └── Named Volume
```

## Security

- 個人専用の非公開アプリケーション
- Spring Securityによるセッション認証・認可
- パスワードのハッシュ化
- CSRF・XSS・SQLインジェクション対策
- HTTPSによる通信の暗号化
- 秘密情報の適切な管理
- データベースのバックアップ・復元
- 依存ライブラリの脆弱性管理

上記はシステム全体のセキュリティ方針であり、未実装の項目を含みます。

## Documentation

- [要件定義書](docs/requirements.md)
- [開発ガイド](docs/development-guide.md)
- [AI開発支援ガイド](AGENTS.md)

## Development Goals

- フルスタック開発力の向上
- システム設計力の向上
- データベース設計力の向上
- セキュリティ実装力の向上
- テスト設計・コード品質の向上
- CI/CDによる開発・運用の自動化
- 保守性・拡張性を意識した設計
- システムの構築・リリース・運用経験の獲得

AIは技術解説・設計相談・コードレビュー・調査補助に活用し、開発者本人が主体となって設計・実装を行います。

## Development Roadmap

- [x] プロジェクト立ち上げ
- [x] 開発規約・リポジトリ整備
- [x] 要件定義・MVP範囲の合意
- [ ] 基本設計
- [ ] 詳細設計
- [ ] 開発環境構築
- [ ] CI・テスト基盤構築
- [ ] MVP機能実装
- [ ] 本番環境構築
- [ ] 結合・E2E・セキュリティテスト
- [ ] MVPリリース
- [ ] 運用・機能拡張

## Status

Under Development — Environment Setup

## Project Structure

```text
stacknote/
├── .github/                  # GitHub関連設定
├── backend/                  # Spring Boot
│   ├── config/               # Checkstyle等の設定
│   ├── gradle/               # Gradle Wrapper関連
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/         # Javaソースコード
│   │   │   └── resources/
│   │   │       ├── db/
│   │   │       │   └── migration/
│   │   │       ├── application.yaml
│   │   │       └── application-dev.yaml
│   │   └── test/
│   │       ├── java/
│   │       └── resources/
│   │           └── application-test.yaml
│   ├── build.gradle
│   └── gradlew
├── frontend/                 # React / TypeScript
├── docs/                     # 設計書・開発ドキュメント
├── .env                      # ローカル環境変数（Git管理対象外）
├── .env.example              # 環境変数テンプレート
├── .editorconfig             # エディタ共通設定
├── .gitignore
├── compose.yaml              # Docker Compose設定
├── AGENTS.md                 # AI開発支援ガイド
└── README.md
```

## Development Environment

### Requirements

| Tool | Version / Requirement |
|---|---|
| Java | 21 |
| Node.js | 24 |
| pnpm | `.pnpm-version` を参照 |
| Gradle | Gradle Wrapperを使用 |
| Docker | Docker EngineまたはDocker Desktop |
| Docker Compose | Compose CLI（`docker compose`） |
| Git | インストール済みであること |

Windows環境ではWSL2（Ubuntu）を使用した開発を想定する。

Docker Desktopを使用する場合は、対象のWSLディストリビューションとのIntegrationを有効化する。

### Clone Repository

```bash
git clone git@github.com:miya498/stacknote.git
cd stacknote
```

### Environment Variables

リポジトリのルートディレクトリで環境変数ファイルを作成する。

```bash
cp .env.example .env
chmod 600 .env
```

既に `.env` が存在する場合は、上書きしないこと。

`.env` に開発用データベースのパスワードを設定する。

```dotenv
POSTGRES_DB=stacknote
POSTGRES_USER=stacknote
POSTGRES_PASSWORD=
```

| Variable | Description |
|---|---|
| POSTGRES_DB | データベース名 |
| POSTGRES_USER | データベースユーザー名 |
| POSTGRES_PASSWORD | データベースパスワード（設定必須） |

Docker ComposeとSpring Bootで共通の `.env` を使用する。

Spring BootではJava Properties形式として読み込むため、両方で解釈可能なシンプルな `KEY=value` 形式で記述する。

### Secret Management

- `.env` はGitの管理対象外とする。
- `.env.example` はGitで管理する。
- パスワードなどの秘密情報をソースコードに直接記載しない。
- 開発環境と本番環境で同じパスワードを使用しない。
- 秘密情報をログやドキュメントに記載しない。

Gitの管理対象外であることは、以下のコマンドで確認できる。

```bash
git check-ignore .env
git ls-files .env
```

`git check-ignore .env` では `.env` が表示され、`git ls-files .env` では何も表示されないことを確認する。

## Frontend Development

### Requirements

- Node.js 24
- pnpm

### Setup

```bash
cd frontend
pnpm install --frozen-lockfile
```

### Run

```bash
pnpm dev
```

Application URL: http://localhost:5173

### Build

```bash
pnpm build
```

### Lint

```bash
pnpm lint
```

### Package Structure

機能単位のディレクトリ構成を基本とし、アプリケーション固有の処理と共通コンポーネントを分離する。

```text
frontend/src/
├── app/
├── shared/
│   ├── lib/
│   └── ui/
├── index.css
└── main.tsx
```

## Backend Development

### Requirements

- Java 21
- Gradle Wrapper（Gradleの個別インストールは不要）
- Docker
- Docker Compose
- PostgreSQL 18（Docker Composeで起動）

### Run

リポジトリのルートディレクトリでPostgreSQLを起動する。

```bash
docker compose config --quiet
docker compose up -d --wait
docker compose ps
```

PostgreSQLのステータスが `healthy` であることを確認する。

バックエンドをdev Profileで起動する。

```bash
cd backend
./gradlew bootRun --args='--spring.profiles.active=dev'
```

Application URL: http://localhost:8080

バックエンドを停止する場合は、起動中のターミナルで `Ctrl + C` を実行する。

### Build

backendディレクトリで実行する。

```bash
./gradlew clean build
```

### Test

```bash
./gradlew test
```

### Lint

```bash
./gradlew checkstyleMain checkstyleTest
```

### Package Structure

機能単位（Package by Feature）でパッケージを構成し、各機能内でController・Service・Repositoryの責務を分離する。

### Profiles

Spring Profileを使用して、実行環境ごとの設定を分離する。

| Profile | Purpose | Database | Flyway | Hibernate DDL |
|---|---|---|---|---|
| dev | ローカル開発 | PostgreSQL | enabled | validate |
| test | 自動テスト | H2 | disabled | create-drop |

設定ファイルは以下のとおりとする。

| File | Description |
|---|---|
| application.yaml | 全環境共通設定 |
| application-dev.yaml | ローカル開発環境設定 |
| application-test.yaml | 自動テスト環境設定 |

dev Profileでは、リポジトリルートの `.env` を読み込む。

バックエンドの起動時は、backendディレクトリを作業ディレクトリとする。

### Coding Standards

- インデント：Javaは4スペース、その他は2スペース
- 最大行長：120文字（規定の除外あり）
- ワイルドカードimport禁止
- 未使用import禁止
- ファイル末尾に改行を追加する。
- Checkstyleによる自動検査

Checkstyleの設定は `backend/config/checkstyle/checkstyle.xml` で管理する。

エディタの共通設定は `.editorconfig` で管理する。

## Database

### Overview

ローカル開発環境では、Docker Composeを利用してPostgreSQLを起動する。

データベースの構成は `compose.yaml` で管理し、環境の再現性を確保する。

### Configuration

| Item | Configuration |
|---|---|
| Database | PostgreSQL 18 |
| Docker Image | postgres:18 |
| Service Name | db |
| Host | 127.0.0.1 |
| Host Port | 5432 |
| Container Port | 5432 |
| Database Name | stacknote |
| Database User | stacknote |
| Database Password | .envで管理 |
| Storage | Docker Named Volume |
| Volume Name | postgres_data |
| Mount Path | /var/lib/postgresql |
| Healthcheck | pg_isready |

データベース名とユーザー名は `.env.example` の初期設定値とする。

開発用データベースのポートは `127.0.0.1` にバインドし、外部ネットワークへの直接公開を避ける。

### Start Database

リポジトリのルートディレクトリで実行する。

```bash
docker compose up -d --wait
```

### Check Status

```bash
docker compose ps
```

PostgreSQLのログを確認する。

```bash
docker compose logs db --tail=30
```

### Connect Database

PostgreSQLコンテナ内のpsqlを利用する。

```bash
docker compose exec db psql -U stacknote -d stacknote
```

基本的なSQLによる接続確認：

```sql
SELECT version();
SELECT current_database();
SELECT current_user();
```

psqlの基本操作：

| Command | Description |
|---|---|
| \l | データベース一覧 |
| \dt | テーブル一覧 |
| \du | ロール一覧 |
| \dn | スキーマ一覧 |
| \conninfo | 接続情報 |
| \q | psqlの終了 |

### Stop Database

コンテナを停止する。

```bash
docker compose stop
```

停止したコンテナを再起動する。

```bash
docker compose start
```

コンテナとComposeネットワークを削除する場合は、以下を実行する。

```bash
docker compose down
```

通常の `docker compose down` ではNamed Volumeは削除されない。

### Data Persistence

PostgreSQLのデータはDocker Named Volumeに永続化する。

コンテナとデータのライフサイクルを分離し、コンテナの削除・再作成後も保存済みのデータを保持する。

Volumeの確認：

```bash
docker volume ls
```

Docker Composeの主な操作：

| Command | Container | Named Volume |
|---|---|---|
| docker compose stop | 停止 | 保持 |
| docker compose start | 起動 | 保持 |
| docker compose restart | 再起動 | 保持 |
| docker compose down | 削除 | 保持 |
| docker compose up -d | 作成・起動 | 作成または再利用 |
| docker compose down -v | 削除 | 削除 |

**注意：`docker compose down -v` を実行すると、Named Volumeと保存済みのデータが削除される。**

Named Volumeによる永続化はバックアップとは異なる。

データベースのバックアップ・復元については、今後別途運用手順を整備する。

### Healthcheck

PostgreSQLがTCP接続を受け付けていることを確認するため、`pg_isready -h 127.0.0.1` によるHealthcheckを設定する。

| Item | Value |
|---|---|
| Interval | 5 seconds |
| Timeout | 5 seconds |
| Retries | 10 |

Healthcheckによって、コンテナの起動状態だけでなく、PostgreSQLが接続を受け付けられる状態であるかを確認する。

ただし、Healthcheckは認証やSQLの実行成功までを保証するものではない。

## Database Migration

### Overview

データベーススキーマの変更履歴はFlywayで管理する。

Spring Bootのdev Profileでの起動時に未適用のマイグレーションを実行し、データベースのスキーマを管理する。

FlywayとHibernateの責務を以下のように分離する。

| Technology | Responsibility |
|---|---|
| Flyway | スキーマの作成・変更・変更履歴管理 |
| Hibernate | Entityとスキーマの整合性検証 |

dev環境ではHibernateの `ddl-auto` を `validate` に設定し、自動的なスキーマ変更を行わない。

### Migration Directory

```text
backend/src/main/resources/db/migration/
```

### Naming Convention

バージョン付きマイグレーションの命名規則は以下とする。

```text
V{version}__{description}.sql
```

例：

```text
V1__initialize_schema.sql
V2__create_users.sql
V3__create_articles.sql
```

V2以降のファイル名は命名規則の例であり、実際のマイグレーションは設計書および対応Issueに従って作成する。

### Initial Migration

初期マイグレーションとして、以下のファイルを配置する。

```text
V1__initialize_schema.sql
```

```sql
-- Verify the initial database migration.
SELECT 1;
```

現時点ではFlywayの動作確認を目的とし、業務テーブルは後続のIssueで作成する。

### Migration History

Flywayの実行履歴は、PostgreSQL内の `flyway_schema_history` テーブルに保存される。

実行履歴を確認する。

```bash
docker compose exec db psql -U stacknote -d stacknote \
  -c "SELECT version, description, installed_on, success FROM flyway_schema_history;"
```

チェックサムを含めて確認する場合：

```bash
docker compose exec db psql -U stacknote -d stacknote \
  -c "SELECT version, description, checksum, installed_on, success FROM flyway_schema_history;"
```

### Migration Rules

- DBスキーマの変更はマイグレーションファイルとして管理する。
- マイグレーションファイルはGitで管理する。
- 適用済みのマイグレーションファイルは原則として変更・削除しない。
- スキーマ変更時は新しいバージョンのファイルを追加する。
- バージョン番号の重複を避ける。
- Entityとマイグレーションファイルの整合性を維持する。
- 手動によるスキーマ変更は原則として行わない。
- データベースの初期化や削除を伴う操作は慎重に実施する。

## Testing

### Database Testing Strategy

現時点では自動テスト用のデータベースとしてH2 Databaseを使用する。

test Profileでは以下の設定を採用する。

- H2のインメモリデータベースを使用する。
- Flywayを無効化する。
- Hibernateの `ddl-auto` を `create-drop` に設定する。

開発用のPostgreSQLと自動テスト用のH2を分離し、テスト実行時に開発用データベースを変更しない構成とする。

ただし、H2とPostgreSQLではSQL構文やデータ型などに差異があるため、H2のみではPostgreSQL固有の動作を完全に検証することはできない。

今後、DB統合テストにはTestcontainersの導入を検討する。

### Quality Checks

変更内容に応じて、以下の品質チェックを実施する。

Backend：

```bash
cd backend
./gradlew checkstyleMain checkstyleTest
./gradlew clean build
```

Frontend（リポジトリのルートディレクトリから実行）：

```bash
cd frontend
pnpm lint
pnpm build
```

Docker Compose（リポジトリのルートディレクトリから実行）：

```bash
docker compose config --quiet
```

Git：

```bash
git diff --check
```

## Development Workflow

Issue単位で開発を進める。

1. Issueの目的・対応内容・完了条件を確認する。
2. 関連する要件定義書・設計書を確認する。
3. mainブランチを最新化する。
4. 作業ブランチを作成する。
5. 設計方針を確認する。
6. 実装を行う。
7. テスト・動作確認を行う。
8. 関連ドキュメントを更新する。
9. コミット・Pull Requestを作成する。
10. コードレビュー後にマージする。

### Branch Example

```bash
git switch main
git pull origin main
git switch -c feature/11-database-setup
```

### Pull Request

Pull Requestには原則として以下の内容を記載する。

- 対応するIssue
- 変更の目的
- 変更内容
- 設計上の判断
- テスト・動作確認結果
- 残課題・注意事項

## Troubleshooting

### Dockerコマンドが認識されない

以下のエラーが発生する場合：

```text
Command 'docker' not found
```

Windows環境では、Docker Desktopの起動状態とWSL Integrationの設定を確認する。

Docker Desktopの設定：

```text
Settings
└── Resources
    └── WSL Integration
```

対象のWSLディストリビューションとの連携が有効になっていることを確認する。

Dockerの動作確認：

```bash
command -v docker
docker version
docker compose version
```

Docker DesktopとWSLを連携させる構成では、原因を確認せずにWSL側へ別のDocker Engineをインストールしないこと。

### 5432番ポートが使用されている

以下のエラーが発生する場合：

```text
ports are not available
```

既存のPostgreSQLや他のコンテナが5432番ポートを使用していないか確認する。

WSL：

```bash
sudo ss -ltnp 'sport = :5432'
docker ps -a
```

Windows PowerShell：

```powershell
Get-NetTCPConnection -LocalPort 5432 -State Listen |
    Select-Object LocalAddress, LocalPort, OwningProcess
```

対象プロセスを確認する。

```powershell
Get-Process -Id <PID>
```

PostgreSQLサービスの起動状態を確認する。

```powershell
Get-Service *postgres* |
    Select-Object Name, Status, StartType
```

既存サービスの利用状況を確認したうえで、サービスの停止またはポートの変更を行う。

ポート変更時は、Docker ComposeとSpring Bootの接続設定の整合性を維持すること。

### Spring BootからPostgreSQLに接続できない

以下のエラーが発生する場合：

```text
Connection to 127.0.0.1:5432 refused
```

PostgreSQLの起動状態を確認する。

```bash
docker compose ps
docker compose logs db --tail=30
```

必要に応じてPostgreSQLを起動する。

```bash
docker compose up -d --wait
```

以下の項目を確認する。

- Docker DesktopまたはDocker Engineが起動しているか。
- PostgreSQLコンテナがhealthyになっているか。
- ホスト側のポートが正しく公開されているか。
- `.env` が存在しているか。
- DB接続情報が正しく設定されているか。
- dev Profileが有効になっているか。
- backendディレクトリからSpring Bootを起動しているか。

PostgreSQLへの接続が失敗すると、HibernateによるDialectの判定にも失敗する場合がある。

Dialectの設定を追加する前に、データベースへの接続障害を解消すること。

### PostgreSQLのパスワード変更が反映されない

PostgreSQL公式Dockerイメージの初期化用環境変数は、データディレクトリの初期化時に使用される。

既存のNamed Volumeが存在する場合、`.env` のパスワードを書き換えるだけでは、作成済みのデータベースユーザーのパスワードは変更されない。

既存データを保持する必要がある場合は、PostgreSQLのユーザー設定を適切な手順で変更する。

パスワード変更を目的として安易にNamed Volumeを削除しないこと。

### Flywayのマイグレーション検証に失敗する

適用済みのマイグレーションファイルが変更されていないか確認する。

```bash
git diff -- backend/src/main/resources/db/migration/
```

Flywayの実行履歴を確認する。

```bash
docker compose exec db psql -U stacknote -d stacknote \
  -c "SELECT version, description, checksum, success FROM flyway_schema_history;"
```

チェックサムの不一致が発生した場合は、適用済みファイルの変更内容と実際のDBスキーマを確認する。

原則として既存のマイグレーションを復元し、新しいマイグレーションファイルで必要な変更を行う。

原因を確認せずに履歴テーブルを変更したり、Flywayのrepairを実行したりしないこと。

### ファイル末尾に改行が存在しない

`.editorconfig` の以下の設定を確認する。

```ini
insert_final_newline = true
```

ファイルの末尾を確認する場合：

```bash
tail -c 1 compose.yaml | od -An -t x1
```

`0a` が表示されれば、末尾にLFの改行が存在する。

エディタのEditorConfig対応状況を確認し、ファイル保存時に設定が適用されるようにする。
