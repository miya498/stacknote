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
| ORM | Spring Data JPA |
| Database | PostgreSQL |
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

本番環境では、自宅PC上のDocker Composeによるセルフホスティングを採用し、Tailscaleを経由した非公開アクセスを実現します。

追加の月額サービス契約費は原則0円を目標とします。

## Security

- 個人専用の非公開アプリケーション
- Spring Securityによるセッション認証・認可
- パスワードのハッシュ化
- CSRF・XSS・SQLインジェクション対策
- HTTPSによる通信の暗号化
- 秘密情報の適切な管理
- データベースのバックアップ・復元
- 依存ライブラリの脆弱性管理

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

## Backend Development

### Requirements

- Java 21
- Gradle Wrapper（Gradleの個別インストールは不要）

### Run

```bash
cd backend
./gradlew bootRun --args='--spring.profiles.active=dev'
```

Application URL: http://localhost:8080

### Build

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

### Database

現時点ではローカル開発・テストにH2 Databaseを暫定的に使用する。

今後、ローカル開発環境にはPostgreSQL、DB統合テストにはTestcontainersを導入する。

### Profiles

| Profile | Purpose | Database |
|---|---|---|
| dev | ローカル開発 | H2（暫定） |
| test | 自動テスト | H2（暫定） |

### Coding Standards

- インデント：Javaは4スペース、その他は2スペース
- 最大行長：120文字（規定の除外あり）
- ワイルドカードimport禁止
- 未使用import禁止
- Checkstyleによる自動検査

Checkstyleの設定は `backend/config/checkstyle/checkstyle.xml` で管理する。
